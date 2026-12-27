import React from 'react';

const CouponStats = ({
  coupons,
}) => (
    <div className="coupons-stats">
      <div className="stat-card primary">
        <div className="stat-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
            <line x1="7" y1="7" x2="7.01" y2="7"></line>
          </svg>
        </div>
        <div className="stat-content">
          <h2>Total Coupons</h2>
          <div>
            <span className="stat-value">{coupons.length}</span>
            <span className="stat-label">All Coupons</span>
          </div>
        </div>
      </div>
      <div className="stat-card success">
        <div className="stat-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div className="stat-content">
          <h2>Active Coupons</h2>
          <div>
            <span className="stat-value">{coupons.filter(c => c.isActive).length}</span>
            <span className="stat-label">Currently Active</span>
          </div>
        </div>
      </div>
      <div className="stat-card warning">
        <div className="stat-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        </div>
        <div className="stat-content">
          <h2>Total Redemptions</h2>
          <div>
            <span className="stat-value">{coupons.reduce((sum, c) => sum + (c.usageCount || 0), 0)}</span>
            <span className="stat-label">Times Used</span>
          </div>
        </div>
      </div>
      <div className="stat-card danger">
        <div className="stat-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
        </div>
        <div className="stat-content">
          <h2>Expired Coupons</h2>
          <div>
            <span className="stat-value">{coupons.filter(c => c.endsAt && new Date(c.endsAt) < new Date()).length}</span>
            <span className="stat-label">Past End Date</span>
          </div>
        </div>
      </div>
    </div>
);

export default CouponStats;
