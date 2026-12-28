import React from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../../components/LoadingSpinner/LoadingSpinner';
import { ChevronLeftIcon, ChevronRightIcon, HeartIcon, MapPinIcon, SearchXIcon, StarIcon, ZoomInIcon } from 'lucide-react';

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
          <ZoomInIcon size={48} aria-hidden="true" />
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
                      <MapPinIcon size={16} aria-hidden="true" />
                      <span>{service.city || 'N/A'}, {service.state || 'N/A'}</span>
                    </div>
                    <div className="service-rating" aria-label={`Rating ${service.averageRating ? parseFloat(service.averageRating).toFixed(1) : '0.0'} out of 5 stars, ${service.totalReviews || 0} reviews`}>
                      <StarIcon size={16} fill="currentColor" aria-hidden="true" />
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
                  <HeartIcon size={24} fill={favoriteIds.has(service.id) ? '#ef4444' : 'none'} aria-hidden="true" />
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
                <ChevronLeftIcon size={16} aria-hidden="true" />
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
                <ChevronRightIcon size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : !error && !loading ? (
        <div className="no-results-card">
          <SearchXIcon size={48} />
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
