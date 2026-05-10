const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { Product, User, Category, Order, SupportTicket } = require('./models');

const router = express.Router();

// ================================
// Uploads (Product Images)
// - Memory storage (keeps project simple + deploy-friendly)
// - 2MB limit
// - Only png/jpeg/webp
// ================================
const productImageUpload = (() => {
    const upload = multer({
        storage: multer.memoryStorage(),
        fileFilter: (req, file, cb) => {
            const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
            if (!allowed.has(file.mimetype)) {
                return cb(new Error('Invalid image type. Allowed: PNG, JPEG, WEBP'));
            }
            cb(null, true);
        },
    });

    return (req, res, next) => {
        upload.single('image')(req, res, (err) => {
            if (!err) return next();
            const message = err.message || 'Invalid upload';
            return res.status(400).json({ message });
        });
    };
})();

router.get('/health', (req, res) => {
	res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const signToken = (user) => {
    return jwt.sign({ sub: user._id, email: user.email, isAdmin: !!user.isAdmin }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
};

const toUserResponse = (user) => {
    return { _id: user._id, email: user.email, name: user.name, isAdmin: !!user.isAdmin, isBlocked: !!user.isBlocked };
};

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.headers.authorization;
    if (!token) return res.status(401).json({ message: 'No token provided' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
        req.userId = decoded.sub;
        req.userEmail = decoded.email;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

// Optional auth middleware: attaches user info if token is present and valid,
// but does NOT fail the request when there is no/invalid token.
const optionalVerifyToken = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) {
        return next();
    }

    const token = header.replace('Bearer ', '');
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
        req.userId = decoded.sub;
        req.userEmail = decoded.email;
    } catch {
        // ignore invalid token for this optional middleware
    }
    next();
};

// Auth: register
router.post('/auth/register', async (req, res, next) => {
	try {
		const { email, password, name, isAdmin } = req.body;
		if (!email || !password) return res.status(400).json({ message: 'email and password are required' });
		const existing = await User.findOne({ email });
		if (existing) return res.status(409).json({ message: 'Email already in use' });
		const passwordHash = await bcrypt.hash(password, 10);
		// By default, users are not admins unless explicitly requested via UI checkbox
        const user = await User.create({ email, passwordHash, name, isAdmin: !!isAdmin });
		const token = signToken(user);
		res.status(201).json({ token, user: toUserResponse(user) });
	} catch (err) {
		next(err);
	}
});

// Check if current user is blocked
router.get('/auth/check-status', verifyToken, async (req, res, next) => {
    try {
        const user = await User.findById(req.userId).select('isBlocked email').lean();
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ isBlocked: !!user.isBlocked, email: user.email });
    } catch (error) {
        next(error);
    }
});

// Auth: login
router.post('/auth/login', async (req, res, next) => {
	try {
		const { email, password } = req.body;
		if (!email || !password) return res.status(400).json({ message: 'email and password are required' });
		const user = await User.findOne({ email });
		if (!user) return res.status(401).json({ message: 'Invalid credentials' });
		// Check if user is blocked - return specific message for frontend detection
		if (user.isBlocked) {
			return res.status(200).json({ success: false, message: 'BLOCKED_USER' });
		}
		const ok = await bcrypt.compare(password, user.passwordHash);
		if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
		const token = signToken(user);
		res.json({ token, user: toUserResponse(user) });
	} catch (err) {
		next(err);
	}
});

// Admin management
router.get('/admins', async (req, res, next) => {
    try {
        const admins = await User.find({ isAdmin: true }).select('_id email name createdAt').sort({ createdAt: -1 }).lean();
        res.json(admins);
    } catch (error) {
        next(error);
    }
});

router.post('/admins', async (req, res, next) => {
    try {
        const { email, name, password } = req.body;
        if (!email) return res.status(400).json({ message: 'email is required' });
        let user = await User.findOne({ email });
        if (user) {
            if (!user.isAdmin) {
                user.isAdmin = true;
                await user.save();
            }
        } else {
            const passwordHash = password ? await bcrypt.hash(password, 10) : await bcrypt.hash(Math.random().toString(36).slice(2, 10), 10);
            user = await User.create({ email, name, passwordHash, isAdmin: true });
        }
        res.status(201).json(toUserResponse(user));
    } catch (error) {
        next(error);
    }
});

router.put('/admins/:id', async (req, res, next) => {
    try {
        const { email, name, password } = req.body;
        const updates = {};
        if (email) updates.email = email;
        if (name !== undefined) updates.name = name;
        if (password) {
            updates.passwordHash = await bcrypt.hash(password, 10);
        }
        const updated = await User.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );
        if (!updated) return res.status(404).json({ message: 'Admin not found' });
        if (!updated.isAdmin) {
            updated.isAdmin = true;
            await updated.save();
        }
        res.json(toUserResponse(updated));
    } catch (error) {
        next(error);
    }
});

router.delete('/admins/:id', async (req, res, next) => {
    try {
        const deleted = await User.findByIdAndDelete(req.params.id).lean();
        if (!deleted) return res.status(404).json({ message: 'Admin not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

// Customers (non-admin users)
router.get('/customers', async (req, res, next) => {
    try {
        const customers = await User.find({ isAdmin: { $ne: true } })
            .select('_id email name createdAt isBlocked')
            .sort({ createdAt: -1 })
            .lean();
        res.json(customers);
    } catch (error) {
        next(error);
    }
});

// Categories
router.get('/categories', async (req, res, next) => {
    try {
        let existing = await Category.find({}).sort({ name: 1 }).lean();

        // If no categories yet, seed with updated defaults
        if (existing.length === 0) {
            const defaults = ['Perfume', 'Body Spray', 'Deodorant'];
            const inserted = await Category.insertMany(defaults.map((name) => ({ name })));
            return res.json(inserted.map((c) => ({ _id: c._id, name: c.name })));
        }

        // One-time migration: rename legacy default categories
        const renameMap = {
            attar: 'Body Spray',
            perfume: 'Perfume',
        };

        const legacyNames = Object.keys(renameMap);
        const hasLegacy = existing.some((c) => legacyNames.includes(c.name));

        if (hasLegacy) {
            await Promise.all(
                legacyNames.map((oldName) =>
                    Category.updateMany({ name: oldName }, { name: renameMap[oldName] })
                )
            );
            existing = await Category.find({}).sort({ name: 1 }).lean();
        }

        res.json(existing.map((c) => ({ _id: c._id, name: c.name })));
    } catch (error) {
        next(error);
    }
});

// Reset categories to required defaults
router.post('/categories/reset', async (req, res, next) => {
    try {
        await Category.deleteMany({});
        const defaults = ['Perfume', 'Body Spray', 'Deodorant'];
        const inserted = await Category.insertMany(defaults.map((name) => ({ name })));
        res.status(201).json(inserted.map((c) => ({ _id: c._id, name: c.name })));
    } catch (error) {
        next(error);
    }
});

// Create category
router.post('/categories', async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name || !String(name).trim()) return res.status(400).json({ message: 'name is required' });
        const existing = await Category.findOne({ name: String(name).trim() }).lean();
        if (existing) return res.status(409).json({ message: 'Category already exists' });
        const created = await Category.create({ name: String(name).trim() });
        res.status(201).json({ _id: created._id, name: created.name });
    } catch (error) {
        next(error);
    }
});

// Update category name
router.put('/categories/:id', async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name || !String(name).trim()) return res.status(400).json({ message: 'name is required' });
        const updated = await Category.findByIdAndUpdate(
            req.params.id,
            { name: String(name).trim() },
            { new: true, runValidators: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Category not found' });
        res.json({ _id: updated._id, name: updated.name });
    } catch (error) {
        next(error);
    }
});

// Delete category
router.delete('/categories/:id', async (req, res, next) => {
    try {
        // First, find the category to get its name
        const category = await Category.findById(req.params.id).lean();
        if (!category) return res.status(404).json({ message: 'Category not found' });
        
        // Delete all products with this category name
        const deleteResult = await Product.deleteMany({ category: category.name });
        
        // Then delete the category
        await Category.findByIdAndDelete(req.params.id);
        
        res.json({ 
            success: true, 
            deletedProductsCount: deleteResult.deletedCount,
            categoryName: category.name
        });
    } catch (error) {
        next(error);
    }
});

// Orders
router.post('/orders', async (req, res, next) => {
    try {
        const { items, total, userEmail, userName, paymentMethod, paymentStatus, shippingAddress, bankDetails } = req.body;
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'items are required' });
        }
        if (!shippingAddress || typeof shippingAddress !== 'object') {
            return res.status(400).json({ message: 'shippingAddress is required' });
        }

        const shippingFields = ['fullName', 'phone', 'addressLine', 'city', 'state', 'pincode'];
        for (const field of shippingFields) {
            if (!shippingAddress[field] || !String(shippingAddress[field]).trim()) {
                return res.status(400).json({ message: `${field} is required in shippingAddress` });
            }
        }

        const finalPaymentMethod = paymentMethod === 'online' ? 'online' : 'cod';
        const finalPaymentStatus = finalPaymentMethod === 'online'
            ? (paymentStatus === 'paid' ? 'paid' : 'unpaid')
            : 'unpaid';

        let normalizedBankDetails;
        if (finalPaymentMethod === 'online') {
            if (!bankDetails || typeof bankDetails !== 'object') {
                return res.status(400).json({ message: 'bankDetails are required for online payment' });
            }

            const bankFields = ['bankName', 'accountHolderName', 'accountNumber', 'ifscCode'];
            for (const field of bankFields) {
                if (!bankDetails[field] || !String(bankDetails[field]).trim()) {
                    return res.status(400).json({ message: `${field} is required in bankDetails for online payment` });
                }
            }

            normalizedBankDetails = {
                bankName: String(bankDetails.bankName).trim(),
                accountHolderName: String(bankDetails.accountHolderName).trim(),
                accountNumber: String(bankDetails.accountNumber).trim(),
                ifscCode: String(bankDetails.ifscCode).trim(),
            };
        }

        const created = await Order.create({
            items,
            total,
            userEmail,
            userName,
            paymentMethod: finalPaymentMethod,
            paymentStatus: finalPaymentStatus,
            shippingAddress: {
                fullName: String(shippingAddress.fullName).trim(),
                phone: String(shippingAddress.phone).trim(),
                addressLine: String(shippingAddress.addressLine).trim(),
                city: String(shippingAddress.city).trim(),
                state: String(shippingAddress.state).trim(),
                pincode: String(shippingAddress.pincode).trim(),
            },
            bankDetails: normalizedBankDetails,
        });
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
});

router.get('/orders', async (req, res, next) => {
    try {
        const { userEmail } = req.query;
        const query = userEmail ? { userEmail } : {};
        const orders = await Order.find(query).sort({ createdAt: -1 }).lean();
        res.json(orders);
    } catch (error) {
        next(error);
    }
});

router.put('/orders/:id', async (req, res, next) => {
    try {
        const { status, itemIndex } = req.body;
        const allowed = ['pending', 'accepted', 'cancelled'];
        if (status && !allowed.includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Allowed: pending, accepted, cancelled' });
        }
        let updated;
        if (itemIndex !== undefined && itemIndex !== null) {
            // Update specific item status
            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ message: 'Order not found' });
            if (order.items[itemIndex]) {
                order.items[itemIndex].status = status;
                await order.save();
                updated = await Order.findById(req.params.id).lean();
            } else {
                return res.status(404).json({ message: 'Item not found' });
            }
        } else {
            // Update order status and all item statuses
            const order = await Order.findById(req.params.id);
            if (!order) return res.status(404).json({ message: 'Order not found' });
            if (status) {
                order.status = status;
                order.items = order.items.map((item) => ({
                    ...item.toObject?.() || item,
                    status,
                }));
            }
            await order.save();
            updated = await Order.findById(req.params.id).lean();
        }
        if (!updated) return res.status(404).json({ message: 'Order not found' });
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

router.delete('/orders/:id', async (req, res, next) => {
    try {
        const deleted = await Order.findByIdAndDelete(req.params.id).lean();
        if (!deleted) return res.status(404).json({ message: 'Order not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

// Support tickets
router.post('/support', optionalVerifyToken, async (req, res, next) => {
    try {
        const { subject, message, userEmail, userName } = req.body;
        if (!message) return res.status(400).json({ message: 'message is required' });
        const ticketData = {
            message: String(message).trim()
        };

        // If authenticated, prefer secure identity from JWT/user record
        if (req.userId) {
            const user = await User.findById(req.userId).select('email name').lean();
            if (!user) return res.status(401).json({ message: 'User not found' });
            ticketData.userEmail = user.email;
            ticketData.userName = user.name;
        } else {
            // Guest flow: accept email/name from body, but require an email
            if (!userEmail) {
                return res.status(400).json({ message: 'email is required for guest support' });
            }
            ticketData.userEmail = String(userEmail).trim();
            if (userName) {
                ticketData.userName = String(userName).trim();
            }
        }
        if (subject) ticketData.subject = String(subject).trim();
        const created = await SupportTicket.create(ticketData);
        res.status(201).json(created);
    } catch (error) {
        next(error);
    }
});

router.get('/support', async (req, res, next) => {
    try {
        const tickets = await SupportTicket.find({}).sort({ createdAt: -1 }).lean();
        res.json(tickets);
    } catch (error) {
        next(error);
    }
});

router.put('/support/:id', async (req, res, next) => {
    try {
        const { status } = req.body;
        const allowed = ['open', 'closed', 'solved', 'not_solved'];
        if (status && !allowed.includes(status)) return res.status(400).json({ message: 'invalid status' });
        const updated = await SupportTicket.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).lean();
        if (!updated) return res.status(404).json({ message: 'Ticket not found' });

        // When marking as solved, unblock the customer if they are blocked
        if (status === 'solved' && updated.userEmail) {
            await User.findOneAndUpdate(
                { email: updated.userEmail.toLowerCase().trim(), isAdmin: { $ne: true }, isBlocked: true },
                { $set: { isBlocked: false } }
            );
        }

        res.json(updated);
    } catch (error) {
        next(error);
    }
});

router.delete('/support/:id', async (req, res, next) => {
    try {
        const deleted = await SupportTicket.findByIdAndDelete(req.params.id).lean();
        if (!deleted) return res.status(404).json({ message: 'Ticket not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.delete('/support', async (req, res, next) => {
    try {
        const result = await SupportTicket.deleteMany({});
        res.json({ success: true, deletedCount: result.deletedCount });
    } catch (error) {
        next(error);
    }
});
router.get('/customers/:id', async (req, res, next) => {
    try {
        const user = await User.findOne({ _id: req.params.id, isAdmin: { $ne: true } })
            .select('_id email name createdAt updatedAt isBlocked')
            .lean();
        if (!user) return res.status(404).json({ message: 'Customer not found' });
        res.json(user);
    } catch (error) {
        next(error);
    }
});

router.post('/customers/:id/block', async (req, res, next) => {
    try {
        const updated = await User.findOneAndUpdate(
            { _id: req.params.id, isAdmin: { $ne: true } },
            { $set: { isBlocked: true } },
            { new: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.post('/customers/:id/unblock', async (req, res, next) => {
    try {
        const updated = await User.findOneAndUpdate(
            { _id: req.params.id, isAdmin: { $ne: true } },
            { $set: { isBlocked: false } },
            { new: true }
        ).lean();
        if (!updated) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

router.delete('/customers/:id', async (req, res, next) => {
    try {
        const deleted = await User.findOneAndDelete({ _id: req.params.id, isAdmin: { $ne: true } }).lean();
        if (!deleted) return res.status(404).json({ message: 'Customer not found' });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

// Products CRUD
router.get('/products', async (req, res, next) => {
	try {
		// Check if request is from admin (has Authorization header)
		const authHeader = req.headers.authorization || req.headers.Authorization;
		// If Authorization header exists and is not empty, it's an admin request
		const isAdminRequest = authHeader && String(authHeader).trim().length > 0;
		
		console.log(`[GET /products] Auth header present: ${!!authHeader}, isAdminRequest: ${isAdminRequest}`);
		if (authHeader) {
			console.log(`[GET /products] Auth header value: ${String(authHeader).substring(0, 20)}...`);
		}
		
		// IMPORTANT: Admin sees ALL products (including deactivated with isActive: false)
		// Client sees only active products (isActive !== false, meaning true, undefined, or null)
		let products;
		if (isAdminRequest) {
			// Admin: Return ALL products without ANY filter - this includes deactivated products
			// Use empty query {} to get everything, no matter what isActive value is
			// DO NOT filter by isActive for admin requests
			products = await Product.find({}).sort({ createdAt: -1 }).lean();
			
			// Verify we got all products including deactivated
			const deactivatedCount = products.filter(p => p.isActive === false).length;
			const activeCount = products.filter(p => p.isActive !== false).length;
			
			console.log(`[GET /products] ✓ ADMIN REQUEST: Returning ${products.length} total products`);
			console.log(`[GET /products]   - Active: ${activeCount}`);
			console.log(`[GET /products]   - Deactivated: ${deactivatedCount}`);
			
			// Double-check: Make sure we're not filtering
			if (products.length === 0) {
				const totalInDb = await Product.countDocuments({});
				console.log(`[GET /products] WARNING: No products returned, but ${totalInDb} exist in database`);
			}
		} else {
			// Client: Return only active products (exclude isActive: false)
			products = await Product.find({ isActive: { $ne: false } }).sort({ createdAt: -1 }).lean();
			console.log(`[GET /products] CLIENT REQUEST: Returning ${products.length} products (only active)`);
		}
		
		res.json(products);
	} catch (error) {
		console.error('[GET /products] Error:', error);
		next(error);
	}
});

router.get('/products/:id', async (req, res, next) => {
	try {
		const authHeader = req.headers.authorization;
		const isAdmin = authHeader && authHeader.startsWith('Bearer ');
		// Admin can see ANY product (including deactivated), clients only see active products
		const query = isAdmin ? { _id: req.params.id } : { _id: req.params.id, isActive: { $ne: false } };
		const product = await Product.findOne(query).lean();
		if (!product) return res.status(404).json({ message: 'Product not found' });
		res.json(product);
	} catch (error) {
		next(error);
	}
});

router.post('/products', productImageUpload, async (req, res, next) => {
	try {
        const { name, price, description, category } = req.body;
        let { image } = req.body;

        if (req.file) {
            const base64 = req.file.buffer.toString('base64');
            image = `data:${req.file.mimetype};base64,${base64}`;
        }
		if (!name || price == null) {
			return res.status(400).json({ message: 'name and price are required' });
		}
        const created = await Product.create({
            name,
            price: Number(price),
            image,
            description,
            category,
        });
		res.status(201).json(created);
	} catch (error) {
		next(error);
	}
});

router.put('/products/:id', productImageUpload, async (req, res, next) => {
	try {
        const { name, price, description, category, isActive } = req.body;
        let { image } = req.body;

        if (req.file) {
            const base64 = req.file.buffer.toString('base64');
            image = `data:${req.file.mimetype};base64,${base64}`;
        }
		const updateData = {};
		if (name !== undefined) updateData.name = name;
		if (price !== undefined && price !== '') updateData.price = Number(price);
		if (image !== undefined) updateData.image = image;
		if (description !== undefined) updateData.description = description;
		if (category !== undefined) updateData.category = category;
		if (isActive !== undefined) updateData.isActive = isActive;
		const updated = await Product.findByIdAndUpdate(
			req.params.id,
			updateData,
			{ new: true, runValidators: true }
		).lean();
		if (!updated) return res.status(404).json({ message: 'Product not found' });
		res.json(updated);
	} catch (error) {
		next(error);
	}
});

router.put('/products/:id/toggle-active', async (req, res, next) => {
	try {
		const product = await Product.findById(req.params.id).lean();
		if (!product) return res.status(404).json({ message: 'Product not found' });
		// Treat undefined/null as true (active by default)
		const currentStatus = product.isActive !== false;
		const updated = await Product.findByIdAndUpdate(
			req.params.id,
			{ isActive: !currentStatus },
			{ new: true, runValidators: true }
		).lean();
		res.json(updated);
	} catch (error) {
		next(error);
	}
});

router.delete('/products/:id', async (req, res, next) => {
	try {
		const deleted = await Product.findByIdAndDelete(req.params.id).lean();
		if (!deleted) return res.status(404).json({ message: 'Product not found' });
		res.json({ success: true });
	} catch (error) {
		next(error);
	}
});

module.exports = router;
