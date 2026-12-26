import { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { formatMoney } from '../format.js';

export default function ProductDialog({
  product,
  token,
  onClose,
  onAdd,
  onRequestLogin,
}) {
  const [reviews, setReviews] = useState([]);
  const [reviewError, setReviewError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  async function loadReviews() {
    try {
      const result = await apiRequest(
        `/api/products/${product._id}/reviews?page=1&limit=10`,
      );
      setReviews(result.data || []);
      setReviewError('');
    } catch (error) {
      setReviewError(error.message);
    }
  }

  useEffect(() => {
    loadReviews();
  }, [product._id]);

  async function submitReview(event) {
    event.preventDefault();
    if (!token) {
      onRequestLogin();
      return;
    }

    setReviewBusy(true);
    setReviewError('');
    try {
      await apiRequest(`/api/products/${product._id}/reviews`, {
        method: 'POST',
        token,
        body: { rating: Number(rating), comment },
      });
      setComment('');
      await loadReviews();
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="dialog product-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="product-dialog-grid">
          <div className="detail-art">
            {product.images?.[0] ? (
              <img src={product.images[0]} alt={product.name} />
            ) : (
              <span>{product.name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div className="detail-content">
            <span className="eyebrow">{product.category?.name || 'E-COM EDIT'}</span>
            <h2 id="product-dialog-title">{product.name}</h2>
            <strong className="detail-price">
              {formatMoney(product.price, product.currency)}
            </strong>
            <p>{product.description}</p>
            <p className="detail-stock">
              {product.stock > 0 ? `${product.stock} available` : 'Currently out of stock'}
            </p>
            <button
              className="button button-dark"
              type="button"
              disabled={product.stock < 1}
              onClick={() => onAdd(product)}
            >
              Add to bag
            </button>
          </div>
        </div>
        <div className="reviews-area">
          <div className="section-heading compact-heading">
            <div>
              <span className="eyebrow">FROM THE COMMUNITY</span>
              <h3>Product reviews</h3>
            </div>
            <span className="review-count">{reviews.length} shown</span>
          </div>
          {reviewError && <p className="inline-error">{reviewError}</p>}
          {reviews.length === 0 && !reviewError && (
            <p className="muted-copy">No reviews yet. Reviews are available after delivery.</p>
          )}
          <div className="review-list">
            {reviews.map((review) => (
              <article className="review-item" key={review._id}>
                <div className="review-topline">
                  <strong>{review.user?.name || 'Customer'}</strong>
                  <span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                </div>
                <p>{review.comment || 'Rated this product.'}</p>
              </article>
            ))}
          </div>
          <form className="review-form" onSubmit={submitReview}>
            <label>
              Your rating
              <select value={rating} onChange={(event) => setRating(event.target.value)}>
                {[5, 4, 3, 2, 1].map((value) => (
                  <option value={value} key={value}>{value} stars</option>
                ))}
              </select>
            </label>
            <label className="review-comment">
              Comment
              <input
                maxLength={2000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share a little about your experience"
              />
            </label>
            <button className="button button-outline" type="submit" disabled={reviewBusy}>
              {reviewBusy ? 'Sending…' : 'Submit review'}
            </button>
          </form>
          <p className="fine-print">Only customers with a delivered order can post a review.</p>
        </div>
      </section>
    </div>
  );
}
