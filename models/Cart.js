import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Cart quantity must be a safe whole number.',
      },
    },
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
      validate: {
        validator: (items) => {
          const productIds = items.map((item) => item.product.toString());
          return new Set(productIds).size === productIds.length;
        },
        message: 'A product can only appear once in the cart.',
      },
    },
  },
  { timestamps: true },
);

const Cart = mongoose.models.Cart || mongoose.model('Cart', cartSchema);

export default Cart;
