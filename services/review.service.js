import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';

export async function createProductReview(productId, userId, reviewData) {
  const product = await Product.findOne({ _id: productId, isActive: true });

  if (!product) {
    throw new ApiError(404, 'Active product not found.');
  }

  const deliveredOrder = await Order.exists({
    user: userId,
    status: 'delivered',
    'items.product': product._id,
  });

  if (!deliveredOrder) {
    throw new ApiError(
      403,
      'You can review a product after it has been delivered in one of your orders.',
    );
  }

  try {
    const review = await Review.create({
      user: userId,
      product: product._id,
      rating: reviewData.rating,
      comment: reviewData.comment,
      verifiedPurchase: true,
    });

    return Review.findById(review._id).populate('user', 'name');
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this product.');
    }

    throw error;
  }
}

export async function listProductReviews(productId, { page, limit, rating }) {
  const productExists = await Product.exists({
    _id: productId,
    isActive: true,
  });

  if (!productExists) {
    throw new ApiError(404, 'Active product not found.');
  }

  const query = { product: productId };
  if (rating !== undefined) {
    query.rating = rating;
  }

  const [reviews, total] = await Promise.all([
    Review.find(query)
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments(query),
  ]);

  return {
    data: reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateMyReview(reviewId, userId, changes) {
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, user: userId },
    changes,
    { new: true, runValidators: true },
  ).populate('user', 'name');

  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  return review;
}

export async function deleteMyReview(reviewId, userId) {
  const review = await Review.findOneAndDelete({
    _id: reviewId,
    user: userId,
  });

  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  return { message: 'Review deleted successfully.' };
}
