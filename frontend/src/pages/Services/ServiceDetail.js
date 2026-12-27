import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { serviceAPI, reviewAPI, favoriteAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useModal } from '../../components/Modal/Modal';
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb';
import './ServiceDetail.css';
import ServiceMainContent from './components/ServiceMainContent';
import ServiceSidebar from './components/ServiceSidebar';

const ServiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, isInCart } = useCart();
  const modal = useModal();
  
  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsError, setReviewsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  
  // Review section state
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [reviewSort, setReviewSort] = useState('RECENT');
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [helpfulReviews, setHelpfulReviews] = useState({});

  const checkFavoriteStatus = useCallback(async () => {
    if (!user) {
      setIsFavorite(false);
      return;
    }
    try {
      const response = await favoriteAPI.checkFavorite(id);
      setIsFavorite(response.data.data === true);
    } catch (err) {
      setIsFavorite(false);
    }
  }, [id, user]);

  const handleToggleFavorite = async () => {
    if (!user) {
      modal.warning('Please login to save favorites');
      navigate('/login');
      return;
    }
    
    try {
      if (isFavorite) {
        await favoriteAPI.removeFromFavorites(id);
        setIsFavorite(false);
        modal.success('Service removed from your favorites');
      } else {
        await favoriteAPI.addToFavorites(id);
        setIsFavorite(true);
        modal.success('Service added to your favorites');
      }
    } catch (err) {
      modal.error('Failed to update favorites. Please try again.');
    }
  };

  const fetchServiceDetails = useCallback(async () => {
    try {
      const response = await serviceAPI.getServiceById(id);
      setService(response.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load service details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchReviews = useCallback(async (filterRating = null) => {
    try {
      const response = await reviewAPI.getServiceReviews(id, filterRating);
      const reviewsData = response.data?.data || [];
      setReviews(reviewsData);
      setReviewsError(false);
    } catch (err) {
      setReviews([]);
      setReviewsError(true);
    }
  }, [id]);

  useEffect(() => {
    setIsFavorite(false);
    
    const loadData = async () => {
      await fetchServiceDetails();
      await fetchReviews();
      await checkFavoriteStatus();
    };
    
    loadData();
    
    return () => {
      setIsFavorite(false);
    };
  }, [id, fetchServiceDetails, fetchReviews, checkFavoriteStatus]);

  const handleBookNow = async () => {
    if (!user) {
      modal.warning('Please login to book services');
      navigate('/login');
      return;
    }

    if (isInCart(parseInt(id))) {
      navigate('/cart');
      return;
    }

    const result = await addToCart({
      id: parseInt(id),
      name: service.serviceName,
      description: service.description,
      price: service.price,
      category: service.category,
      city: service.city,
      state: service.state,
      vendor: service.vendor
    });

    if (result.success) {
      // Show success message and navigate to cart
      modal.success('Service added to cart successfully!', {
        onConfirm: () => navigate('/cart')
      });
    } else {
      modal.error(result.message);
    }
  };

  const handleAddToCart = async () => {
    if (!user) {
      modal.warning('Please login to add services to cart');
      navigate('/login');
      return;
    }

    if (isInCart(parseInt(id))) {
      modal.info('This service is already in your cart');
      navigate('/cart');
      return;
    }

    const result = await addToCart({
      id: parseInt(id),
      name: service.serviceName,
      description: service.description,
      price: service.price,
      category: service.category,
      city: service.city,
      state: service.state,
      vendor: service.vendor
    });

    if (result.success) {
      modal.success('Service added to cart successfully! You can continue shopping or proceed to checkout.');
    } else {
      modal.error(result.message);
    }
  };

  // Calculate rating distribution
  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      const rating = Math.round(review.rating || 0);
      if (rating >= 1 && rating <= 5) {
        distribution[rating]++;
      }
    });
    return distribution;
  };

  // Sort reviews (filtering now done by backend)
  const getFilteredAndSortedReviews = () => {
    let filtered = [...reviews];

    switch (reviewSort) {
      case 'RECENT':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'TOP':
        filtered.sort((a, b) => (helpfulReviews[b.id] || 0) - (helpfulReviews[a.id] || 0));
        break;
      case 'HIGH_TO_LOW':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'LOW_TO_HIGH':
        filtered.sort((a, b) => (a.rating || 0) - (b.rating || 0));
        break;
      default:
        break;
    }

    return filtered;
  };

  const handleHelpfulVote = async (reviewId) => {
    if (!user) {
      modal.warning('Please login to mark reviews as helpful');
      navigate('/login');
      return;
    }

    try {
      const response = await reviewAPI.markHelpful(reviewId);
      const newCount = response.data.data;
      setHelpfulReviews(prev => ({
        ...prev,
        [reviewId]: newCount
      }));
      modal.success('Thank you for your feedback!');
    } catch (err) {
      if (err.response?.status === 401) {
        modal.warning('Please login to mark reviews as helpful');
        navigate('/login');
      } else {
        modal.error('Failed to submit feedback. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading service details...</p>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="error-container">
        <h2>Service Not Found</h2>
        <p>{error || 'The service you are looking for does not exist.'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/services')}>
          Back to Services
        </button>
      </div>
    );
  }

  return (
    <div className="service-detail-page">
      <div className="container">
        <Breadcrumb 
          customItems={[
            { label: 'Services', path: '/services' },
            { label: service.serviceName }
          ]} 
        />
        
        <button className="btn btn-outline back-button" onClick={() => navigate('/services')}>
          Back to Services
        </button>

        <div className="service-detail-container fade-in">
          <div className="service-header-section">
            <div className="service-title-section">
              <h1>{service.serviceName}</h1>
              <span className="service-category-badge">{service.category}</span>
            </div>
            <div className="service-actions-section">
              <button 
                className={`favorite-btn ${isFavorite ? 'favorited' : ''}`}
                onClick={handleToggleFavorite}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="24" 
                  height="24" 
                  viewBox="0 0 24 24" 
                  fill={isFavorite ? '#ef4444' : 'none'}
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                {isFavorite ? 'Saved' : 'Save'}
              </button>
              <div className="service-price-section">
                <div className="price-label">Starting at</div>
                <div className="price-value">₹{service.price}</div>
                <div className="duration-label">Duration: {service.durationMinutes} mins</div>
              </div>
            </div>
          </div>

          <div className="service-rating-section">
            <div className="rating-display">
              <span className="rating-stars">
                {service.averageRating ? parseFloat(service.averageRating).toFixed(1) : '0.0'} ⭐
              </span>
              <span className="rating-count">({service.totalReviews || 0} reviews)</span>
            </div>
            <div className="availability-badge">
              {service.isAvailable ? '✓ Available' : '✗ Not Available'}
            </div>
          </div>

          <div className="service-content-grid">
            <ServiceMainContent
              fetchReviews={fetchReviews}
              getFilteredAndSortedReviews={getFilteredAndSortedReviews}
              getRatingDistribution={getRatingDistribution}
              handleAddToCart={handleAddToCart}
              handleBookNow={handleBookNow}
              handleHelpfulVote={handleHelpfulVote}
              helpfulReviews={helpfulReviews}
              id={id}
              isInCart={isInCart}
              reviewFilter={reviewFilter}
              reviewSort={reviewSort}
              reviews={reviews}
              reviewsError={reviewsError}
              service={service}
              setReviewFilter={setReviewFilter}
              setReviewSort={setReviewSort}
              setShowAllReviews={setShowAllReviews}
              showAllReviews={showAllReviews}
            />

            <ServiceSidebar
              service={service}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetail;
