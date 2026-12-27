import React from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../../components/LoadingSpinner/LoadingSpinner';

const ServiceResults = ({
  cities,
  clearFilters,
  error,
  favoriteIds,
  favoritePendingRef,
  handleToggleFavorite,
  loading,
  page,
  searchParams,
  services,
  setPage,
  totalPages,
}) => (
    <>
      {/* Services Grid */}
      {loading && services.length === 0 ? (
        <LoadingSpinner message="Loading services..." size="thick" fullScreen />
      ) : !error && services.length === 0 && !loading ? (
        <div className="no-results-message" role="status" aria-live="polite">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="11" y1="8" x2="11" y2="14" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
          <h3>No Services Found</h3>
          <p>We couldn't find any services matching your search criteria.</p>

          {/* Show active filters */}
          {(searchParams.category || searchParams.city || searchParams.location || 
            searchParams.minPrice || searchParams.maxPrice || searchParams.minRating) && (
            <div className="active-filters-info">
              <p><strong>Active filters:</strong></p>
              <ul>
                {searchParams.category && <li>Category: {searchParams.category}</li>}
                {searchParams.city && <li>City: {searchParams.city}</li>}
                {searchParams.location && <li>Location: {searchParams.location}</li>}
                {searchParams.minPrice && <li>Min Price: ₹{searchParams.minPrice}</li>}
                {searchParams.maxPrice && <li>Max Price: ₹{searchParams.maxPrice}</li>}
                {searchParams.minRating && <li>Min Rating: {searchParams.minRating} Stars</li>}
              </ul>
              <p className="suggestion-text">
                <strong>Suggestions:</strong> Try removing some filters or expanding your search area.
              </p>
            </div>
          )}

          <div className="no-results-actions">
            <button 
              onClick={clearFilters}
              className="btn btn-primary"
              aria-label="Clear all filters and show all services"
            >
              Clear All Filters
            </button>
            {cities.length > 0 && (
              <p className="available-cities">
                <strong>Available in:</strong> {cities.slice(0, 5).join(', ')}
                {cities.length > 5 && ` and ${cities.length - 5} more`}
              </p>
            )}
          </div>
        </div>
      ) : !error && services.length > 0 ? (
        <>
          <div className="services-grid" role="list" aria-label="Available services">
            {services.map((service) => (
              <div key={service.id} className="service-card-wrapper" role="listitem">
                <Link
                  to={`/services/${service.id}`}
                  className="service-card"
                  aria-label={`View details for ${service.serviceName}`}
                >
                  <div className="service-header">
                    <h3>{service.serviceName}</h3>
                    <span className="service-category">{service.category}</span>
                  </div>
                  <p className="service-description" title={service.description}>
                    {service.description && service.description.length > 120
                      ? service.description.substring(0, 120).replace(/\s+\S*$/, '') + '...'
                      : service.description || 'No description available'}
                  </p>
                  <div className="service-details">
                    <div className="service-location">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      <span>{service.city || 'N/A'}, {service.state || 'N/A'}</span>
                    </div>
                    <div className="service-rating" aria-label={`Rating ${service.averageRating ? parseFloat(service.averageRating).toFixed(1) : '0.0'} out of 5 stars, ${service.totalReviews || 0} reviews`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                      </svg>
                      <span>{service.averageRating ? parseFloat(service.averageRating).toFixed(1) : '0.0'}</span>
                      <span className="review-count">({service.totalReviews || 0})</span>
                    </div>
                  </div>
                  <div className="service-footer">
                    <div className="service-vendor" aria-label="Service provider">
                      By {service.vendor?.businessName || 
                          (service.vendor?.firstName && service.vendor?.lastName 
                            ? `${service.vendor.firstName} ${service.vendor.lastName}` 
                            : 'Service provider')}
                    </div>
                    <div className="service-price" aria-label={`Price ${service.price || '0'} rupees`}>₹{service.price || '0'}</div>
                  </div>
                </Link>
                <button 
                  className={`favorite-icon-btn ${favoriteIds.has(service.id) ? 'favorited' : ''}`}
                  onClick={(e) => handleToggleFavorite(e, service.id)}
                  aria-label={favoriteIds.has(service.id) ? `Remove ${service.serviceName} from favorites` : `Add ${service.serviceName} to favorites`}
                  disabled={favoritePendingRef.current.has(service.id)}
                >
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="24" 
                    height="24" 
                    viewBox="0 0 24 24" 
                    fill={favoriteIds.has(service.id) ? '#ef4444' : 'none'}
                    stroke="currentColor" 
                    strokeWidth="2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination" role="navigation" aria-label="Pagination navigation">
              <button
                className="btn btn-outline pagination-btn"
                onClick={() => setPage(page - 1)}
                disabled={page === 0}
                aria-label={`Go to previous page, page ${page}`}
                aria-disabled={page === 0}
                tabIndex={page === 0 ? -1 : 0}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
                <span>Previous</span>
              </button>
              <span className="page-info" role="status" aria-live="polite" aria-atomic="true">
                Page {page + 1} of {totalPages}
              </span>
              <button
                className="btn btn-outline pagination-btn"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages - 1}
                aria-label={`Go to next page, page ${page + 2}`}
                aria-disabled={page >= totalPages - 1}
                tabIndex={page >= totalPages - 1 ? -1 : 0}
              >
                <span>Next</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>
          )}
        </>
      ) : !error && !loading ? (
        <div className="no-results-card">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
            <line x1="11" y1="8" x2="11" y2="14" />
          </svg>
          <h2>No Services Found</h2>
          <p>We couldn't find any services matching your search criteria.</p>
          <div className="no-results-suggestions">
            <h3>Try these tips:</h3>
            <ul>
              <li>Check your spelling and try different keywords</li>
              <li>Select a different city or remove location filters</li>
              <li>Adjust your price range or rating filters</li>
              <li>Try browsing all categories</li>
            </ul>
          </div>
          <div className="no-results-actions">
            <button onClick={clearFilters} className="btn btn-primary">
              Clear All Filters
            </button>
            <Link to="/contact" className="btn btn-outline">
              Request a Service
            </Link>
          </div>
        </div>
      ) : null}
    </>
);

export default ServiceResults;
