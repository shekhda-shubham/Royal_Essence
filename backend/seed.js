require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./src/models');

const sampleProducts = [
  {
    name: "Luxury Perfume 1",
    price: 1999.99,
    description: "A luxurious fragrance with notes of jasmine and vanilla",
    category: "Perfume",
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&auto=format&fit=crop"
  },
  {
    name: "Exclusive Fragrance 2",
    price: 2499.99,
    description: "An exclusive blend of oriental and floral notes",
    category: "Perfume",
    image: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&auto=format&fit=crop"
  },
  {
    name: "Premium Scent 3",
    price: 1799.99,
    description: "A premium scent with lasting impression",
    category: "Perfume",
    image: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=400&auto=format&fit=crop"
  },
  {
    name: "Signature Collection 4",
    price: 3299.99,
    description: "From our signature collection of fine fragrances",
    category: "Perfume",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400&auto=format&fit=crop"
  }
];

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing products
    await Product.deleteMany({});
    console.log('Cleared existing products');

    // Insert sample products
    const inserted = await Product.insertMany(sampleProducts);
    console.log('Inserted sample products:', inserted.length);

    console.log('Seeding completed successfully');
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedProducts();