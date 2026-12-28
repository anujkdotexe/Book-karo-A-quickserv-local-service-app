import React, { useState, useEffect, useCallback } from 'react';
import { notificationAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import NotificationModal from '../../components/NotificationModal/NotificationModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import './NotificationList.css';
import { getNotificationIcon, formatTimeAgo } from '../../utils/notifications';
import { BellIcon, CheckIcon, Trash2Icon } from 'lucide-react';

const NotificationList = () => {
  const modal = useModal();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filter, setFilter] = useState('ALL'); // ALL, UNREAD, READ
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedNotification, setSelectedNotification] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const response = await notificationAPI.getAll(page, 20);
      const data = response.data.data;
      
      if (data.content) {
        setNotifications(data.content);
        setTotalPages(data.totalPages || 1);
      } else {
        setNotifications(data || []);
      }
    } catch (error) {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'UNREAD' && n.isRead) return false;
    if (filter === 'READ' && !n.isRead) return false;
    if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
    return true;
  });

  const handleMarkAsRead = async (id, event) => {
    event.stopPropagation();
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(notifications.map(n => 
        n.id === id ? { ...n, isRead: true } : n
      ));
    } catch (error) {
    }
  };

  const handleDelete = async (id, event) => {
    event.stopPropagation();
    modal.confirm('Delete this notification?', {
      onConfirm: async () => {
        try {
          await notificationAPI.deleteNotification(id);
          setNotifications(notifications.filter(n => n.id !== id));
          modal.success('Notification deleted');
        } catch (error) {
          modal.error('Failed to delete notification');
        }
      }
    });
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      modal.success('All notifications marked as read');
    } catch (error) {
      modal.error('Failed to mark all as read');
    }
  };

  const handleDeleteAll = () => {
    modal.confirm('Delete all notifications? This action cannot be undone.', {
      onConfirm: async () => {
        try {
          await notificationAPI.deleteAllNotifications();
          setNotifications([]);
          modal.success('All notifications deleted');
        } catch (error) {
          modal.error('Failed to delete all notifications');
        }
      }
    });
  };

  if (loading && notifications.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="notification-list-page">
      <div className="notification-header">
        <h1>All Notifications</h1>
        <div className="notification-actions">
          <button onClick={handleMarkAllAsRead} className="btn-secondary">
            <CheckIcon size={16} />
            Mark All Read
          </button>
          <button onClick={handleDeleteAll} className="btn-danger">
            <Trash2Icon size={16} />
            Delete All
          </button>
        </div>
      </div>

      <div className="notification-filters">
        <div className="filter-group">
          <label>Status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="ALL">All</option>
            <option value="UNREAD">Unread</option>
            <option value="READ">Read</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Type:</label>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Types</option>
            <option value="ANNOUNCEMENT">Announcements</option>
            <option value="BOOKING_CREATED">Bookings</option>
            <option value="PAYMENT_SUCCESS">Payments</option>
            <option value="REFUND_INITIATED">Refunds</option>
          </select>
        </div>
      </div>

      {loadError ? (
        <div className="no-notifications" role="alert">
          <h2>Could not load notifications</h2>
          <button type="button" className="btn btn-primary" onClick={() => fetchNotifications()}>Retry</button>
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="no-notifications">
          <BellIcon size={48} />
          <h2>No notifications</h2>
          <p>You're all caught up!</p>
        </div>
      ) : (
        <>
          <div className="notifications-list">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                onClick={() => {
                  if (!notification.isRead) {
                    handleMarkAsRead(notification.id, { stopPropagation: () => {} });
                  }
                  setSelectedNotification(notification);
                }}
              >
                <div className="notification-icon">
                  {getNotificationIcon(notification.type, 24)}
                </div>
                <div className="notification-content">
                  <h3>{notification.title}</h3>
                  <p>{notification.message}</p>
                  <span className="notification-date">{formatTimeAgo(notification.createdAt)}</span>
                </div>
                <div className="notification-item-actions">
                  {!notification.isRead && (
                    <button
                      onClick={(e) => handleMarkAsRead(notification.id, e)}
                      className="btn-icon"
                      title="Mark as read"
                    >
                      <CheckIcon size={20} />
                    </button>
                  )}
                  <button
                    onClick={(e) => handleDelete(notification.id, e)}
                    className="btn-icon btn-delete"
                    title="Delete"
                  >
                    <Trash2Icon size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="btn-secondary"
              >
                Previous
              </button>
              <span>Page {page + 1} of {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {selectedNotification && (
        <NotificationModal
          notification={selectedNotification}
          onClose={() => setSelectedNotification(null)}
          onDelete={(id) => {
            handleDelete(id, { stopPropagation: () => {} });
            setSelectedNotification(null);
          }}
        />
      )}
    </div>
  );
};

export default NotificationList;
