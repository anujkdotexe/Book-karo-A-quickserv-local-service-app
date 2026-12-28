import React from 'react';
import './NotificationModal.css';
import { getNotificationIcon } from '../../utils/notifications';
import { ExternalLinkIcon, Trash2Icon, XIcon } from 'lucide-react';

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
            <XIcon size={24} />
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
                <ExternalLinkIcon size={20} />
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
              <Trash2Icon size={20} />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;
