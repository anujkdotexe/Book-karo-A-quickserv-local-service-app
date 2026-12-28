import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { bookingAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pager from '../../components/Pager/Pager';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import './Bookings.css';
import { ArrowRightIcon, CalendarIcon, CheckIcon, CircleCheckBigIcon, CircleXIcon, ClockIcon, SearchIcon } from 'lucide-react';

const Bookings = () => {
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState(location.state?.filter || 'ALL'); // URL filter support
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusCounts, setStatusCounts] = useState({
    ALL: 0,
    PENDING: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0
  });

  const loadStatusCounts = async () => {
    try {
      const response = await bookingAPI.getStatusCounts();
      setStatusCounts(prev => ({ ...prev, ...response.data.data }));
    } catch (err) {
      // Counts are decoration; the list reports its own errors
    }
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await bookingAPI.getUserBookings(
        statusFilter === 'ALL' ? null : statusFilter,
        page,
        10
      );
      setTotalPages(response.data.data?.totalPages || 0);
      const bookingsData = response.data.data?.content || [];
      // Deduplicate bookings by ID
      const uniqueBookings = Array.from(
        new Map(bookingsData.map(b => [b.id, b])).values()
      );
      setBookings(uniqueBookings);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your bookings. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    loadStatusCounts();
  }, []);

  const changeFilter = (status) => {
    setStatusFilter(status);
    setPage(0);
  };

  const getStatusLabel = (status) => {
    const labels = {
      PENDING: 'Pending',
      CONFIRMED: 'Confirmed',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled'
    };
    return labels[status] || status;
  };

  return (
    <div className="bookings-page">
      <div className="container">
        <div className="bookings-header fade-in">
          <h1>My Bookings</h1>
          <p>Manage and track all your service bookings</p>
        </div>

        <div className="bookings-filter fade-in">
          <button
            className={`filter-btn ${statusFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => changeFilter('ALL')}
          >
            All ({statusCounts.ALL})
          </button>
          <button
            className={`filter-btn ${statusFilter === 'PENDING' ? 'active' : ''}`}
            onClick={() => changeFilter('PENDING')}
          >
            Pending ({statusCounts.PENDING})
          </button>
          <button
            className={`filter-btn ${statusFilter === 'CONFIRMED' ? 'active' : ''}`}
            onClick={() => changeFilter('CONFIRMED')}
          >
            Confirmed ({statusCounts.CONFIRMED})
          </button>
          <button
            className={`filter-btn ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
            onClick={() => changeFilter('COMPLETED')}
          >
            Completed ({statusCounts.COMPLETED})
          </button>
          <button
            className={`filter-btn ${statusFilter === 'CANCELLED' ? 'active' : ''}`}
            onClick={() => changeFilter('CANCELLED')}
          >
            Cancelled ({statusCounts.CANCELLED})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading bookings..." size="thick" fullScreen />
        ) : error && bookings.length === 0 ? (
          <ErrorModal
            title="Failed to Load Bookings"
            message={error}
            onRefresh={fetchBookings}
            onClose={() => setError('')}
          />
        ) : bookings.length > 0 ? (
          <div className="bookings-grid">
            {bookings.map((booking) => (
              <Link
                key={booking.id}
                to={`/bookings/${booking.id}`}
                className="booking-card"
              >
                <div className="booking-header">
                  <h3>{booking.serviceName}</h3>
                  <span className={`booking-status status-${booking.status.toLowerCase()}`}>
                    {booking.status === 'PENDING' && (
                      <ClockIcon size={16} />
                    )}
                    {booking.status === 'CONFIRMED' && (
                      <CheckIcon size={16} />
                    )}
                    {booking.status === 'COMPLETED' && (
                      <CircleCheckBigIcon size={16} />
                    )}
                    {booking.status === 'CANCELLED' && (
                      <CircleXIcon size={16} />
                    )}
                    {getStatusLabel(booking.status)}
                  </span>
                </div>

                <div className="booking-details">
                  <div className="booking-detail-row">
                    <span className="detail-label">Booking ID:</span>
                    <span className="detail-value">#{booking.id}</span>
                  </div>
                  <div className="booking-detail-row">
                    <span className="detail-label">Date:</span>
                    <span className="detail-value">
                      {new Date(booking.bookingDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="booking-detail-row">
                    <span className="detail-label">Time:</span>
                    <span className="detail-value">{booking.bookingTime?.slice(0, 5)}</span>
                  </div>
                  {['PARTIAL', 'REFUNDED'].includes(booking.paymentStatus) && (
                    <div className="booking-detail-row">
                      <span className="detail-label">Payment:</span>
                      <span className="detail-value">
                        {booking.paymentStatus === 'PARTIAL' ? 'Partially refunded' : 'Refunded'}
                      </span>
                    </div>
                  )}
                  <div className="booking-detail-row">
                    <span className="detail-label">Service Provider:</span>
                    <span className="detail-value">{booking.vendorName}</span>
                  </div>
                </div>

                {booking.notes && (
                  <div className="booking-notes">
                    <strong>Notes:</strong> {booking.notes}
                  </div>
                )}

                <div className="booking-footer">
                  <span className="booking-date-created">
                    Booked on {new Date(booking.createdAt).toLocaleDateString()}
                  </span>
                  <span className="view-details">View Details <ArrowRightIcon size={16} /></span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state-card">
            <CalendarIcon size={48} />
            <h2>
              {statusFilter === 'ALL'
                ? 'No Bookings Yet'
                : `No ${statusFilter.charAt(0) + statusFilter.slice(1).toLowerCase()} Bookings`}
            </h2>
            <p>
              {statusFilter === 'ALL'
                ? 'Start exploring our services and book your first appointment!'
                : `You don't have any ${statusFilter.toLowerCase()} bookings at the moment.`}
            </p>
            {statusFilter === 'ALL' && (
              <div className="empty-state-benefits">
                <h3>Why book with Book-Karo?</h3>
                <ul>
                  <li>Browse services across multiple categories</li>
                  <li>Compare service providers by customer ratings</li>
                  <li>Easy and secure booking process</li>
                  <li>Track your bookings in real-time</li>
                </ul>
              </div>
            )}
            <Link to="/services" className="btn btn-primary btn-large btn-cta-prominent">
              <SearchIcon size={20} style={{marginRight: '8px'}} />
              Browse Services
            </Link>
          </div>
        )}

        <Pager page={page} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
};

export default Bookings;
