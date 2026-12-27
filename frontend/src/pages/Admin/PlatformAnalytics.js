import React, { useState, useEffect } from 'react';
import adminAPI from '../../services/adminAPI';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './PlatformAnalytics.css';
import OverviewTab from './analytics/OverviewTab';
import UsersTab from './analytics/UsersTab';
import VendorsTab from './analytics/VendorsTab';
import ServicesTab from './analytics/ServicesTab';
import BookingsTab from './analytics/BookingsTab';
import RevenueTab from './analytics/RevenueTab';

const PlatformAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await adminAPI.getPlatformAnalytics();
      setAnalytics(data);
      setError(null);
    } catch (err) {
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="platform-analytics">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="platform-analytics">
        <div className="error-message-card">
          <h3>Error Loading Analytics</h3>
          <p>{error}</p>
          <button onClick={loadAnalytics} className="btn btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  // Extract data from the comprehensive analytics response
  const userAnalytics = analytics?.userAnalytics || {};
  const vendorAnalytics = analytics?.vendorAnalytics || {};
  const serviceAnalytics = analytics?.serviceAnalytics || {};
  const bookingAnalytics = analytics?.bookingAnalytics || {};
  const revenueAnalytics = analytics?.revenueAnalytics || {};
  const customerExperience = analytics?.customerExperienceAnalytics || {};

  // Helper functions
  const formatNumber = (num) => {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatCurrency = (amount) => {
    if (!amount) return '₹0';
    return '₹' + amount.toLocaleString('en-IN');
  };

  // Data calculations
  const totalBookings = bookingAnalytics.totalBookings || 1;
  const statusBreakdown = bookingAnalytics.statusBreakdown || {};
  const categoryRevenues = revenueAnalytics.revenueByCategory || [];
  const totalCategoryRevenue = categoryRevenues.reduce((sum, cat) => sum + (cat.revenue || 0), 0) || 1;

  return (
    <div className="platform-analytics">
      {/* Header with Tabs */}
      <div className="analytics-header">
        <div className="header-content">
          <div>
            <h1>Platform Analytics Dashboard</h1>
            <p>Comprehensive insights into your platform's performance and health</p>
          </div>
          <button onClick={loadAnalytics} className="refresh-btn" title="Refresh data">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="analytics-tabs">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            Overview
          </button>
          <button 
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            Users
          </button>
          <button 
            className={`tab-btn ${activeTab === 'vendors' ? 'active' : ''}`}
            onClick={() => setActiveTab('vendors')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Vendors
          </button>
          <button 
            className={`tab-btn ${activeTab === 'services' ? 'active' : ''}`}
            onClick={() => setActiveTab('services')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
            </svg>
            Services
          </button>
          <button 
            className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            Bookings
          </button>
          <button 
            className={`tab-btn ${activeTab === 'revenue' ? 'active' : ''}`}
            onClick={() => setActiveTab('revenue')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
            Revenue
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab 
        userAnalytics={userAnalytics}
        vendorAnalytics={vendorAnalytics}
        serviceAnalytics={serviceAnalytics}
        bookingAnalytics={bookingAnalytics}
        revenueAnalytics={revenueAnalytics}
        customerExperience={customerExperience}
        formatNumber={formatNumber}
        formatCurrency={formatCurrency}
      />}

      {activeTab === 'users' && <UsersTab 
        userAnalytics={userAnalytics}
        formatNumber={formatNumber}
      />}

      {activeTab === 'vendors' && <VendorsTab 
        vendorAnalytics={vendorAnalytics}
        formatNumber={formatNumber}
        formatCurrency={formatCurrency}
      />}

      {activeTab === 'services' && <ServicesTab 
        serviceAnalytics={serviceAnalytics}
        revenueAnalytics={revenueAnalytics}
        customerExperience={customerExperience}
        formatNumber={formatNumber}
        formatCurrency={formatCurrency}
      />}

      {activeTab === 'bookings' && <BookingsTab 
        bookingAnalytics={bookingAnalytics}
        statusBreakdown={statusBreakdown}
        totalBookings={totalBookings}
        formatNumber={formatNumber}
      />}

      {activeTab === 'revenue' && <RevenueTab 
        revenueAnalytics={revenueAnalytics}
        categoryRevenues={categoryRevenues}
        totalCategoryRevenue={totalCategoryRevenue}
        formatCurrency={formatCurrency}
      />}
    </div>
  );
};

export default PlatformAnalytics;
