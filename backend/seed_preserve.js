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
    name: "kalu",
    price: 200,
    description: "Classic fragrance",
    category: "Classic",
    image: "https://example.com/kalu.jpg"
  }
];

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Instead of deleting, we'll check and add only missing products
    for (const product of sampleProducts) {
      // Check if product with this name already exists
      const exists = await Product.findOne({ name: product.name });
      if (!exists) {
        await Product.create(product);
        console.log('Added new product:', product.name);
      } else {
        console.log('Product already exists:', product.name);
      }
    }

    // Get total count of products
    const count = await Product.countDocuments();
    console.log('Total products in database:', count);

    console.log('Seeding completed successfully');
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedProducts();