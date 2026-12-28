import React from 'react';
import { ActivityIcon, CircleCheckBigIcon, StarIcon, WrenchIcon } from 'lucide-react';

// ============= SERVICES TAB =============
const ServicesTab = ({ serviceAnalytics, revenueAnalytics, customerExperience, formatNumber, formatCurrency }) => {
  const categoryRevenues = revenueAnalytics.revenueByCategory || [];
  const totalCategoryRevenue = categoryRevenues.reduce((sum, cat) => sum + (cat.revenue || 0), 0) || 1;

  return (
    <div className="tab-content">
      <h2 className="tab-title">Service Analytics</h2>
      
      {/* Service Metrics */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <WrenchIcon size={20} />
          </div>
          <div className="stat-content">
            <h2>Total Services</h2>
            <div>
              <span className="stat-value">{formatNumber(serviceAnalytics.totalServices)}</span>
              <span className="stat-label">Listed services</span>
            </div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <ActivityIcon size={20} />
          </div>
          <div className="stat-content">
            <h2>Active Services</h2>
            <div>
              <span className="stat-value">{formatNumber(serviceAnalytics.activeServices)}</span>
              <span className="stat-label">Currently available</span>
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
              <span className="stat-value">{(serviceAnalytics.averageServiceRating || 0).toFixed(1)} <StarIcon size={16} fill="currentColor" className="rating-star" /></span>
              <span className="stat-label">Service average</span>
            </div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <CircleCheckBigIcon size={20} />
          </div>
          <div className="stat-content">
            <h2>Completion Rate</h2>
            <div>
              <span className="stat-value">{(serviceAnalytics.completionRate || 0).toFixed(1)}%</span>
              <span className="stat-label">Booking completion</span>
            </div>
          </div>
        </div>
      </div>

      {/* Service Status Grid */}
      <div className="analytics-card">
        <h3>Service Status Overview</h3>
        <div className="service-status-grid">
          <div className="status-stat active">
            <div className="status-stat-icon"></div>
            <div className="status-stat-value">{serviceAnalytics.activeServices || 0}</div>
            <div className="status-stat-label">Active Services</div>
          </div>

          <div className="status-stat inactive">
            <div className="status-stat-icon"></div>
            <div className="status-stat-value">{serviceAnalytics.inactiveServices || 0}</div>
            <div className="status-stat-label">Inactive Services</div>
          </div>

          <div className="status-stat pending">
            <div className="status-stat-icon"></div>
            <div className="status-stat-value">{serviceAnalytics.pendingApprovals || 0}</div>
            <div className="status-stat-label">Pending Approval</div>
          </div>

          <div className="status-stat rejected">
            <div className="status-stat-icon"></div>
            <div className="status-stat-value">{serviceAnalytics.rejectedServices || 0}</div>
            <div className="status-stat-label">Rejected</div>
          </div>
        </div>
      </div>

      {/* Service Performance This Month */}
      <div className="analytics-card">
        <h3>This Month's Performance</h3>
        <div className="performance-stats">
          <div className="performance-stat">
            <div className="performance-icon"></div>
            <div className="performance-value">{serviceAnalytics.bookingsThisMonth || 0}</div>
            <div className="performance-label">Bookings this month</div>
          </div>
          <div className="performance-stat">
            <div className="performance-icon"></div>
            <div className="performance-value">{formatCurrency(serviceAnalytics.revenueThisMonth)}</div>
            <div className="performance-label">Revenue this month</div>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="analytics-card">
        <h3>Service Distribution by Category</h3>
        <div className="category-chart">
          {categoryRevenues.map(cat => {
            const percentage = ((cat.revenue / totalCategoryRevenue) * 100).toFixed(1);
            return (
              <div key={cat.category} className="category-row">
                <div className="category-info">
                  <div className="category-name">{cat.category}</div>
                  <div className="category-bookings">{cat.bookings} bookings</div>
                </div>
                <div className="category-bar-wrapper">
                  <div 
                    className="category-bar-fill" 
                    style={{ width: `${percentage}%` }}
                  >
                    <span className="category-value">{formatCurrency(cat.revenue)}</span>
                  </div>
                </div>
                <div className="category-percent">{percentage}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Services Lists */}
      <div className="analytics-grid-2col">
        <div className="analytics-column">
          <div className="analytics-card">
            <h3>Top Services by Bookings</h3>
            <div className="top-items-list">
              {(serviceAnalytics.topServicesByBookings || []).slice(0, 10).map((service, index) => (
                <div key={service.id} className="top-item">
                  <div className="item-rank" style={{ 
                    background: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#e5e7eb',
                    color: index < 3 ? '#000' : '#666'
                  }}>
                    #{index + 1}
                  </div>
                  <div className="item-details">
                    <div className="item-name">{service.serviceName}</div>
                    <div className="item-meta">
                      <span className="badge-cat">{service.category}</span>
                      <span className="badge-vendor">{service.vendorName}</span>
                    </div>
                  </div>
                  <div className="item-stats">
                    <div className="stat-pill bookings">{formatNumber(service.totalBookings)} bookings</div>
                    <div className="stat-pill revenue">{formatCurrency(service.totalRevenue)}</div>
                    <div className="stat-pill rating">{(service.averageRating || 0).toFixed(1)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="analytics-column">
          <div className="analytics-card">
            <h3>Top Services by Revenue</h3>
            <div className="top-items-list">
              {(serviceAnalytics.topServicesByRevenue || []).slice(0, 10).map((service, index) => (
                <div key={service.id} className="top-item">
                  <div className="item-rank" style={{ 
                    background: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#e5e7eb',
                    color: index < 3 ? '#000' : '#666'
                  }}>
                    #{index + 1}
                  </div>
                  <div className="item-details">
                    <div className="item-name">{service.serviceName}</div>
                    <div className="item-meta">
                      <span className="badge-cat">{service.category}</span>
                      <span className="badge-vendor">{service.vendorName}</span>
                    </div>
                  </div>
                  <div className="item-stats">
                    <div className="stat-pill revenue">{formatCurrency(service.totalRevenue)}</div>
                    <div className="stat-pill bookings">{formatNumber(service.totalBookings)} bookings</div>
                    <div className="stat-pill rating">{(service.averageRating || 0).toFixed(1)}</div>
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

export default ServicesTab;
