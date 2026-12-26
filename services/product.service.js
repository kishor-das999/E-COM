import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegExp } from '../utils/escapeRegExp.js';

const sortOptions = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  name_asc: { name: 1, _id: 1 },
};

export async function createProduct(productData) {
  const category = await Category.findOne({
    _id: productData.category,
    isActive: true,
  });

  if (!category) {
    throw new ApiError(400, 'The selected category does not exist or is inactive.');
  }

  return Product.create(productData);
}

export async function listProducts(filters) {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    page,
    limit,
    sort,
  } = filters;

  const query = { isActive: true };

  if (category) {
    query.category = category;
  }

  if (search) {
    const safeSearch = escapeRegExp(search);
    query.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { sku: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    query.price = {};

    if (minPrice !== undefined) {
      query.price.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      query.price.$lte = maxPrice;
    }
  }

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(query),
  ]);

  return {
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProductById(productId) {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
  }).populate('category', 'name slug');

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  return product;
}

export async function updateProduct(productId, changes) {
  const existingProduct = await Product.findById(productId);

  if (!existingProduct) {
    throw new ApiError(404, 'Product not found.');
  }

  const categoryId = changes.category || existingProduct.category;
  const category = await Category.findOne({
    _id: categoryId,
    isActive: true,
  });

  if (!category) {
    throw new ApiError(400, 'The selected category does not exist or is inactive.');
  }

  const product = await Product.findByIdAndUpdate(productId, changes, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug');

  return product;
}

export async function deleteProduct(productId) {
  const product = await Product.findOneAndUpdate(
    { _id: productId, isActive: true },
    { $set: { isActive: false } },
    { new: true, runValidators: true },
  );

  if (!product) {
    throw new ApiError(404, 'Active product not found.');
  }

  return product;
}
