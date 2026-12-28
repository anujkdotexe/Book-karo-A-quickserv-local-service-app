import React from 'react';
import { CheckIcon, ShoppingCartIcon, StarIcon, ThumbsUpIcon, XIcon } from 'lucide-react';

const ServiceMainContent = ({
  fetchReviews,
  getFilteredAndSortedReviews,
  getRatingDistribution,
  handleAddToCart,
  handleBookNow,
  handleHelpfulVote,
  helpfulReviews,
  id,
  isInCart,
  reviewFilter,
  reviewSort,
  reviews,
  reviewsError,
  service,
  setReviewFilter,
  setReviewSort,
  setShowAllReviews,
  showAllReviews,
}) => (
    <div className="service-main-content">
      <section className="service-section">
        <h3>About This Service</h3>
        <p className="service-description">{service.description}</p>
      </section>

      <section className="service-section">
        <h3>Service Location</h3>
        <div className="location-info">
          <p><strong>Address:</strong> {service.address}</p>
          <p><strong>City:</strong> {service.city}, {service.state}</p>
          <p><strong>PIN Code:</strong> {service.postalCode}</p>
        </div>
      </section>

      {service.isAvailable && (
        <section className="service-section">
          <div className="action-buttons-row">
            <button 
              className="btn btn-primary btn-action"
              onClick={handleBookNow}
            >
              Book Now
            </button>
            <button
              className={`btn btn-outline btn-action ${isInCart(parseInt(id)) ? 'in-cart' : ''}`}
              onClick={handleAddToCart}
              disabled={isInCart(parseInt(id))}
            >
              {isInCart(parseInt(id)) ? (
                <>
                  <CheckIcon size={20} />
                  In Cart
                </>
              ) : (
                <>
                  <ShoppingCartIcon size={20} />
                  Add to Cart
                </>
              )}
            </button>
          </div>
        </section>
      )}

      <section className="service-section reviews-section">
          {/* Review Header with Sort */}
          <div className="review-header-controls">
            <h3>Customer Reviews</h3>
            <div className="review-sort">
              <label>Sort by:</label>
              <select value={reviewSort} onChange={(e) => setReviewSort(e.target.value)}>
                <option value="RECENT">Most Recent</option>
                <option value="TOP">Top Reviews</option>
                <option value="HIGH_TO_LOW">Highest to Lowest</option>
                <option value="LOW_TO_HIGH">Lowest to Highest</option>
              </select>
            </div>
          </div>

          {/* Rating Summary */}
          <div className="rating-summary">
            <div className="rating-overview">
              <div className="average-rating">
                <div className="rating-number">{service.averageRating ? parseFloat(service.averageRating).toFixed(1) : '0.0'}</div>
                <div className="rating-stars-large">
                  {[1, 2, 3, 4, 5].map(star => (
                    <StarIcon size={24} key={star} fill={star <= Math.round(service.averageRating || 0) ? '#2563eb' : '#e5e7eb'} color="none" />
                  ))}
                </div>
                <div className="rating-count">{reviews.length} ratings</div>
              </div>

              <div className="rating-distribution">
                {[5, 4, 3, 2, 1].map(star => {
                  const distribution = getRatingDistribution();
                  const count = distribution[star] || 0;
                  const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                  return (
                    <div 
                      key={star} 
                      className={`rating-bar-row ${reviewFilter === star.toString() ? 'active' : ''}`}
                      onClick={() => {
                        const newFilter = reviewFilter === star.toString() ? 'ALL' : star.toString();
                        setReviewFilter(newFilter);
                        fetchReviews(newFilter === 'ALL' ? null : parseInt(newFilter));
                      }}
                    >
                      <span className="star-label">{star} star</span>
                      <div className="rating-bar-container">
                        <div className="rating-bar" style={{ width: `${percentage}%` }}></div>
                      </div>
                      <span className="rating-count-text">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter Badge */}
          {reviewFilter !== 'ALL' && (
            <div className="review-filter-info">
              <span className="filter-badge">
                Showing {reviewFilter}-star reviews
                <button onClick={() => { setReviewFilter('ALL'); fetchReviews(null); }} className="clear-filter" aria-label="Clear filter"><XIcon size={16} /></button>
              </span>
            </div>
          )}

          {/* Reviews List */}
          <div className="reviews-list">
            {(() => {
              const filteredReviews = getFilteredAndSortedReviews();

              if (reviews.length === 0) {
                return (
                  <div className="no-reviews-message">
                    <p>{reviewsError ? 'Reviews could not be loaded. Please refresh the page.' : 'No reviews yet. Be the first to review this service!'}</p>
                  </div>
                );
              }

              return filteredReviews
                .slice(0, showAllReviews ? undefined : 5)
                .map((review) => (
                <div key={review.id} className="review-card">
                  <div className="review-header">
                    <div className="review-user-info">
                      <div className="review-user-avatar">
                        {(review.userName || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div className="review-user">{review.userName || 'Anonymous'}</div>
                    </div>
                    <div className="review-rating-stars">
                      {[1, 2, 3, 4, 5].map(star => (
                        <StarIcon size={16} key={star} fill={star <= Math.round(review.rating || 0) ? '#2563eb' : '#e5e7eb'} color="none" />
                      ))}
                      <span className="rating-text">{review.rating?.toFixed(1) || '0.0'} out of 5</span>
                    </div>
                  </div>

                  <div className="review-date">
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'Date not available'}
                  </div>

                  <p className="review-comment">{review.comment || 'No comment provided'}</p>

                  <div className="review-footer">
                    <button 
                      className="helpful-btn"
                      onClick={() => handleHelpfulVote(review.id)}
                    >
                      <ThumbsUpIcon size={16} />
                      Helpful ({helpfulReviews[review.id] || review.helpfulCount || 0})
                    </button>
                  </div>
                </div>
              ));
            })()}
          </div>

          {/* Load More Button */}
          {getFilteredAndSortedReviews().length > 5 && (
            <div className="review-load-more">
              {!showAllReviews ? (
                <button 
                  className="btn btn-outline btn-load-more"
                  onClick={() => setShowAllReviews(true)}
                >
                  View All {getFilteredAndSortedReviews().length} Reviews
                </button>
              ) : (
                <button 
                  className="btn btn-outline btn-load-more"
                  onClick={() => setShowAllReviews(false)}
                >
                  Show Less
                </button>
              )}
            </div>
          )}
      </section>
    </div>
);

export default ServiceMainContent;
