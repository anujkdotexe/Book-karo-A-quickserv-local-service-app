import React from 'react';
import './NetworkError.css';
import { CircleAlertIcon, RotateCwIcon, WifiOffIcon } from 'lucide-react';

const NetworkError = ({ onRetry, message }) => {
  return (
    <div className="network-error-container">
      <div className="network-error-content">
        <div className="network-error-icon">
          <CircleAlertIcon size={48} color="#ef4444" />
        </div>
        <h2>Connection Error</h2>
        <p>{message || 'Unable to connect to the server. Please check your internet connection and try again.'}</p>
        <div className="network-error-actions">
          <button className="btn btn-primary" onClick={onRetry}>
            <RotateCwIcon size={20} />
            Retry
          </button>
          <button className="btn btn-outline" onClick={() => window.location.href = '/'}>
            Go Home
          </button>
        </div>
        <div className="offline-indicator">
          {!navigator.onLine && (
            <span className="offline-badge">
              <WifiOffIcon size={16} /> You appear to be offline
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default NetworkError;
