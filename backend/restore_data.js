require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Product } = require('./src/models');

// Define the path to the old data file
const oldDataPath = path.join(__dirname, '..', 'database', 'project.products.json');

async function restoreAndSeedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Read old data
    const oldDataExists = fs.existsSync(oldDataPath);
    if (oldDataExists) {
      const oldDataRaw = fs.readFileSync(oldDataPath, 'utf8');
      const oldData = JSON.parse(oldDataRaw);
      console.log('Found old data records:', oldData.length);

      // Insert old data if not exists
      for (const item of oldData) {
        const exists = await Product.findOne({ 
          $or: [
            { _id: item._id?.$oid },
            { name: item.name }
          ]
        });
        
        if (!exists) {
          const productData = {
            ...item,
            _id: item._id?.$oid // Convert from MongoDB extended JSON format
          };
          if (!productData._id) {
            delete productData._id; // Let MongoDB assign a new ID if none exists
          }
          await Product.create(productData);
          console.log('Restored old product:', item.name);
        } else {
          console.log('Product already exists:', item.name);
        }
      }
    }

    // Add sample products if needed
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
      }
    ];

    for (const product of sampleProducts) {
      const exists = await Product.findOne({ name: product.name });
      if (!exists) {
        await Product.create(product);
        console.log('Added new sample product:', product.name);
      }
    }

    // Show all products
    const allProducts = await Product.find().lean();
    console.log('\nAll products in database:', allProducts.length);
    console.log('Product names:', allProducts.map(p => p.name).join(', '));

  } catch (error) {
    console.error('Error restoring/seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Execute the function
restoreAndSeedProducts().catch(console.error);

