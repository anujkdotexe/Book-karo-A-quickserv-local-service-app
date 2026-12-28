import React from 'react';
import { CircleCheckBigIcon, CircleXIcon, HouseIcon, StarIcon } from 'lucide-react';

// ============= VENDORS TAB =============
const VendorsTab = ({ vendorAnalytics, formatNumber, formatCurrency }) => {
  return (
    <div className="tab-content">
      <h2 className="tab-title">Vendor Analytics</h2>
      
      {/* Vendor Metrics */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <HouseIcon size={20} />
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
            <CircleCheckBigIcon size={20} />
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
            <StarIcon size={20} />
          </div>
          <div className="stat-content">
            <h2>Avg Rating</h2>
            <div>
              <span className="stat-value">{(vendorAnalytics.averageVendorRating || 0).toFixed(1)} <StarIcon size={16} fill="currentColor" className="rating-star" /></span>
              <span className="stat-label">Platform average</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-icon">
            <CircleXIcon size={20} />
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
