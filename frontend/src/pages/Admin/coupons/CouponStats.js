import React from 'react';
import { CheckIcon, ClockIcon, TagIcon, UsersIcon } from 'lucide-react';

const CouponStats = ({
  coupons,
}) => (
    <div className="coupons-stats">
      <div className="stat-card primary">
        <div className="stat-icon">
          <TagIcon size={24} />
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
          <CheckIcon size={24} />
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
          <UsersIcon size={24} />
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
          <ClockIcon size={24} />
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
