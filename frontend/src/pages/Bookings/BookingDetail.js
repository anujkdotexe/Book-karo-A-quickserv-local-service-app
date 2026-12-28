import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingAPI, reviewAPI, refundAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb';
import { formatRupees } from '../../services/cartQuote';
import './BookingDetail.css';
import { StarIcon } from 'lucide-react';

const BookingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const modal = useModal();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: ''
  });
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [refund, setRefund] = useState(null);
  const [checkingRefund, setCheckingRefund] = useState(false);

  const fetchBookingDetails = useCallback(async () => {
    try {
      const response = await bookingAPI.getBookingById(id);
      setBooking(response.data.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load booking details');
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBookingDetails();
  }, [fetchBookingDetails]);

  // Load an existing refund request, if any
  useEffect(() => {
    const checkRefundStatus = async () => {
      if (!booking) return;

      setCheckingRefund(true);
      try {
        const response = await refundAPI.getRefundByBooking(booking.id);
        setRefund(response.data.data);
      } catch (err) {
        setRefund(null);
      } finally {
        setCheckingRefund(false);
      }
    };

    checkRefundStatus();
  }, [booking]);

  const handleReviewChange = (e) => {
    setReviewData({
      ...reviewData,
      [e.target.name]: e.target.value
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    try {
      await reviewAPI.createReview({
        bookingId: parseInt(id),
        rating: parseInt(reviewData.rating),
        comment: reviewData.comment
      });
      
      setReviewSuccess('Review submitted successfully');
      setBooking((current) => ({ ...current, reviewed: true }));
      setShowReviewForm(false);
      setReviewData({ rating: 5, comment: '' });
      
      fetchBookingDetails();
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to submit review');
    }
  };

  const handleCancelBooking = async () => {
    modal.confirm('Are you sure you want to cancel this booking?', {
      onConfirm: async () => {
        try {
          const response = await bookingAPI.cancelBooking(id);
          const refundable = response.data.data?.refundableAmount;
          modal.success(refundable > 0
            ? `Booking cancelled. You can now request a refund of ${formatRupees(refundable)}.`
            : 'Booking cancelled successfully');
          fetchBookingDetails();
        } catch (err) {
          const errorMsg = err.response?.data?.message || 'Failed to cancel booking';
          setError(errorMsg);
          modal.error(errorMsg);
        }
      },
      title: 'Cancel Booking',
      confirmText: 'Yes, Cancel',
      cancelText: 'No, Keep It'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: '#f59e0b',
      CONFIRMED: '#3b82f6',
      COMPLETED: '#10b981',
      CANCELLED: '#ef4444'
    };
    return colors[status] || '#6b7280';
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

  const canCancel = ['PENDING', 'CONFIRMED'].includes(booking?.status);
  // The API reports 0 when nothing can be refunded; a rejected request may be repeated
  const canRequestRefund = !checkingRefund
    && (!refund || refund.status === 'REJECTED')
    && booking?.paymentStatus === 'PAID'
    && !['COMPLETED', 'NO_SHOW'].includes(booking?.status)
    && booking?.refundableAmount > 0;

  const paymentLabels = {
    UNPAID: 'Unpaid',
    PAID: 'Paid',
    PARTIAL: 'Partially refunded',
    REFUNDED: 'Refunded',
    FAILED: 'Failed',
    N_A: 'Not applicable'
  };

  if (loading) {
    return <LoadingSpinner message="Loading booking details..." fullScreen />;
  }

  if (error || !booking) {
    return (
      <div className="error-container">
        <h2>Booking Not Found</h2>
        <p>{error || 'The booking you are looking for does not exist.'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/bookings')}>
          Back to Bookings
        </button>
      </div>
    );
  }

  return (
    <div className="booking-detail-page">
      <div className="container">
        <Breadcrumb 
          customItems={[
            { label: 'My Bookings', path: '/bookings' },
            { label: `Booking #${booking.id}` }
          ]} 
        />
        
        <button className="btn btn-outline back-button" onClick={() => navigate('/bookings')}>
          Back to Bookings
        </button>

        <div className="booking-detail-container fade-in">
          <div className="booking-detail-header">
            <div className="header-left">
              <h1>Booking Details</h1>
              <p className="booking-id">Booking ID: #{booking.id}</p>
            </div>
            <span
              className="booking-status-badge"
              style={{ backgroundColor: getStatusColor(booking.status) }}
            >
              {getStatusLabel(booking.status)}
            </span>
          </div>

          <div className="booking-detail-grid">
            <div className="booking-main-content">
              <section className="detail-section">
                <h3>Service Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">Service Name:</span>
                    <span className="info-value">{booking.serviceName || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Service Provider:</span>
                    <span className="info-value">{booking.vendorName || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Price:</span>
                    <span className="info-value">{formatRupees(booking.servicePrice)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Service Fee:</span>
                    <span className="info-value">{formatRupees(booking.serviceFee)}</span>
                  </div>
                  {booking.discountAmount > 0 && (
                    <div className="info-item">
                      <span className="info-label">Discount:</span>
                      <span className="info-value">-{formatRupees(booking.discountAmount)}</span>
                    </div>
                  )}
                  <div className="info-item">
                    <span className="info-label">Total:</span>
                    <span className="info-value">{formatRupees(booking.totalAmount)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Payment:</span>
                    <span className="info-value">{paymentLabels[booking.paymentStatus] || booking.paymentStatus}</span>
                  </div>
                </div>
              </section>

              <section className="detail-section">
                <h3>Booking Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">Booking Date:</span>
                    <span className="info-value">
                      {new Date(booking.bookingDate).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Booking Time:</span>
                    <span className="info-value">{booking.bookingTime?.slice(0, 5)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Created On:</span>
                    <span className="info-value">
                      {new Date(booking.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {booking.updatedAt && booking.updatedAt !== booking.createdAt && (
                    <div className="info-item">
                      <span className="info-label">Last Updated:</span>
                      <span className="info-value">
                        {new Date(booking.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                {booking.notes && (
                  <div className="booking-notes-section">
                    <h4>Additional Notes:</h4>
                    <p>{booking.notes}</p>
                  </div>
                )}
              </section>

              {reviewSuccess && <div className="success-message">{reviewSuccess}</div>}

              {booking.status === 'COMPLETED' && !booking.reviewed && (
                <section className="detail-section">
                  <h3>Review This Service</h3>
                  {!showReviewForm ? (
                    <button 
                      className="btn btn-primary"
                      onClick={() => setShowReviewForm(true)}
                    >
                      Write a Review
                    </button>
                  ) : (
                    <div className="review-form-container">
                      {reviewError && <div className="error-message">{reviewError}</div>}
                      
                      <form onSubmit={handleReviewSubmit}>
                        <div className="form-group">
                          <label htmlFor="rating">Rating</label>
                          <select
                            id="rating"
                            name="rating"
                            value={reviewData.rating}
                            onChange={handleReviewChange}
                            required
                          >
                            <option value="5">5 - Excellent</option>
                            <option value="4">4 - Good</option>
                            <option value="3">3 - Average</option>
                            <option value="2">2 - Below Average</option>
                            <option value="1">1 - Poor</option>
                          </select>
                          
                          {/* Star Rating Preview */}
                          <div className="star-rating-preview" style={{ marginTop: '8px', fontSize: '1.5rem' }}>
                            {[...Array(5)].map((_, index) => (
                              <span 
                                key={index} 
                                style={{ 
                                  color: index < parseInt(reviewData.rating) ? '#fbbf24' : '#e5e7eb',
                                  marginRight: '4px'
                                }}
                              >
                                <StarIcon size={16} fill="currentColor" className="rating-star" />
                              </span>
                            ))}
                            <span style={{ fontSize: '0.9rem', marginLeft: '8px', color: '#666' }}>
                              ({reviewData.rating}/5)
                            </span>
                          </div>
                        </div>

                        <div className="form-group">
                          <label htmlFor="comment">Review Comment</label>
                          <textarea
                            id="comment"
                            name="comment"
                            value={reviewData.comment}
                            onChange={handleReviewChange}
                            rows="4"
                            placeholder="Share your experience with this service"
                            required
                          />
                        </div>

                        <div className="form-actions">
                          <button type="submit" className="btn btn-primary">
                            Submit Review
                          </button>
                          <button 
                            type="button" 
                            className="btn btn-outline"
                            onClick={() => setShowReviewForm(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </section>
              )}
            </div>

            <div className="booking-sidebar">
              <div className="status-timeline">
                <h3>Booking Status</h3>
                <div className="timeline">
                  <div className={`timeline-item ${['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(booking.status) ? 'active' : ''}`}>
                    <div className="timeline-marker"></div>
                    <div className="timeline-content">
                      <strong>Booking Placed</strong>
                      <p>Your booking has been received</p>
                    </div>
                  </div>
                  <div className={`timeline-item ${['CONFIRMED', 'COMPLETED'].includes(booking.status) ? 'active' : ''}`}>
                    <div className="timeline-marker"></div>
                    <div className="timeline-content">
                      <strong>Confirmed</strong>
                      <p>Service provider confirmed</p>
                    </div>
                  </div>
                  <div className={`timeline-item ${booking.status === 'COMPLETED' ? 'active' : ''}`}>
                    <div className="timeline-marker"></div>
                    <div className="timeline-content">
                      <strong>Completed</strong>
                      <p>Service has been delivered</p>
                    </div>
                  </div>
                  {booking.status === 'CANCELLED' && (
                    <div className="timeline-item active cancelled">
                      <div className="timeline-marker"></div>
                      <div className="timeline-content">
                        <strong>Cancelled</strong>
                        <p>Booking has been cancelled</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Refund Status Display */}
              {refund && (
                <div className="action-card refund-status-card">
                  <h3>Refund Status</h3>
                  <div className="refund-info">
                    <div className="refund-info-row">
                      <span className="refund-label">Status:</span>
                      <span className={`refund-status-badge status-${refund.status.toLowerCase()}`}>
                        {refund.status}
                      </span>
                    </div>
                    <div className="refund-info-row">
                      <span className="refund-label">Refund Amount:</span>
                      <span className="refund-value">₹{refund.amount}</span>
                    </div>
                    <div className="refund-info-row">
                      <span className="refund-label">Requested:</span>
                      <span className="refund-value">
                        {new Date(refund.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {refund.reason && (
                      <div className="refund-reason">
                        <strong>Reason:</strong>
                        <p>{refund.reason}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions Card - Cancel or Request Refund */}
              {(canCancel || canRequestRefund) && (
                <div className="action-card">
                  <h3>Actions</h3>

                  {canCancel && (
                    <button
                      className="btn btn-danger btn-block"
                      onClick={handleCancelBooking}
                    >
                      Cancel Booking
                    </button>
                  )}

                  {canRequestRefund && (
                    <>
                      <button
                        className="btn btn-warning btn-block"
                        onClick={() => navigate(`/refunds/request/${booking.id}`)}
                        style={{ marginTop: canCancel ? '12px' : '0' }}
                      >
                        Request Refund
                      </button>
                      <p className="action-note">
                        Eligible for a {booking.refundPercentage}% refund ({formatRupees(booking.refundableAmount)})
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetail;
