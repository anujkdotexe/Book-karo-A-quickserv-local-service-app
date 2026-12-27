import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

// ============= OVERVIEW TAB =============
const OverviewTab = ({ 
  userAnalytics, vendorAnalytics, serviceAnalytics, bookingAnalytics, 
  revenueAnalytics, customerExperience, formatNumber, formatCurrency 
}) => {
  return (
    <>
      {/* Stat Cards - Dashboard Theme Style */}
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
              <span className="stat-label">+{formatNumber(userAnalytics.newUsersThisMonth)} this month</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Active Vendors</h2>
            <div>
              <span className="stat-value">{formatNumber(vendorAnalytics.activeVendors)}</span>
              <span className="stat-label">{vendorAnalytics.approvalStatus?.approved || 0} approved</span>
            </div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
            </svg>
          </div>
          <div className="stat-content">
            <h2>Total Services</h2>
            <div>
              <span className="stat-value">{formatNumber(serviceAnalytics.totalServices)}</span>
              <span className="stat-label">{serviceAnalytics.activeServices || 0} active</span>
            </div>
          </div>
        </div>

        <div className="stat-card success">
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
              <span className="stat-value">{formatNumber(bookingAnalytics.totalBookings)}</span>
              <span className="stat-label">{((serviceAnalytics.completionRate || 0)).toFixed(1)}% completion</span>
            </div>
          </div>
        </div>

        <div className="stat-card warning">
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
              <span className="stat-label">{formatCurrency(revenueAnalytics.revenueThisMonth)} this month</span>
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
              <span className="stat-value">{(customerExperience.averageRating || 0).toFixed(1)} ★</span>
              <span className="stat-label">
                Based on {(customerExperience.ratingDistribution?.fiveStar || 0) + 
                           (customerExperience.ratingDistribution?.fourStar || 0) + 
                           (customerExperience.ratingDistribution?.threeStar || 0) + 
                           (customerExperience.ratingDistribution?.twoStar || 0) + 
                           (customerExperience.ratingDistribution?.oneStar || 0)} reviews
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="quick-stats-section">
        <h2>Quick Statistics</h2>
        <div className="quick-stats-grid">
          <div className="stat-card green">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">{bookingAnalytics.statusBreakdown?.completed || 0}</div>
              <div className="stat-label">Completed Bookings</div>
              <div className="stat-sublabel">
                {((bookingAnalytics.statusBreakdown?.completed || 0) / (bookingAnalytics.totalBookings || 1) * 100).toFixed(1)}% completion rate
              </div>
            </div>
          </div>

          <div className="stat-card orange">
            <div className="stat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">{formatCurrency(revenueAnalytics.platformCommission)}</div>
              <div className="stat-label">Service Fees</div>
              <div className="stat-sublabel">Kept by the platform</div>
            </div>
          </div>
        </div>
      </div>

      {/* User Growth Trend Chart */}
      <div className="analytics-card">
        <h3>User Growth Trend (Last 30 Days)</h3>
        <div className="trends-chart" style={{ height: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={(userAnalytics.userGrowthTimeline || []).slice(-30)}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{fontSize: 12, fill: '#6b7280'}} tickLine={false} axisLine={false} />
              <YAxis tick={{fontSize: 12, fill: '#6b7280'}} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                cursor={{ stroke: '#f3f4f6', strokeWidth: 2 }}
              />
              <Line type="monotone" dataKey="newUsers" name="New Users" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-summary">
          New Users This Month: <strong>{formatNumber(userAnalytics.newUsersThisMonth)}</strong>
          {' • '}
          Total Users: <strong>{formatNumber(userAnalytics.totalUsers)}</strong>
        </div>
      </div>

      {/* Booking Volume Trend Chart */}
      <div className="analytics-card">
        <h3>Booking Volume Trend (Last 30 Days)</h3>
        <div className="trends-chart" style={{ height: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={(bookingAnalytics.bookingTrends || []).slice(-30)}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{fontSize: 12, fill: '#6b7280'}} tickLine={false} axisLine={false} />
              <YAxis tick={{fontSize: 12, fill: '#6b7280'}} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                cursor={{ fill: '#f3f4f6' }}
              />
              <Bar dataKey="count" name="Bookings" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-summary">
          Total Bookings: <strong>{formatNumber(bookingAnalytics.totalBookings)}</strong>
          {' • '}
          Daily Average: <strong>{((bookingAnalytics.totalBookings || 0) / 30).toFixed(0)}</strong>
        </div>
      </div>

      {/* Revenue by Category Chart */}
      <div className="analytics-card">
        <h3>Revenue Distribution by Category</h3>
        <div className="category-chart">
          {(() => {
            const categories = revenueAnalytics.revenueByCategory || [];
            const totalRevenue = categories.reduce((sum, cat) => sum + (cat.revenue || 0), 0) || 1;
            return categories.map((cat, index) => {
              const percentage = ((cat.revenue / totalRevenue) * 100).toFixed(1);
              return (
                <div key={index} className="category-row">
                  <div className="category-info">
                    <div className="category-name">{cat.category}</div>
                    <div className="category-bookings">{formatNumber(cat.bookings)} bookings</div>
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
            });
          })()}
        </div>
        <div className="chart-summary">
          Total Revenue: <strong>{formatCurrency(revenueAnalytics.totalRevenue)}</strong>
          {' • '}
          Categories: <strong>{(revenueAnalytics.revenueByCategory || []).length}</strong>
        </div>
      </div>

      {/* Platform Health Metrics */}
      <div className="analytics-card">
        <h3>Platform Health Metrics</h3>
        <div className="health-metrics-grid">
          <div className="health-metric">
            <div className="metric-donut">
              <svg viewBox="0 0 100 100" width="120" height="120">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10"/>
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="#10b981" 
                  strokeWidth="10"
                  strokeDasharray={`${((serviceAnalytics.activeServices || 0) / (serviceAnalytics.totalServices || 1)) * 251.2} 251.2`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="50" textAnchor="middle" dy="7" fontSize="20" fontWeight="700" fill="#1e293b">
                  {((serviceAnalytics.activeServices || 0) / (serviceAnalytics.totalServices || 1) * 100).toFixed(0)}%
                </text>
              </svg>
            </div>
            <div className="metric-label">Active Services</div>
            <div className="metric-sublabel">{formatNumber(serviceAnalytics.activeServices)} of {formatNumber(serviceAnalytics.totalServices)}</div>
          </div>

          <div className="health-metric">
            <div className="metric-donut">
              <svg viewBox="0 0 100 100" width="120" height="120">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10"/>
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="#3b82f6" 
                  strokeWidth="10"
                  strokeDasharray={`${(serviceAnalytics.completionRate || 0) * 2.512} 251.2`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="50" textAnchor="middle" dy="7" fontSize="20" fontWeight="700" fill="#1e293b">
                  {(serviceAnalytics.completionRate || 0).toFixed(0)}%
                </text>
              </svg>
            </div>
            <div className="metric-label">Completion Rate</div>
            <div className="metric-sublabel">Booking success rate</div>
          </div>

          <div className="health-metric">
            <div className="metric-donut">
              <svg viewBox="0 0 100 100" width="120" height="120">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10"/>
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="#f59e0b" 
                  strokeWidth="10"
                  strokeDasharray={`${((vendorAnalytics.activeVendors || 0) / (vendorAnalytics.totalVendors || 1)) * 251.2} 251.2`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="50" textAnchor="middle" dy="7" fontSize="20" fontWeight="700" fill="#1e293b">
                  {((vendorAnalytics.activeVendors || 0) / (vendorAnalytics.totalVendors || 1) * 100).toFixed(0)}%
                </text>
              </svg>
            </div>
            <div className="metric-label">Active Vendors</div>
            <div className="metric-sublabel">{formatNumber(vendorAnalytics.activeVendors)} of {formatNumber(vendorAnalytics.totalVendors)}</div>
          </div>

          <div className="health-metric">
            <div className="metric-donut">
              <svg viewBox="0 0 100 100" width="120" height="120">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10"/>
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="#8b5cf6" 
                  strokeWidth="10"
                  strokeDasharray={`${((customerExperience.averageRating || 0) / 5) * 251.2} 251.2`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="50" textAnchor="middle" dy="7" fontSize="18" fontWeight="700" fill="#1e293b">
                  {(customerExperience.averageRating || 0).toFixed(1)}
                </text>
              </svg>
            </div>
            <div className="metric-label">Avg Rating</div>
            <div className="metric-sublabel">Out of 5.0 stars</div>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="analytics-grid-2col">
        {/* Left Column - Top Performers */}
        <div className="analytics-column">
          {/* Top Performing Services */}
          <div className="analytics-card">
            <h3>Top Performing Services (by Bookings)</h3>
            <div>
              <div className="top-items-list">
                {(serviceAnalytics.topServicesByBookings || []).slice(0, 5).map((service, index) => (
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
                      <div className="stat-pill rating">★ {(service.averageRating || 0).toFixed(1)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Vendors */}
          <div className="analytics-card">
            <h3>Top Vendors (by Revenue)</h3>
            <div>
              <div className="top-items-list">
                {(vendorAnalytics.topVendorsByRevenue || []).slice(0, 5).map((vendor, index) => (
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
                      <div className="stat-pill rating">★ {(vendor.averageRating || 0).toFixed(1)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Charts and Distributions */}
        <div className="analytics-column">
          {/* Customer Reviews Distribution */}
          <div className="analytics-card">
            <h3>Customer Reviews Distribution</h3>
            <div style={{ height: '280px', marginTop: '10px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  layout="vertical"
                  data={[
                    { stars: '5 Stars', count: customerExperience.ratingDistribution?.fiveStar || 0, fill: '#10b981' },
                    { stars: '4 Stars', count: customerExperience.ratingDistribution?.fourStar || 0, fill: '#3b82f6' },
                    { stars: '3 Stars', count: customerExperience.ratingDistribution?.threeStar || 0, fill: '#f59e0b' },
                    { stars: '2 Stars', count: customerExperience.ratingDistribution?.twoStar || 0, fill: '#f97316' },
                    { stars: '1 Star', count: customerExperience.ratingDistribution?.oneStar || 0, fill: '#ef4444' }
                  ]}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e5e7eb" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="stars" type="category" axisLine={false} tickLine={false} tick={{fill: '#4b5563', fontWeight: 500}} />
                  <Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#6b7280' }}>
                    {
                      [0,1,2,3,4].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'][index]} />
                      ))
                    }
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-summary" style={{ marginTop: '15px' }}>
              Average: <strong>{(customerExperience.averageRating || 0).toFixed(1)} / 5.0</strong> 
              {' • '}
              Total: <strong>{(customerExperience.ratingDistribution?.fiveStar || 0) + 
                            (customerExperience.ratingDistribution?.fourStar || 0) + 
                            (customerExperience.ratingDistribution?.threeStar || 0) + 
                            (customerExperience.ratingDistribution?.twoStar || 0) + 
                            (customerExperience.ratingDistribution?.oneStar || 0)} reviews</strong>
            </div>
          </div>

          {/* Booking Status Breakdown */}
          <div className="analytics-card">
            <h3>Booking Status Breakdown</h3>
            <div style={{ height: '280px', marginTop: '10px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Completed', value: bookingAnalytics.statusBreakdown?.completed || 0 },
                      { name: 'Confirmed', value: bookingAnalytics.statusBreakdown?.confirmed || 0 },
                      { name: 'Pending', value: bookingAnalytics.statusBreakdown?.pending || 0 },
                      { name: 'Cancelled', value: bookingAnalytics.statusBreakdown?.cancelled || 0 },
                      { name: 'In Progress', value: bookingAnalytics.statusBreakdown?.inProgress || 0 },
                      { name: 'No Show', value: bookingAnalytics.statusBreakdown?.noShow || 0 }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#3b82f6" />
                    <Cell fill="#f59e0b" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-summary" style={{ marginTop: '15px' }}>
              Total Bookings: <strong>{bookingAnalytics.totalBookings || 0}</strong>
              {' • '}
              Cancellation Rate: <strong>{(bookingAnalytics.cancellationRate || 0).toFixed(1)}%</strong>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OverviewTab;
