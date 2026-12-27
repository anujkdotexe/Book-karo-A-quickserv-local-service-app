import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { notificationAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import './NotificationDetail.css';
import { getNotificationIcon } from '../../utils/notifications';

const NotificationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const modal = useModal();
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotification = async () => {
      try {
        setLoading(true);
        const response = await notificationAPI.getById(id);
        const data = response.data.data;
        setNotification(data);
        
        // Mark as read if unread
        if (!data.isRead) {
          await notificationAPI.markAsRead(id);
        }
      } catch (error) {
        modal.error('Failed to load notification');
      } finally {
        setLoading(false);
      }
    };

    fetchNotification();
  }, [id, modal]);

  const handleDelete = () => {
    modal.confirm('Delete this notification?', {
      onConfirm: async () => {
        try {
          await notificationAPI.deleteNotification(id);
          modal.success('Notification deleted');
          navigate('/notifications');
        } catch (error) {
          modal.error('Failed to delete notification');
        }
      }
    });
  };

  const formatFullDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getTypeLabel = (type) => {
    const labels = {
      'BOOKING_CREATED': 'Booking Created',
      'BOOKING_CONFIRMED': 'Booking Confirmed',
      'BOOKING_COMPLETED': 'Booking Completed',
      'BOOKING_CANCELLED': 'Booking Cancelled',
      'ANNOUNCEMENT': 'Announcement',
      'PAYMENT_SUCCESS': 'Payment Success',
      'PAYMENT_FAILED': 'Payment Failed',
      'REFUND_INITIATED': 'Refund Initiated',
      'REFUND_COMPLETED': 'Refund Completed',
      'VENDOR_APPROVED': 'Vendor Approved',
      'VENDOR_REJECTED': 'Vendor Rejected',
      'SERVICE_APPROVED': 'Service Approved',
      'SERVICE_REJECTED': 'Service Rejected'
    };
    return labels[type] || type;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!notification) {
    return (
      <div className="notification-detail-page">
        <div className="notification-not-found">
          <h2>Notification not found</h2>
          <button onClick={() => navigate('/notifications')} className="btn-primary">
            Back to Notifications
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="notification-detail-page">
      <div className="notification-detail-header">
        <button onClick={() => navigate('/notifications')} className="btn-back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Notifications
        </button>
        <button onClick={handleDelete} className="btn-delete">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Delete
        </button>
      </div>

      <div className="notification-detail-card">
        <div className="notification-detail-icon">
          {getNotificationIcon(notification.type, 48)}
        </div>

        <div className="notification-detail-meta">
          <span className="notification-type-badge">{getTypeLabel(notification.type)}</span>
          <span className="notification-date">{formatFullDate(notification.createdAt)}</span>
        </div>

        <h1 className="notification-detail-title">{notification.title}</h1>

        <div className="notification-detail-message">
          {notification.message}
        </div>

        {notification.bookingId && (
          <div className="notification-related-info">
            <h3>Related Booking</h3>
            <button 
              onClick={() => navigate(`/bookings/${notification.bookingId}`)}
              className="btn-secondary"
            >
              View Booking Details
            </button>
          </div>
        )}

        {notification.announcementId && (
          <div className="notification-related-info">
            <h3>Related Announcement</h3>
            <p>Announcement ID: {notification.announcementId}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationDetail;
