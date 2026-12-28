import React, { useEffect, useRef } from 'react';
import './ErrorModal.css';
import { CircleAlertIcon, RefreshCwIcon, XIcon } from 'lucide-react';

const ErrorModal = ({ 
  title = 'Error', 
  message = 'An error occurred. Please try again.', 
  onRefresh, 
  onClose,
  showRefresh = true 
}) => {
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    // Focus trap - focus the modal when it opens
    if (closeButtonRef.current) {
      closeButtonRef.current.focus();
    }

    // Handle ESC key to close modal
    const handleEscKey = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    // Trap focus within modal
    const handleTabKey = (e) => {
      if (e.key === 'Tab') {
        const focusableElements = modalRef.current?.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements?.[0];
        const lastElement = focusableElements?.[focusableElements.length - 1];

        if (!e.shiftKey && document.activeElement === lastElement) {
          firstElement?.focus();
          e.preventDefault();
        } else if (e.shiftKey && document.activeElement === firstElement) {
          lastElement?.focus();
          e.preventDefault();
        }
      }
    };

    document.addEventListener('keydown', handleEscKey);
    document.addEventListener('keydown', handleTabKey);

    return () => {
      document.removeEventListener('keydown', handleEscKey);
      document.removeEventListener('keydown', handleTabKey);
    };
  }, [onClose]);

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      window.location.reload();
    }
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div 
      className="error-modal-backdrop" 
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="error-modal-title"
      aria-describedby="error-modal-message"
    >
      <div 
        ref={modalRef}
        className="error-modal-container" 
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          ref={closeButtonRef}
          className="error-modal-close" 
          onClick={handleClose}
          aria-label="Close error modal"
        >
          <XIcon size={20} />
        </button>
        
        <div className="error-modal-header">
          <h2 id="error-modal-title" className="error-modal-title">{title}</h2>
        </div>

        <div className="error-modal-body">
          <div className="error-modal-icon-wrapper">
            <div className="error-modal-icon" aria-hidden="true">
              <CircleAlertIcon size={48} />
            </div>
          </div>
          <p id="error-modal-message" className="error-modal-message">{message}</p>
        </div>

        {showRefresh && (
          <div className="error-modal-footer">
            <button 
              className="error-modal-btn error-modal-btn-refresh" 
              onClick={handleRefresh}
            >
              <RefreshCwIcon size={20} />
              Refresh Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ErrorModal;
