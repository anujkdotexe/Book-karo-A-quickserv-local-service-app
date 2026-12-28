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
import { CalendarIcon, ChartNoAxesColumnIcon, DollarSignIcon, HouseIcon, RefreshCwIcon, UsersIcon, WrenchIcon } from 'lucide-react';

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
            <RefreshCwIcon size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="analytics-tabs">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <ChartNoAxesColumnIcon size={20} />
            Overview
          </button>
          <button 
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <UsersIcon size={20} />
            Users
          </button>
          <button 
            className={`tab-btn ${activeTab === 'vendors' ? 'active' : ''}`}
            onClick={() => setActiveTab('vendors')}
          >
            <HouseIcon size={20} />
            Vendors
          </button>
          <button 
            className={`tab-btn ${activeTab === 'services' ? 'active' : ''}`}
            onClick={() => setActiveTab('services')}
          >
            <WrenchIcon size={20} />
            Services
          </button>
          <button 
            className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            <CalendarIcon size={20} />
            Bookings
          </button>
          <button 
            className={`tab-btn ${activeTab === 'revenue' ? 'active' : ''}`}
            onClick={() => setActiveTab('revenue')}
          >
            <DollarSignIcon size={20} />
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
