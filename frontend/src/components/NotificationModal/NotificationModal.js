import React from 'react';
import './NotificationModal.css';
import { getNotificationIcon } from '../../utils/notifications';

const NotificationModal = ({ notification, onClose, onDelete }) => {
  if (!notification) return null;

  const getIconColor = (type) => {
    switch (type) {
      case 'BOOKING_CONFIRMED':
      case 'BOOKING_COMPLETED':
      case 'PAYMENT_SUCCESS':
      case 'REFUND_COMPLETED':
        return 'success';
      case 'BOOKING_CANCELLED':
      case 'PAYMENT_FAILED':
        return 'error';
      case 'ANNOUNCEMENT':
        return 'info';
      case 'REFUND_INITIATED':
        return 'warning';
      default:
        return 'primary';
    }
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="notification-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="notification-modal-header">
          <div className={`notification-modal-icon ${getIconColor(notification.type)}`}>
            {getNotificationIcon(notification.type, 48)}
          </div>
          <button className="notification-modal-close" onClick={onClose} aria-label="Close">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="notification-modal-body">
          <h2 className="notification-modal-title">{notification.title}</h2>
          
          <div className="notification-modal-meta">
            <span className={`notification-type-badge ${notification.type.toLowerCase().replace(/_/g, '-')}`}>
              {notification.type.replace(/_/g, ' ')}
            </span>
            <span className="notification-modal-date">
              {formatDateTime(notification.createdAt)}
            </span>
          </div>

          <div className="notification-modal-message">
            {notification.message}
          </div>

          {notification.actionUrl && (
            <div className="notification-modal-action">
              <a href={notification.actionUrl} className="notification-action-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
                View Details
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="notification-modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
          {onDelete && (
            <button 
              className="btn-delete" 
              onClick={() => {
                onDelete(notification.id);
                onClose();
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;
