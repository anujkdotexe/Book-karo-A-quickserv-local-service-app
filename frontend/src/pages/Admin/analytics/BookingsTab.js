import React from 'react';

// ============= BOOKINGS TAB =============
const BookingsTab = ({ bookingAnalytics, statusBreakdown, totalBookings, formatNumber }) => {
  const bookingTrends = bookingAnalytics.bookingTrends || [];
  
  return (
    <div className="tab-content">
      <h2 className="tab-title">Booking Analytics</h2>
      
      {/* Booking Metrics */}
      <div className="stats-grid">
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
            <h2>Total Bookings</h2>
            <div>
              <span className="stat-value">{formatNumber(totalBookings)}</span>
              <span className="stat-label">All-time bookings</span>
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
            <h2>Completed</h2>
            <div>
              <span className="stat-value">{formatNumber(statusBreakdown.completed)}</span>
              <span className="stat-label">{((statusBreakdown.completed || 0) / totalBookings * 100).toFixed(1)}% of total</span>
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
            <h2>Cancelled</h2>
            <div>
              <span className="stat-value">{formatNumber(statusBreakdown.cancelled)}</span>
              <span className="stat-label">{(bookingAnalytics.cancellationRate || 0).toFixed(1)}% cancellation rate</span>
            </div>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Abandoned</h2>
            <div>
              <span className="stat-value">{formatNumber(bookingAnalytics.abandonedBookings)}</span>
              <span className="stat-label">Incomplete bookings</span>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Status Breakdown */}
      <div className="analytics-card">
        <h3>Booking Status Breakdown</h3>
        <div className="status-breakdown-detailed">
          {[
            { status: 'Completed', key: 'completed', color: '#10b981', icon: '', desc: 'Successfully finished' },
            { status: 'Confirmed', key: 'confirmed', color: '#3b82f6', icon: '', desc: 'Accepted and scheduled' },
            { status: 'Pending', key: 'pending', color: '#f59e0b', icon: '', desc: 'Awaiting confirmation' },
            { status: 'Cancelled', key: 'cancelled', color: '#ef4444', icon: '', desc: 'Booking cancelled' },
            { status: 'In Progress', key: 'inProgress', color: '#8b5cf6', icon: '', desc: 'Service under way' },
            { status: 'No Show', key: 'noShow', color: '#6b7280', icon: '', desc: 'Customer did not show up' }
          ].map(item => {
            const count = statusBreakdown[item.key] || 0;
            const percentage = ((count / totalBookings) * 100).toFixed(1);
            
            return (
              <div key={item.status} className="status-breakdown-row">
                <div className="status-info">
                  <div className="status-name">
                    <span className="status-icon" style={{ color: item.color }}>{item.icon}</span>
                    {item.status}
                  </div>
                  <div className="status-desc">{item.desc}</div>
                </div>
                <div className="status-stats">
                  <div className="status-count">{count}</div>
                  <div className="status-bar-wrapper">
                    <div 
                      className="status-bar-progress" 
                      style={{ width: `${percentage}%`, background: item.color }}
                    ></div>
                  </div>
                  <div className="status-percent">{percentage}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Booking Trends Chart */}
      <div className="analytics-card">
        <h3>Booking Trends (Last 30 Days)</h3>
        <div className="trends-chart">
          {bookingTrends.length > 0 ? (
            <div className="chart-bars">
              {bookingTrends.map((trend, index) => {
                const maxCount = Math.max(...bookingTrends.map(t => t.count || 0), 1);
                const height = ((trend.count || 0) / maxCount) * 100;
                
                return (
                  <div key={index} className="chart-bar-item">
                    <div 
                      className="chart-bar-fill" 
                      style={{ height: `${height}%` }}
                      title={`${trend.date}: ${trend.count} bookings`}
                    >
                      <span className="bar-value">{trend.count}</span>
                    </div>
                    <div className="chart-bar-label">{trend.date}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="no-data">No trend data available</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingsTab;
