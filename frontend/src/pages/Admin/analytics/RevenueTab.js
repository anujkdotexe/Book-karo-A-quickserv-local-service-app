import React from 'react';

// ============= REVENUE TAB =============
const RevenueTab = ({ revenueAnalytics, categoryRevenues, totalCategoryRevenue, formatCurrency }) => {
  const monthlyRevenue = revenueAnalytics.monthlyRevenue || [];
  const maxRevenue = Math.max(...monthlyRevenue.map(m => m.value || 0), 1);

  return (
    <div className="tab-content">
      <h2 className="tab-title">Revenue Analytics</h2>
      
      {/* Revenue Metrics */}
      <div className="stats-grid">
        <div className="stat-card success">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Total Revenue</h2>
            <div>
              <span className="stat-value">{formatCurrency(revenueAnalytics.totalRevenue)}</span>
              <span className="stat-label">All-time revenue</span>
            </div>
          </div>
        </div>

        <div className="stat-card primary">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
          <div className="stat-content">
            <h2>This Month</h2>
            <div>
              <span className="stat-value">{formatCurrency(revenueAnalytics.revenueThisMonth)}</span>
              <span className="stat-label">Current month revenue</span>
            </div>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Estimated Commission</h2>
            <div>
              <span className="stat-value">{formatCurrency(revenueAnalytics.platformCommission)}</span>
              <span className="stat-label">{(revenueAnalytics.commissionPercentage || 0).toFixed(1)}% assumed rate</span>
            </div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Vendor Payout</h2>
            <div>
              <span className="stat-value">{formatCurrency(revenueAnalytics.vendorPayout)}</span>
              <span className="stat-label">Total vendor earnings</span>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Timeline */}
      <div className="analytics-card">
        <h3>Revenue Timeline</h3>
        <div className="revenue-timeline">
          <div className="timeline-item today">
            <div className="timeline-icon"></div>
            <div className="timeline-label">Today</div>
            <div className="timeline-value">{formatCurrency(revenueAnalytics.revenueToday)}</div>
          </div>
          <div className="timeline-item week">
            <div className="timeline-icon"></div>
            <div className="timeline-label">This Week</div>
            <div className="timeline-value">{formatCurrency(revenueAnalytics.revenueThisWeek)}</div>
          </div>
          <div className="timeline-item month">
            <div className="timeline-icon"></div>
            <div className="timeline-label">This Month</div>
            <div className="timeline-value">{formatCurrency(revenueAnalytics.revenueThisMonth)}</div>
          </div>
        </div>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="analytics-card">
        <h3>Monthly Revenue Trend (Last 12 Months)</h3>
        <div className="revenue-chart-container">
          {monthlyRevenue.length > 0 ? (
            <div className="revenue-bars">
              {monthlyRevenue.map((month, index) => {
                const height = ((month.value || 0) / maxRevenue) * 100;
                
                return (
                  <div key={index} className="revenue-bar-item">
                    <div 
                      className="revenue-bar-fill" 
                      style={{ height: `${height}%` }}
                      title={`${month.date}: ${formatCurrency(month.value)}`}
                    >
                      <span className="revenue-bar-value">{formatCurrency(month.value)}</span>
                    </div>
                    <div className="revenue-bar-label">{month.date}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="no-data">No monthly data available</div>
          )}
        </div>
      </div>

      {/* Revenue by Category */}
      <div className="analytics-card">
        <h3>Revenue Distribution by Category</h3>
        <div className="category-revenue-chart">
          {categoryRevenues.map((cat, index) => {
            const percentage = ((cat.revenue / totalCategoryRevenue) * 100).toFixed(1);
            const colors = ['#667eea', '#f093fb', '#4facfe', '#43e97b', '#fa709a', '#30cfd0', '#a8edea', '#fed6e3'];
            const color = colors[index % colors.length];
            
            return (
              <div key={cat.category} className="category-revenue-row">
                <div className="category-revenue-info">
                  <div className="category-revenue-name">
                    <span className="category-dot" style={{ background: color }}></span>
                    {cat.category}
                  </div>
                  <div className="category-revenue-bookings">{cat.bookings} bookings</div>
                </div>
                <div className="category-revenue-bar-wrapper">
                  <div 
                    className="category-revenue-bar" 
                    style={{ width: `${percentage}%`, background: color }}
                  >
                    <span className="category-revenue-amount">{formatCurrency(cat.revenue)}</span>
                  </div>
                </div>
                <div className="category-revenue-percent">{percentage}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Commission vs Payout */}
      <div className="analytics-card">
        <h3>Revenue Distribution</h3>
        <div className="revenue-distribution">
          <div className="distribution-item commission">
            <div className="distribution-bar" style={{ 
              width: `${(revenueAnalytics.commissionPercentage || 0)}%`,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            }}>
              <span className="distribution-label">Platform Commission</span>
              <span className="distribution-value">{formatCurrency(revenueAnalytics.platformCommission)}</span>
            </div>
          </div>
          <div className="distribution-item payout">
            <div className="distribution-bar" style={{ 
              width: `${100 - (revenueAnalytics.commissionPercentage || 0)}%`,
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
            }}>
              <span className="distribution-label">Vendor Payout</span>
              <span className="distribution-value">{formatCurrency(revenueAnalytics.vendorPayout)}</span>
            </div>
          </div>
        </div>
        <div className="distribution-summary">
          Platform takes {(revenueAnalytics.commissionPercentage || 0).toFixed(1)}% commission, 
          vendors receive {(100 - (revenueAnalytics.commissionPercentage || 0)).toFixed(1)}%
        </div>
      </div>
    </div>
  );
};

export default RevenueTab;
