import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useModal } from '../../components/Modal/Modal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './Auth.css';

const ForgotPassword = () => {
  const modal = useModal();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [serverMessage, setServerMessage] = useState('');
  const [fieldError, setFieldError] = useState('');

  // Redirect if already logged in
  React.useEffect(() => {
    if (user) {
      navigate('/services');
    }
  }, [user, navigate]);

  const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldError(emailError);
      return;
    }

    setLoading(true);
    setFieldError('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      
      if (response.data.success) {
        setEmailSent(true);
        setServerMessage(response.data.message);
      } else {
        modal.error(response.data.message || 'Failed to send reset email');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Failed to send reset email. Please try again.';
      modal.error(errorMsg);
      setFieldError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <div className="auth-header">
              <h1>Password Reset</h1>
              <p>{serverMessage}</p>
            </div>

            <div className="auth-footer">
              <Link to="/login" className="btn btn-primary btn-block">
                Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h1>Forgot Password</h1>
            <p>Enter your email address to request a password reset</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldError('');
                }}
                placeholder="Enter your email"
                aria-invalid={!!fieldError}
                aria-describedby={fieldError ? 'email-error' : undefined}
                disabled={loading}
              />
              {fieldError && (
                <span className="field-error" id="email-error" role="alert">
                  {fieldError}
                </span>
              )}
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-block"
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Request Reset'}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              Remember your password?{' '}
              <Link to="/login" className="auth-link">Back to Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
