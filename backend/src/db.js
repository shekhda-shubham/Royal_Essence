require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('./models');

const connectToDatabase = async () => {
	const mongoUri = process.env.MONGO_URI;
	if (!mongoUri) {
		throw new Error('MONGO_URI is not set in environment');
	}

	mongoose.set('strictQuery', true);

	await mongoose.connect(mongoUri, {
		// Use default mongoose options; customize here if needed
	});

	return mongoose.connection;
};

const ensureAdminUser = async () => {
	const adminEmail = process.env.ADMIN_EMAIL;
	const adminPassword = process.env.ADMIN_PASSWORD;
	const adminName = process.env.ADMIN_NAME || 'Admin';
	if (!adminEmail || !adminPassword) return; // skip if not configured
	const existing = await User.findOne({ email: adminEmail });
	if (existing) {
		if (!existing.isAdmin) {
			existing.isAdmin = true;
			await existing.save();
			console.log('Promoted existing user to admin:', adminEmail);
		}
		return;
	}
	const passwordHash = await bcrypt.hash(adminPassword, 10);
	await User.create({ email: adminEmail, passwordHash, name: adminName, isAdmin: true });
	console.log('Seeded default admin:', adminEmail);
};

module.exports = { connectToDatabase, ensureAdminUser };
