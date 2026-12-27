import React from 'react';

// ============= USERS TAB =============
const UsersTab = ({ userAnalytics, formatNumber }) => {
  return (
    <div className="tab-content">
      <h2 className="tab-title">User Analytics</h2>
      
      {/* User Growth Metrics */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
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
