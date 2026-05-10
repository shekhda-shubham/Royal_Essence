const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true },
		price: { type: Number, required: true, min: 0 },
		image: { type: String },
		description: { type: String },
		category: { type: String, trim: true },
		isActive: { type: Boolean, default: true },
	},
	{ timestamps: true }
);

const userSchema = new mongoose.Schema(
	{
		email: { type: String, required: true, unique: true, lowercase: true, trim: true },
		passwordHash: { type: String, required: true },
		name: { type: String },
		isAdmin: { type: Boolean, default: false },
		isBlocked: { type: Boolean, default: false },
	},
	{ timestamps: true }
);

const Product = mongoose.model('Product', productSchema);
const User = mongoose.model('User', userSchema);
const categorySchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true, unique: true },
	},
	{ timestamps: true }
);
const Category = mongoose.model('Category', categorySchema);

const orderItemSchema = new mongoose.Schema(
	{
		productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
		name: String,
		image: String,
		price: Number,
		quantity: Number,
		status: { type: String, enum: ['pending', 'accepted', 'cancelled'], default: 'pending' },
	},
	{ _id: false }
);

const orderSchema = new mongoose.Schema(
	{
		items: [orderItemSchema],
		total: { type: Number, required: true },
		userEmail: { type: String },
		userName: { type: String },
		paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
		paymentStatus: { type: String, enum: ['paid', 'unpaid'], default: 'unpaid' },
		shippingAddress: {
			fullName: { type: String, required: true, trim: true },
			phone: { type: String, required: true, trim: true },
			addressLine: { type: String, required: true, trim: true },
			city: { type: String, required: true, trim: true },
			state: { type: String, required: true, trim: true },
			pincode: { type: String, required: true, trim: true },
		},
		bankDetails: {
			bankName: { type: String, trim: true },
			accountHolderName: { type: String, trim: true },
			accountNumber: { type: String, trim: true },
			ifscCode: { type: String, trim: true },
		},
		status: { type: String, enum: ['pending', 'accepted', 'cancelled'], default: 'pending' },
	},
	{ timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);

// Support tickets raised by users
const supportTicketSchema = new mongoose.Schema(
  {
    userEmail: { type: String },
    userName: { type: String },
    subject: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['open', 'closed', 'solved', 'not_solved'], default: 'open' },
  },
  { timestamps: true }
);
const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

module.exports = { Product, User, Category, Order, SupportTicket };
