import React from 'react';

// ============= VENDORS TAB =============
const VendorsTab = ({ vendorAnalytics, formatNumber, formatCurrency }) => {
  return (
    <div className="tab-content">
      <h2 className="tab-title">Vendor Analytics</h2>
      
      {/* Vendor Metrics */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Total Vendors</h2>
            <div>
              <span className="stat-value">{formatNumber(vendorAnalytics.totalVendors)}</span>
              <span className="stat-label">Registered vendors</span>
            </div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Active Vendors</h2>
            <div>
              <span className="stat-value">{formatNumber(vendorAnalytics.activeVendors)}</span>
              <span className="stat-label">Currently active</span>
            </div>
          </div>
        </div>

        <div className="stat-card purple">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Avg Rating</h2>
            <div>
              <span className="stat-value">{(vendorAnalytics.averageVendorRating || 0).toFixed(1)} ★</span>
              <span className="stat-label">Platform average</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Inactive Vendors</h2>
            <div>
              <span className="stat-value">{formatNumber(vendorAnalytics.inactiveVendors)}</span>
              <span className="stat-label">Not currently active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Growth Timeline */}
      <div className="analytics-card">
        <h3>Vendor Growth Timeline</h3>
        <div className="timeline-stats">
          <div className="timeline-stat">
            <div className="timeline-label">Today</div>
            <div className="timeline-value">{vendorAnalytics.newVendorsToday || 0}</div>
            <div className="timeline-sublabel">new vendors</div>
          </div>
          <div className="timeline-stat">
            <div className="timeline-label">This Week</div>
            <div className="timeline-value">{vendorAnalytics.newVendorsThisWeek || 0}</div>
            <div className="timeline-sublabel">new vendors</div>
          </div>
          <div className="timeline-stat">
            <div className="timeline-label">This Month</div>
            <div className="timeline-value">{vendorAnalytics.newVendorsThisMonth || 0}</div>
            <div className="timeline-sublabel">new vendors</div>
          </div>
        </div>
      </div>

      {/* Vendor Approval Status */}
      <div className="analytics-card">
        <h3>Vendor Approval Status</h3>
        <div className="approval-stats-grid">
          <div className="approval-stat-card approved">
            <div className="approval-stat-icon"></div>
            <div className="approval-stat-value">{vendorAnalytics.approvalStatus?.approved || 0}</div>
            <div className="approval-stat-label">Approved</div>
          </div>

          <div className="approval-stat-card pending">
            <div className="approval-stat-icon"></div>
            <div className="approval-stat-value">{vendorAnalytics.approvalStatus?.pending || 0}</div>
            <div className="approval-stat-label">Pending</div>
          </div>

          <div className="approval-stat-card rejected">
            <div className="approval-stat-icon"></div>
            <div className="approval-stat-value">{vendorAnalytics.approvalStatus?.rejected || 0}</div>
            <div className="approval-stat-label">Rejected</div>
          </div>

          <div className="approval-stat-card suspended">
            <div className="approval-stat-icon"></div>
            <div className="approval-stat-value">{vendorAnalytics.approvalStatus?.suspended || 0}</div>
            <div className="approval-stat-label">Suspended</div>
          </div>
        </div>
      </div>

      {/* Top Vendors Lists */}
      <div className="analytics-grid-2col">
        <div className="analytics-column">
          <div className="analytics-card">
            <h3>Top Vendors by Revenue</h3>
            <div className="top-items-list">
              {(vendorAnalytics.topVendorsByRevenue || []).slice(0, 10).map((vendor, index) => (
                <div key={vendor.id} className="top-item">
                  <div className="item-rank" style={{ 
                    background: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#e5e7eb',
                    color: index < 3 ? '#000' : '#666'
                  }}>
                    #{index + 1}
                  </div>
                  <div className="item-details">
                    <div className="item-name">{vendor.businessName}</div>
                    <div className="item-meta">
                      <span className="badge-code">{vendor.vendorCode}</span>
                    </div>
                  </div>
                  <div className="item-stats">
                    <div className="stat-pill revenue">{formatCurrency(vendor.totalRevenue)}</div>
                    <div className="stat-pill bookings">{formatNumber(vendor.totalBookings)} bookings</div>
                    <div className="stat-pill rating">{(vendor.averageRating || 0).toFixed(1)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="analytics-column">
          <div className="analytics-card">
            <h3>Top Vendors by Bookings</h3>
            <div className="top-items-list">
              {(vendorAnalytics.topVendorsByBookings || []).slice(0, 10).map((vendor, index) => (
                <div key={vendor.id} className="top-item">
                  <div className="item-rank" style={{ 
                    background: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#e5e7eb',
                    color: index < 3 ? '#000' : '#666'
                  }}>
                    #{index + 1}
                  </div>
                  <div className="item-details">
                    <div className="item-name">{vendor.businessName}</div>
                    <div className="item-meta">
                      <span className="badge-code">{vendor.vendorCode}</span>
                    </div>
                  </div>
                  <div className="item-stats">
                    <div className="stat-pill bookings">{formatNumber(vendor.totalBookings)} bookings</div>
                    <div className="stat-pill revenue">{formatCurrency(vendor.totalRevenue)}</div>
                    <div className="stat-pill rating">{(vendor.averageRating || 0).toFixed(1)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorsTab;
