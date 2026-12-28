import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import './VendorAnalytics.css';
import { CalendarIcon, CircleCheckBigIcon, ClockIcon, DollarSignIcon, StarIcon } from 'lucide-react';

const VendorAnalytics = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/analytics/vendor', { params: { days: dateRange } });
      setAnalytics(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return <LoadingSpinner message="Loading analytics..." fullScreen />;
  }

  if (error) {
    return (
      <ErrorModal
        title="Failed to Load Analytics"
        message={error}
        onRefresh={fetchAnalytics}
        onClose={() => setError(null)}
      />
    );
  }

  return (
    <div className="vendor-analytics-page">
      <div className="analytics-container">
        <div className="analytics-header">
          <h1>Analytics Dashboard</h1>
          <p>Track your performance and revenue</p>
        </div>

        <div className="analytics-date-range">
          <button 
            className={`range-btn ${dateRange === 7 ? 'active' : ''}`}
            onClick={() => setDateRange(7)}
          >
            Last 7 Days
          </button>
          <button 
            className={`range-btn ${dateRange === 30 ? 'active' : ''}`}
            onClick={() => setDateRange(30)}
          >
            Last 30 Days
          </button>
          <button 
            className={`range-btn ${dateRange === 90 ? 'active' : ''}`}
            onClick={() => setDateRange(90)}
          >
            Last 90 Days
          </button>
        </div>

        <div className="analytics-cards-grid">
          <div className="analytics-card">
            <div className="card-icon revenue">
              <DollarSignIcon size={24} />
            </div>
            <div className="card-content">
              <h3>Total Revenue</h3>
              <p className="card-value">{formatCurrency(analytics?.totalRevenue || 0)}</p>
              <p className="card-subtitle">From {analytics?.completedBookings || 0} completed bookings</p>
            </div>
          </div>

          <div className="analytics-card">
            <div className="card-icon bookings">
              <CalendarIcon size={24} />
            </div>
            <div className="card-content">
              <h3>Total Bookings</h3>
              <p className="card-value">{analytics?.totalBookings || 0}</p>
              <p className="card-subtitle">
                {analytics?.pendingBookings || 0} pending, {analytics?.cancelledBookings || 0} cancelled
              </p>
            </div>
          </div>

          <div className="analytics-card">
            <div className="card-icon rating">
              <StarIcon size={24} />
            </div>
            <div className="card-content">
              <h3>Average Rating</h3>
              <p className="card-value">{analytics?.averageServiceRating?.toFixed(1) || '0.0'}</p>
              <p className="card-subtitle">From {analytics?.totalReviews || 0} reviews</p>
            </div>
          </div>

          <div className="analytics-card">
            <div className="card-icon completion">
              <CircleCheckBigIcon size={24} />
            </div>
            <div className="card-content">
              <h3>Completion Rate</h3>
              <p className="card-value">{analytics?.completionRate || 0}%</p>
              <p className="card-subtitle">Avg order: {formatCurrency(analytics?.averageOrderValue || 0)}</p>
            </div>
          </div>
        </div>

        <div className="analytics-sections">
          {/* Top Services Table */}
          <div className="analytics-section">
            <h2>Top Performing Services</h2>
            {analytics?.topServices && analytics.topServices.length > 0 ? (
              <div className="table-responsive">
                <table className="analytics-table">
                  <thead>
                    <tr>
                      <th>Service Name</th>
                      <th>Bookings</th>
                      <th>Revenue</th>
                      <th>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics?.topServices?.map((service, index) => (
                      <tr key={index}>
                        <td>{service.serviceName}</td>
                        <td>{service.bookingCount}</td>
                        <td>{formatCurrency(service.revenue)}</td>
                        <td>
                          <span className="rating-badge">
                            <StarIcon size={16} fill="currentColor" className="rating-star" /> {service.averageRating?.toFixed(1) || 'N/A'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="no-data">No service data available for this period</p>
            )}
          </div>

          {/* Category Stats */}
          <div className="analytics-section">
            <h2>Category Breakdown</h2>
            {analytics?.categoryStats && analytics.categoryStats.length > 0 ? (
              <div className="category-grid">
                {analytics.categoryStats.map((category, index) => (
                  <div key={index} className="category-card">
                    <h3>{category.category}</h3>
                    <div className="category-stats">
                      <div className="stat">
                        <span className="stat-label">Services</span>
                        <span className="stat-value">{category.serviceCount}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Bookings</span>
                        <span className="stat-value">{category.bookingCount}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Revenue</span>
                        <span className="stat-value">{formatCurrency(category.revenue)}</span>
                      </div>
                      <div className="stat">
                        <span className="stat-label">Rating</span>
                        <span className="stat-value"><StarIcon size={16} fill="currentColor" className="rating-star" /> {category.averageRating?.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No category data available</p>
            )}
          </div>

          {/* Recent Activity */}
          <div className="analytics-section">
            <h2>Recent Activity</h2>
            {analytics?.recentActivities && analytics.recentActivities.length > 0 ? (
              <div className="activity-list">
                {analytics.recentActivities.slice(0, 10).map((activity, index) => (
                  <div 
                    key={index} 
                    className="activity-item clickable"
                    onClick={() => navigate('/vendor/bookings')}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="activity-icon">
                      <ClockIcon size={20} />
                    </div>
                    <div className="activity-details">
                      <p className="activity-description">{activity.description}</p>
                      <p className="activity-time">{activity.timestamp}</p>
                    </div>
                    <span className={`activity-status status-${activity.status?.toLowerCase()}`}>
                      {activity.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-data">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorAnalytics;
