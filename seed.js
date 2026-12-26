import mongoose from 'mongoose';
import Category from './models/Category.js';
import Product from './models/Product.js';
import { connectDB } from './server/config/db.js';

const sampleCategory = {
  name: 'Electronics',
  slug: 'sample-electronics',
  description: 'Electronics and everyday tech accessories.',
};

const sampleProducts = [
  {
    name: 'Wireless Headphones',
    slug: 'sample-wireless-headphones',
    description: 'Comfortable wireless headphones for everyday listening.',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
    ],
    price: 49.99,
    stock: 20,
  },
  {
    name: 'Bluetooth Speaker',
    slug: 'sample-bluetooth-speaker',
    description: 'A compact Bluetooth speaker for music at home or on the go.',
    images: [
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85',
    ],
    price: 34.99,
    stock: 25,
  },
  {
    name: 'Smartwatch',
    slug: 'sample-smartwatch',
    description: 'A simple smartwatch for notifications and daily activity.',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
    ],
    price: 79.99,
    stock: 15,
  },
  {
    name: 'Mechanical Keyboard',
    slug: 'sample-mechanical-keyboard',
    description: 'A sturdy mechanical keyboard for work and everyday typing.',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85',
    ],
    price: 64.99,
    stock: 12,
  },
  {
    name: 'Wireless Mouse',
    slug: 'sample-wireless-mouse',
    description: 'A lightweight wireless mouse with a comfortable shape.',
    images: [
      'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=85',
    ],
    price: 24.99,
    stock: 30,
  },
  {
    name: 'USB-C Hub',
    slug: 'sample-usb-c-hub',
    description: 'A multi-port USB-C hub for connecting everyday devices.',
    images: [
      'https://images.unsplash.com/photo-1760376789487-994070337c76?auto=format&fit=crop&w=900&q=85',
    ],
    price: 29.99,
    stock: 18,
  },
  {
    name: 'Desk Lamp',
    slug: 'sample-desk-lamp',
    description: 'An adjustable LED desk lamp for focused work and reading.',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
    ],
    price: 39.99,
    stock: 14,
  },
  {
    name: 'Power Bank',
    slug: 'sample-power-bank',
    description: 'A portable power bank for charging devices while travelling.',
    images: [
      'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=85',
    ],
    price: 27.99,
    stock: 22,
  },
  {
    name: 'HD Webcam',
    slug: 'sample-hd-webcam',
    description: 'An easy-to-use HD webcam for calls, meetings, and streaming.',
    images: [
      'https://images.unsplash.com/photo-1623949556303-b0d17d198863?auto=format&fit=crop&w=900&q=85',
    ],
    price: 44.99,
    stock: 10,
  },
  {
    name: 'Portable SSD',
    slug: 'sample-portable-ssd',
    description: 'A compact portable SSD for storing and moving your files.',
    images: [
      'https://images.unsplash.com/photo-1613070541337-b40942ee6527?auto=format&fit=crop&w=900&q=85',
    ],
    price: 89.99,
    stock: 8,
  },
].map((product) => ({
  ...product,
  currency: 'BDT',
}));

async function seedDatabase() {
  try {
    await connectDB();

    await Category.updateOne(
      { slug: sampleCategory.slug },
      {
        $set: {
          name: sampleCategory.name,
          description: sampleCategory.description,
        },
        $setOnInsert: {
          slug: sampleCategory.slug,
        },
      },
      { upsert: true, runValidators: true },
    );

    const category = await Category.findOne({
      slug: sampleCategory.slug,
    }).select('_id');

    if (!category) {
      throw new Error('The sample category could not be loaded.');
    }

    for (const product of sampleProducts) {
      const { currency, name, description, images, ...productFields } = product;
      await Product.updateOne(
        { slug: productFields.slug },
        {
          $set: {
            currency,
            name,
            description,
            images,
          },
          $setOnInsert: {
            ...productFields,
            category: category._id,
          },
        },
        { upsert: true, runValidators: true },
      );
    }

    console.log(`${sampleProducts.length} sample products are available.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase().catch((error) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(`Seed failed (${errorType}).`);
  process.exitCode = 1;
});
