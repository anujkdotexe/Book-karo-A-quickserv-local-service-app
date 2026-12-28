import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { vendorAPI } from '../../services/vendorAPI';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './VendorDashboard.css';
import { activateOnKey } from '../../utils/keyboard';
import { ArrowRightIcon, BriefcaseIcon, CalendarIcon, CheckIcon, CircleAlertIcon, CircleCheckBigIcon, ClockIcon, DollarSignIcon, MessageSquareIcon, StarIcon, TrendingUpIcon } from 'lucide-react';

const VendorDashboard = () => {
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
      const data = await vendorAPI.getDashboard();
      setStats(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." size="thick" fullScreen />;
  }

  if (error) {
    return (
      <ErrorModal
        title="Failed to Load Dashboard"
        message={error}
        onRefresh={loadDashboard}
        onClose={() => setError(null)}
      />
    );
  }

  return (
    <div className="vendor-dashboard">
      <div className="dashboard-header">
        <h1>Vendor Dashboard</h1>
        <p>Manage your services and bookings</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/bookings')}>
          <div className="stat-icon bookings">
            <CalendarIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Bookings</h2>
            <div>
              <span className="stat-value">{stats?.totalBookings || 0}</span>
              <span className="stat-label">All Time</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/bookings', { state: { filter: 'PENDING' } })}>
          <div className="stat-icon pending">
            <ClockIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Pending</h2>
            <div>
              <span className="stat-value">{stats?.pendingBookings || 0}</span>
              <span className="stat-label">Awaiting Response</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/bookings', { state: { filter: 'CONFIRMED' } })}>
          <div className="stat-icon confirmed">
            <CheckIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Confirmed</h2>
            <div>
              <span className="stat-value">{stats?.confirmedBookings || 0}</span>
              <span className="stat-label">Active Orders</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/bookings', { state: { filter: 'COMPLETED' } })}>
          <div className="stat-icon completed">
            <CircleCheckBigIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Completed</h2>
            <div>
              <span className="stat-value">{stats?.completedBookings || 0}</span>
              <span className="stat-label">Finished Jobs</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/services')}>
          <div className="stat-icon services">
            <BriefcaseIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Services</h2>
            <div>
              <span className="stat-value">{stats?.totalServices || 0}</span>
              <span className="stat-label">Service Offerings</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/services')}>
          <div className="stat-icon active">
            <ClockIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Active Services</h2>
            <div>
              <span className="stat-value">{stats?.activeServices || 0}</span>
              <span className="stat-label">Currently Available</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon revenue">
            <DollarSignIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Revenue</h2>
            <div>
              <span className="stat-value">Rs.{stats?.totalRevenue?.toLocaleString() || 0}</span>
              <span className="stat-label">Lifetime Earnings</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon monthly">
            <TrendingUpIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Monthly Revenue</h2>
            <div>
              <span className="stat-value">Rs.{stats?.monthlyRevenue?.toLocaleString() || 0}</span>
              <span className="stat-label">This Month</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon rating">
            <StarIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Average Rating</h2>
            <div>
              <span className="stat-value">{stats?.averageRating?.toFixed(1) || 'N/A'}</span>
              <span className="stat-label">Customer Feedback</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/availability')}>
          <div className="stat-icon availability">
            <CalendarIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Availability</h2>
            <div>
              <span className="stat-value">{stats?.availabilitySlots || 0}</span>
              <span className="stat-label">Weekly Time Slots</span>
            </div>
          </div>
        </div>

        <div className="stat-card clickable" role="button" tabIndex={0} onKeyDown={activateOnKey} onClick={() => navigate('/vendor/reviews')}>
          <div className="stat-icon reviews">
            <MessageSquareIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Total Reviews</h2>
            <div>
              <span className="stat-value">{stats?.totalReviews || 0}</span>
              <span className="stat-label">Customer Reviews</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon active">
            <CircleAlertIcon size={24} />
          </div>
          <div className="stat-content">
            <h2>Response Time</h2>
            <div>
              <span className="stat-value">{stats?.avgResponseTime || 'N/A'}</span>
              <span className="stat-label">Estimated from booking updates</span>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-sections">
        <div className="section">
          <div className="section-header">
            <h2>Recent Bookings</h2>
            <button 
              onClick={() => navigate('/vendor/bookings')} 
              className="view-all-btn"
            >
              View All <ArrowRightIcon size={16} />
            </button>
          </div>
          {stats?.recentBookings && stats.recentBookings.length > 0 ? (
            <div className="bookings-list">
              {stats.recentBookings.map(booking => (
                <div 
                  key={booking.id} 
                  className="booking-item clickable-row"
                  onClick={() => navigate('/vendor/bookings')}
                >
                  <div className="booking-info">
                    <h4>{booking.customerName}</h4>
                    <p>{booking.serviceName}</p>
                    <p className="booking-date">{new Date(booking.bookingDate).toLocaleDateString()}</p>
                  </div>
                  <div className={`booking-status status-${booking.status.toLowerCase()}`}>
                    {booking.status}
                  </div>
                  <div className="booking-amount">
                    Rs.{(booking.vendorAmount ?? booking.price)?.toLocaleString() || 0}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No recent bookings</p>
          )}
        </div>

        <div className="section">
          <div className="section-header">
            <h2>Top Performing Services</h2>
            <button 
              onClick={() => navigate('/vendor/services')} 
              className="view-all-btn"
            >
              View All <ArrowRightIcon size={16} />
            </button>
          </div>
          {stats?.topServices && stats.topServices.length > 0 ? (
            <div className="services-list">
              {stats.topServices.map(service => (
                <div 
                  key={service.serviceId} 
                  className="service-item clickable-row"
                  onClick={() => navigate('/vendor/services')}
                >
                  <div className="service-info">
                    <h4>{service.serviceName}</h4>
                    <div className="service-metrics">
                      <span>Bookings: {service.bookingCount || 0}</span>
                      <span>Revenue: Rs.{service.revenue?.toLocaleString() || 0}</span>
                      <span>Rating: {service.averageRating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No service data available</p>
          )}
        </div>
      </div>

      {stats?.weeklyRevenue && stats.weeklyRevenue.length > 0 && (
        <div className="section">
          <h2>Weekly Revenue</h2>
          <div className="revenue-chart" style={{ height: '350px', padding: '20px 0' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyRevenue.map(d => ({
                ...d,
                day: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' })
              }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{fill: '#6b7280'}} tickLine={false} axisLine={false} />
                <YAxis tick={{fill: '#6b7280'}} tickLine={false} axisLine={false} tickFormatter={(value) => `Rs.${value}`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  cursor={{ fill: '#f3f4f6' }}
                  formatter={(value) => [`Rs.${value}`, 'Revenue']}
                />
                <Bar dataKey="amount" name="Revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;
