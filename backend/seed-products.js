require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./src/models');

const products = [
    {
        name: "kalu",
        price: 200,
        description: "Classic fragrance",
        category: "Classic",
        image: "https://example.com/kalu.jpg"
    },
    {
        name: "Luxury Perfume Set",
        price: 1999.99,
        description: "A luxurious set of premium fragrances",
        category: "Premium",
        image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&auto=format&fit=crop"
    },
    {
        name: "Oriental Mist",
        price: 2499.99,
        description: "Exotic oriental fragrance with lasting impression",
        category: "Premium",
        image: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&auto=format&fit=crop"
    },
    {
        name: "Fresh Spring",
        price: 1499.99,
        description: "Light and refreshing spring fragrance",
        category: "Casual",
        image: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=400&auto=format&fit=crop"
    },
    {
        name: "Evening Romance",
        price: 3299.99,
        description: "Perfect fragrance for special evenings",
        category: "Premium",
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

        // Insert new products
        const result = await Product.insertMany(products);
        console.log(`Added ${result.length} products`);
        
        // List all products
        const allProducts = await Product.find().select('name price category').lean();
        console.log('\nProducts in database:');
        allProducts.forEach(p => {
            console.log(`- ${p.name} (${p.category}): ₹${p.price}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
}

seedProducts();