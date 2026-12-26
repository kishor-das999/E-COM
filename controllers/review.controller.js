import {
  createProductReview,
  deleteMyReview,
  listProductReviews,
  updateMyReview,
} from '../services/review.service.js';

export async function createReview(request, response) {
  const review = await createProductReview(
    request.params.productId,
    request.user._id,
    request.body,
  );
  response.status(201).json({ data: review });
}

export async function listReviews(request, response) {
  const result = await listProductReviews(
    request.params.productId,
    request.validatedQuery,
  );
  response.status(200).json(result);
}

export async function updateReview(request, response) {
  const review = await updateMyReview(
    request.params.reviewId,
    request.user._id,
    request.body,
  );
  response.status(200).json({ data: review });
}

export async function deleteReview(request, response) {
  const result = await deleteMyReview(
    request.params.reviewId,
    request.user._id,
  );
  response.status(200).json(result);
}
