import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

function roundMoney(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

async function findOrCreateCart(userId) {
  const existingCart = await Cart.findOne({ user: userId });

  if (existingCart) {
    return existingCart;
  }

  try {
    return await Cart.create({ user: userId, items: [] });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const cartCreatedByAnotherRequest = await Cart.findOne({ user: userId });
    if (cartCreatedByAnotherRequest) {
      return cartCreatedByAnotherRequest;
    }

    throw error;
  }
}

async function ensureSingleCurrency(cart, targetCurrency) {
  const productIds = cart.items.map((item) => item.product);

  if (productIds.length === 0) {
    return;
  }

  const products = await Product.find({ _id: { $in: productIds } }).select(
    'currency',
  );
  const currencies = new Set([
    targetCurrency,
    ...products.map((product) => product.currency),
  ]);

  if (currencies.size > 1) {
    throw new ApiError(
      409,
      'A cart can contain products in only one currency. Remove items in another currency first.',
    );
  }
}

function formatCart(cart) {
  const products = cart.items
    .map((item) => item.product)
    .filter((product) => product !== null);
  const currencies = new Set(products.map((product) => product.currency));

  if (currencies.size > 1) {
    throw new ApiError(
      409,
      'The cart contains products in different currencies. Remove items until one currency remains.',
    );
  }

  const currency = products[0]?.currency || null;
  const items = cart.items.map((item) => {
    const product = item.product;
    const isAvailable =
      Boolean(product) && product.isActive && product.stock >= item.quantity;
    const unitPrice = product?.isActive ? product.price : null;
    const lineTotal =
      unitPrice === null ? null : roundMoney(unitPrice * item.quantity);

    let availability;
    if (!product) {
      availability = 'unavailable';
    } else if (!product.isActive) {
      availability = 'inactive';
    } else if (product.stock < item.quantity) {
      availability = 'insufficient_stock';
    } else {
      availability = 'available';
    }

    return {
      productId: product?._id.toString() || null,
      product: product
        ? {
            id: product._id.toString(),
            name: product.name,
            slug: product.slug,
            price: product.price,
            currency: product.currency,
            stock: product.stock,
            images: product.images,
          }
        : null,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      isAvailable,
      availability,
    };
  });

  const total = roundMoney(
    items.reduce((sum, item) => sum + (item.lineTotal || 0), 0),
  );

  return {
    id: cart._id.toString(),
    items,
    currency,
    total,
    canCheckout: items.length > 0 && items.every((item) => item.isAvailable),
    updatedAt: cart.updatedAt,
  };
}

async function loadCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name slug price currency stock images isActive',
  });

  if (!cart) {
    return {
      id: null,
      items: [],
      currency: null,
      total: 0,
      canCheckout: false,
      updatedAt: null,
    };
  }

  return formatCart(cart);
}

export async function getUserCart(userId) {
  return loadCart(userId);
}

export async function addProductToCart(userId, productId, quantity) {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
  });

  if (!product) {
    throw new ApiError(404, 'Active product not found.');
  }

  if (product.stock < quantity) {
    throw new ApiError(409, 'Requested quantity exceeds available stock.');
  }

  const cart = await findOrCreateCart(userId);
  await ensureSingleCurrency(cart, product.currency);

  const existingItem = cart.items.find(
    (item) => item.product.toString() === product._id.toString(),
  );
  const newQuantity = (existingItem?.quantity || 0) + quantity;

  if (!Number.isSafeInteger(newQuantity) || newQuantity > product.stock) {
    throw new ApiError(409, 'Requested quantity exceeds available stock.');
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  return loadCart(userId);
}

export async function updateCartProductQuantity(userId, productId, quantity) {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
  });

  if (!product) {
    throw new ApiError(404, 'Active product not found.');
  }

  if (product.stock < quantity) {
    throw new ApiError(409, 'Requested quantity exceeds available stock.');
  }

  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, 'Cart not found.');
  }

  const item = cart.items.find(
    (cartItem) => cartItem.product.toString() === product._id.toString(),
  );

  if (!item) {
    throw new ApiError(404, 'Product is not in the cart.');
  }

  await ensureSingleCurrency(cart, product.currency);
  item.quantity = quantity;
  await cart.save();

  return loadCart(userId);
}

export async function removeProductFromCart(userId, productId) {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, 'Cart not found.');
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId,
  );

  if (itemIndex === -1) {
    throw new ApiError(404, 'Product is not in the cart.');
  }

  cart.items.splice(itemIndex, 1);
  await cart.save();

  return loadCart(userId);
}

export async function clearUserCart(userId) {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return loadCart(userId);
  }

  cart.items = [];
  await cart.save();

  return loadCart(userId);
}
