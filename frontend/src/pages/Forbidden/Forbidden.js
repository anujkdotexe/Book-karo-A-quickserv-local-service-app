import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Forbidden.css';
import { BanIcon } from 'lucide-react';

/**
 * 403 Forbidden Page
 * Displayed when user tries to access a route they don't have permission for
 */
const Forbidden = () => {
  const { user } = useAuth();

  return (
    <div className="forbidden-container">
      <div className="forbidden-content">
        <BanIcon size={48} className="forbidden-icon" />
        
        <h1>403 - Access Forbidden</h1>
        <p className="forbidden-message">
          You don't have permission to access this page.
        </p>
        
        {user && (
          <p className="current-role">
            Your current role: <strong>{user.role}</strong>
          </p>
        )}
        
        <div className="forbidden-actions">
          <Link to="/" className="btn btn-primary">
            Go to Homepage
          </Link>
          
          {user && user.role === 'USER' && (
            <Link to="/services" className="btn btn-outline">
              Browse Services
            </Link>
          )}
          
          {user && user.role === 'VENDOR' && (
            <Link to="/vendor/dashboard" className="btn btn-outline">
              Go to Dashboard
            </Link>
          )}
          
          {user && user.role === 'ADMIN' && (
            <Link to="/admin/dashboard" className="btn btn-outline">
              Go to Dashboard
            </Link>
          )}
        </div>
        
        <div className="forbidden-help">
          <p>If you believe this is an error, please contact support:</p>
          <Link to="/contact" className="contact-link">
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Forbidden;
