import React from 'react';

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
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  In Cart
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                  </svg>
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
                    <svg key={star} width="24" height="24" viewBox="0 0 24 24" fill={star <= Math.round(service.averageRating || 0) ? '#2563eb' : '#e5e7eb'} stroke="none">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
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
                <button onClick={() => { setReviewFilter('ALL'); fetchReviews(null); }} className="clear-filter">✕</button>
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
                        <svg key={star} width="16" height="16" viewBox="0 0 24 24" fill={star <= Math.round(review.rating || 0) ? '#2563eb' : '#e5e7eb'} stroke="none">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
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
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                      </svg>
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
