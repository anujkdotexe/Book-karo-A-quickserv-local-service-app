import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Banners } from '../../components/SiteContent/SiteContent';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './Home.css';
import { CalendarIcon, SearchIcon, StarIcon, UserIcon } from 'lucide-react';

const Home = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    // Redirect admin and vendor to their dashboards immediately
    if (isAuthenticated && user?.role) {
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (user.role === 'VENDOR') {
        navigate('/vendor/dashboard', { replace: true });
      }
      // USER role stays on home page
    }
  }, [isAuthenticated, user, navigate]);

  // Don't render home page if user is admin or vendor (they'll be redirected)
  if (isAuthenticated && user?.role && (user.role === 'ADMIN' || user.role === 'VENDOR')) {
    return <LoadingSpinner message="Redirecting..." fullScreen />;
  }

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="container">
          <div className="hero-content fade-in">
            <h1 className="hero-title">
              Book Services <span className="highlight">Easily</span>
            </h1>
            <p className="hero-subtitle">
              Your trusted marketplace for professional services.
              Find service providers and book online.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <Link to="/services" className="btn-hero-primary">
                  Browse Services
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-hero-primary">
                    Get Started
                  </Link>
                  <Link to="/login" className="btn-hero-secondary">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <Banners position="HOME_TOP" />

      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Why Choose BOOK-KARO?</h2>
          <div className="features-grid">
            <div className="feature-card fade-in">
              <div className="feature-icon-box">
                <SearchIcon size={24} />
              </div>
              <h3>Easy Search</h3>
              <p>Find services by type and location with our powerful search</p>
            </div>
            <div className="feature-card fade-in">
              <div className="feature-icon-box">
                <StarIcon size={24} />
              </div>
              <h3>Customer Reviews</h3>
              <p>Read ratings and reviews left by customers</p>
            </div>
            <div className="feature-card fade-in">
              <div className="feature-icon-box">
                <CalendarIcon size={24} />
              </div>
              <h3>Easy Booking</h3>
              <p>Choose a date and time that suits you</p>
            </div>
            <div className="feature-card fade-in">
              <div className="feature-icon-box">
                <UserIcon size={24} />
              </div>
              <h3>Your Account</h3>
              <p>Manage your bookings, addresses and favorites in one place</p>
            </div>
          </div>
        </div>
      </section>

      <Banners position="HOME_MIDDLE" />

      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Get Started?</h2>
            <p>Create an account and book your first service.</p>
            {!isAuthenticated && (
              <Link to="/register" className="btn-hero-primary">
                Create Free Account
              </Link>
            )}
          </div>
        </div>
      </section>

      <Banners position="HOME_BOTTOM" />
    </div>
  );
};

export default Home;
