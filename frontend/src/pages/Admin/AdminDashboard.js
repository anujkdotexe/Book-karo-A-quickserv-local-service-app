import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../../services/adminAPI';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './AdminDashboard.css';
import { activateOnKey } from '../../utils/keyboard';
import { ArrowRightIcon, BriefcaseIcon, CalendarIcon, CircleXIcon, ClockIcon, CreditCardIcon, DollarSignIcon, FilePlusIcon, RotateCcwIcon, TagIcon, TrendingUpIcon, UserCheckIcon, UsersIcon } from 'lucide-react';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await adminAPI.getDashboard();
      setStats(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <LoadingSpinner message="Loading dashboard..." size="thick" fullScreen />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard">
        <div className="error-card">
          <p>{error}</p>
          <button onClick={loadDashboard} className="btn btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <p>Platform Management & Analytics</p>
      </div>

      {/* Key Performance Indicators */}
      <div className="stats-grid">
        <div className="stat-card primary clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/users')}>
          <div className="stat-icon">
            <UsersIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Users Registered</h2>
            <div>
              <span className="stat-value">{stats?.totalUsers || 0}</span>
              <span className="stat-label">Platform Users</span>
            </div>
          </div>
        </div>

        <div className="stat-card success clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/vendors')}>
          <div className="stat-icon">
            <UserCheckIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Vendors Count</h2>
            <div>
              <span className="stat-value">{stats?.totalVendors || 0}</span>
              <span className="stat-label">Service Providers</span>
            </div>
          </div>
        </div>

        <div className="stat-card warning clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/services')}>
          <div className="stat-icon">
            <BriefcaseIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Services Available</h2>
            <div>
              <span className="stat-value">{stats?.totalServices || 0}</span>
              <span className="stat-label">All Listings</span>
            </div>
          </div>
        </div>

        <div className="stat-card info clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/bookings')}>
          <div className="stat-icon">
            <CalendarIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Bookings Received</h2>
            <div>
              <span className="stat-value">{stats?.totalBookings || 0}</span>
              <span className="stat-label">All Time</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/vendors', { state: { filter: 'PENDING' } })}>
          <div className="stat-icon">
            <ClockIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Pending Vendor Approvals</h2>
            <div>
              <span className="stat-value">{stats?.pendingVendorApprovals || 0}</span>
              <span className="stat-label">Requires Action</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/services', { state: { filter: 'PENDING' } })}>
          <div className="stat-icon">
            <FilePlusIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Pending Service Approvals</h2>
            <div>
              <span className="stat-value">{stats?.pendingServiceApprovals || 0}</span>
              <span className="stat-label">Awaiting Review</span>
            </div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <DollarSignIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Platform Revenue Earned</h2>
            <div>
              <span className="stat-value">Rs.{stats?.platformRevenue?.toLocaleString() || 0}</span>
              <span className="stat-label">Total Earnings</span>
            </div>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <TrendingUpIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Monthly Revenue Status</h2>
            <div>
              <span className="stat-value">Rs.{stats?.monthlyRevenue?.toLocaleString() || 0}</span>
              <span className="stat-label">This Month</span>
            </div>
          </div>
        </div>

        <div className="stat-card purple clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/coupons')}>
          <div className="stat-icon">
            <TagIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Active Coupons Offers</h2>
            <div>
              <span className="stat-value">{stats?.totalCoupons || 0}</span>
              <span className="stat-label">Active Offers</span>
            </div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <CreditCardIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Successful Payments</h2>
            <div>
              <span className="stat-value">{stats?.successfulPayments || 0}</span>
              <span className="stat-label">Completed Transactions</span>
            </div>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-icon">
            <CircleXIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Failed Payments</h2>
            <div>
              <span className="stat-value">{stats?.failedPayments || 0}</span>
              <span className="stat-label">Requires Attention</span>
            </div>
          </div>
        </div>

        <div className="stat-card warning clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/admin/refunds')}>
          <div className="stat-icon">
            <RotateCcwIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Pending Refunds</h2>
            <div>
              <span className="stat-value">{stats?.pendingRefunds || 0}</span>
              <span className="stat-label">Awaiting Processing</span>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-sections">
        {stats?.userStats && (
          <div className="section">
            <h2>User Statistics</h2>
            <div className="stats-list">
              <div className="stat-item">
                <span>Active Users</span>
                <strong>{stats.userStats.activeUsers}</strong>
              </div>
              <div className="stat-item">
                <span>New Users (This Month)</span>
                <strong>{stats.userStats.newUsersThisMonth}</strong>
              </div>
              <div className="stat-item">
                <span>Top Users (Most Bookings)</span>
                <div className="user-list">
                  {stats.userStats.topUsers?.map(user => (
                    <div key={user.id} className="user-item">
                      {user.name} - {user.bookingCount} bookings
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {stats?.topVendors && stats.topVendors.length > 0 && (
          <div className="section">
            <div className="section-header">
              <h2>Top Vendors (Revenue)</h2>
              <button 
                onClick={() => navigate('/admin/analytics')} 
                className="view-all-btn"
              >
                View Analytics <ArrowRightIcon size={16} />
              </button>
            </div>
            <div className="vendor-list">
              {stats.topVendors.map(vendor => (
                <div 
                  key={vendor.vendorId} 
                  className="vendor-item clickable-row"
                  onClick={() => navigate('/admin/analytics')}
                >
                  <div className="vendor-info">
                    <h4>{vendor.businessName}</h4>
                    <div className="vendor-metrics">
                      <span>Bookings: {vendor.totalBookings || 0}</span>
                      <span>Revenue: Rs.{vendor.totalRevenue?.toLocaleString() || 0}</span>
                      <span>Rating: {vendor.averageRating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stats?.topServices && stats.topServices.length > 0 && (
          <div className="section">
            <div className="section-header">
              <h2>Top Services (Revenue)</h2>
              <button 
                onClick={() => navigate('/admin/analytics')} 
                className="view-all-btn"
              >
                View Analytics <ArrowRightIcon size={16} />
              </button>
            </div>
            <div className="services-list">
              {stats.topServices.map(service => (
                <div 
                  key={service.serviceId} 
                  className="service-item clickable-row"
                  onClick={() => navigate('/admin/analytics')}
                >
                  <div className="service-info">
                    <h4>{service.serviceName}</h4>
                    <p className="vendor-name">{service.vendorName}</p>
                    <div className="service-metrics">
                      <span>Bookings: {service.bookingCount || 0}</span>
                      <span>Revenue: Rs.{service.revenue?.toLocaleString() || 0}</span>
                      <span>Rating: {service.averageRating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stats?.revenueData && stats.revenueData.length > 0 && (
          <div className="section full-width">
            <h2>Revenue Trend (Last 7 Days)</h2>
            <div className="revenue-chart" style={{ height: '350px', padding: '20px 0' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.revenueData.map(d => ({
                  ...d,
                  day: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
                  revenueNum: Number(d.revenue) || 0
                }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="day" tick={{fill: '#6b7280'}} tickLine={false} axisLine={false} />
                  <YAxis tick={{fill: '#6b7280'}} tickLine={false} axisLine={false} tickFormatter={(value) => `Rs.${value}`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    cursor={{ fill: '#f3f4f6' }}
                    formatter={(value) => [`Rs.${value}`, 'Revenue']}
                  />
                  <Bar dataKey="revenueNum" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
