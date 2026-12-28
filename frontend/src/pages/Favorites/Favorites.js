import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { favoriteAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import './Favorites.css';
import { HeartIcon, MapPinIcon, SearchIcon, StarIcon } from 'lucide-react';

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const modal = useModal();

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const response = await favoriteAPI.getFavorites();
      setFavorites(response.data.data || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to load favorites');
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (serviceId) => {
    try {
      await favoriteAPI.removeFromFavorites(serviceId);
      setFavorites(favorites.filter(service => service.id !== serviceId));
      modal.success('Service removed from your favorites successfully');
    } catch (err) {
      setError('Failed to remove from favorites');
      modal.error('Failed to remove from favorites. Please try again.');
    }
  };

  return (
    <div className="favorites-page">
      <div className="container">
        <div className="favorites-header">
          <h1>My Favorites</h1>
          <p>Quick access to your favorite services</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        {loading ? (
          <LoadingSpinner message="Loading favorites..." size="thick" fullScreen />
        ) : favorites.length === 0 ? (
          <div className="empty-state-card">
            <HeartIcon size={48} />
            <h2>No Favorites Yet</h2>
            <p>Save your favorite services for quick access and easy booking next time!</p>
            <div className="empty-state-benefits">
              <h3>Benefits of saving favorites:</h3>
              <ul>
                <li>Quick access to services you love</li>
                <li>Get notified about special offers</li>
                <li>Track your favorite service providers</li>
                <li>Easily compare and book later</li>
              </ul>
            </div>
            <Link to="/services" className="btn btn-primary btn-large btn-cta-prominent">
              <SearchIcon size={20} style={{marginRight: '8px'}} />
              Find Services to Favorite
            </Link>
          </div>
        ) : (
          <div className="favorites-grid">
            {favorites.map((service) => (
              <div key={service.id} className="favorite-card">
                <div className="favorite-header">
                  <Link to={`/services/${service.id}`} className="service-link">
                    <h3>{service.serviceName}</h3>
                  </Link>
                  <button
                    className="remove-favorite-btn"
                    onClick={() => handleRemoveFavorite(service.id)}
                    title="Remove from favorites"
                  >
                    <HeartIcon size={20} fill="currentColor" />
                  </button>
                </div>

                <div className="service-category">
                  {service.category}
                </div>

                <p className="service-description">
                  {service.description && service.description.length > 120
                    ? `${service.description.substring(0, 120)}...`
                    : service.description}
                </p>

                <div className="service-details">
                  <div className="service-location">
                    <MapPinIcon size={16} />
                    {service.city}, {service.state}
                  </div>

                  {service.averageRating > 0 && (
                    <div className="service-rating">
                      <StarIcon size={16} fill="gold" color="gold" />
                      {service.averageRating.toFixed(1)} ({service.totalReviews})
                    </div>
                  )}
                </div>

                <div className="favorite-footer">
                  <div className="service-price">
                    Rs. {service.price?.toLocaleString()}
                  </div>
                  <Link
                    to={`/services/${service.id}`}
                    className="btn btn-primary btn-sm"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;
