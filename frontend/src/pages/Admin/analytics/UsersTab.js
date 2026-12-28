import React from 'react';
import { UsersIcon } from 'lucide-react';

// ============= USERS TAB =============
const UsersTab = ({ userAnalytics, formatNumber }) => {
  return (
    <div className="tab-content">
      <h2 className="tab-title">User Analytics</h2>
      
      {/* User Growth Metrics */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <UsersIcon size={20} />
          </div>
          <div className="stat-content">
            <h2>Total Users</h2>
            <div>
              <span className="stat-value">{formatNumber(userAnalytics.totalUsers)}</span>
              <span className="stat-label">Platform-wide registered users</span>
            </div>
          </div>
        </div>

      </div>

      {/* User Growth Timeline */}
      <div className="analytics-card">
        <h3>User Growth Timeline</h3>
        <div className="timeline-stats">
          <div className="timeline-stat">
            <div className="timeline-label">Today</div>
            <div className="timeline-value">{userAnalytics.newUsersToday || 0}</div>
            <div className="timeline-sublabel">new users</div>
          </div>
          <div className="timeline-stat">
            <div className="timeline-label">This Week</div>
            <div className="timeline-value">{userAnalytics.newUsersThisWeek || 0}</div>
            <div className="timeline-sublabel">new users</div>
          </div>
          <div className="timeline-stat">
            <div className="timeline-label">This Month</div>
            <div className="timeline-value">{userAnalytics.newUsersThisMonth || 0}</div>
            <div className="timeline-sublabel">new users</div>
          </div>
        </div>
      </div>

      {/* User Segmentation */}
      <div className="analytics-card">
        <h3>User Segmentation</h3>
        <div className="segmentation-grid">
          <div className="segment-card customers">
            <div className="segment-icon"></div>
            <div className="segment-value">{formatNumber(userAnalytics.segmentation?.customers || 0)}</div>
            <div className="segment-label">Customers</div>
            <div className="segment-percentage">
              {((userAnalytics.segmentation?.customers || 0) / (userAnalytics.totalUsers || 1) * 100).toFixed(1)}% of total
            </div>
          </div>

          <div className="segment-card vendors">
            <div className="segment-icon"></div>
            <div className="segment-value">{formatNumber(userAnalytics.segmentation?.vendors || 0)}</div>
            <div className="segment-label">Vendors</div>
            <div className="segment-percentage">
              {((userAnalytics.segmentation?.vendors || 0) / (userAnalytics.totalUsers || 1) * 100).toFixed(1)}% of total
            </div>
          </div>

          <div className="segment-card admins">
            <div className="segment-icon"></div>
            <div className="segment-value">{formatNumber(userAnalytics.segmentation?.admins || 0)}</div>
            <div className="segment-label">Admins</div>
            <div className="segment-percentage">
              {((userAnalytics.segmentation?.admins || 0) / (userAnalytics.totalUsers || 1) * 100).toFixed(1)}% of total
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UsersTab;
