import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../components/Modal/Modal';
import { getPasswordError, PASSWORD_HELP } from '../../utils/password';
import { commonDomains, sanitizeInput, calculatePasswordStrength, validateField } from './registerHelpers';
import './Auth.css';
import NameFields from './register/NameFields';
import EmailField from './register/EmailField';
import PasswordField from './register/PasswordField';
import ContactFields from './register/ContactFields';
import LocationFields from './register/LocationFields';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    countryCode: '+91',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '', color: '' });
  const [validFields, setValidFields] = useState({});
  const [emailSuggestions, setEmailSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submissionAttempts, setSubmissionAttempts] = useState(0);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);

  const { register, user } = useAuth();
  const navigate = useNavigate();
  const modal = useModal();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/services');
    }
  }, [user, navigate]);

  // Refs for scrolling to error fields
  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const phoneRef = useRef(null);
  const addressRef = useRef(null);
  const cityRef = useRef(null);
  const stateRef = useRef(null);
  const postalCodeRef = useRef(null);

  // Common Indian email domains for autocomplete
  // Scroll to first error field
  const scrollToError = (fieldName) => {
    const refs = {
      firstName: firstNameRef,
      lastName: lastNameRef,
      email: emailRef,
      password: passwordRef,
      phone: phoneRef,
      address: addressRef,
      city: cityRef,
      state: stateRef,
      postalCode: postalCodeRef,
    };

    const ref = refs[fieldName];
    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ref.current.focus();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Sanitize input based on field type
    let sanitizedValue = value;
    
    switch (name) {
      case 'firstName':
      case 'lastName':
        sanitizedValue = sanitizeInput(value, 'name');
        break;
      case 'email':
        sanitizedValue = sanitizeInput(value, 'email');
        break;
      case 'password':
        sanitizedValue = sanitizeInput(value, 'password');
        break;
      case 'phone':
        // Only allow digits, limit to 10
        sanitizedValue = value.replace(/\D/g, '').slice(0, 10);
        break;
      case 'address':
        sanitizedValue = sanitizeInput(value, 'address');
        break;
      case 'city':
        sanitizedValue = sanitizeInput(value, 'city');
        break;
      case 'state':
        sanitizedValue = sanitizeInput(value, 'state');
        break;
      case 'postalCode':
        sanitizedValue = sanitizeInput(value, 'postalCode');
        break;
      default:
        sanitizedValue = value;
    }
    
    // Email autocomplete suggestions
    if (name === 'email') {
      if (sanitizedValue.includes('@') && !sanitizedValue.includes('.', sanitizedValue.indexOf('@'))) {
        const [username, partialDomain] = sanitizedValue.split('@');
        if (partialDomain) {
          const matches = commonDomains
            .filter(domain => domain.toLowerCase().startsWith(partialDomain.toLowerCase()))
            .map(domain => `${username}@${domain}`);
          setEmailSuggestions(matches);
          setShowSuggestions(matches.length > 0);
        } else {
          setEmailSuggestions(commonDomains.map(domain => `${username}@${domain}`));
          setShowSuggestions(true);
        }
      } else {
        setShowSuggestions(false);
      }
    }
    
    setFormData({
      ...formData,
      [name]: sanitizedValue,
    });
    setError('');
    
    // Clear field error when user starts typing
    setFieldErrors({ ...fieldErrors, [name]: '' });
    
    // Real-time validation
    const isValid = validateField(name, sanitizedValue);
    if (isValid !== null) {
      setValidFields({ ...validFields, [name]: isValid });
    }
    
    // Update password strength
    if (name === 'password') {
      setPasswordStrength(calculatePasswordStrength(sanitizedValue));
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setFormData({ ...formData, email: suggestion });
    setShowSuggestions(false);
    // Trigger validation for the selected email
    const isValid = validateField('email', suggestion);
    setValidFields({ ...validFields, email: isValid });
  };

  const validateForm = () => {
    const errors = {};
    let firstErrorField = null;
    
    // First Name validation - strict
    if (!formData.firstName || formData.firstName.trim().length === 0) {
      errors.firstName = 'First name cannot be empty';
      if (!firstErrorField) firstErrorField = 'firstName';
    } else if (!/^[a-zA-Z\s\-'.]+$/.test(formData.firstName.trim())) {
      errors.firstName = 'First name can only contain letters';
      if (!firstErrorField) firstErrorField = 'firstName';
    } else if (formData.firstName.trim().length < 2) {
      errors.firstName = 'First name is too short';
      if (!firstErrorField) firstErrorField = 'firstName';
    } else if (formData.firstName.trim().length > 50) {
      errors.firstName = 'First name is too long (max 50 characters)';
      if (!firstErrorField) firstErrorField = 'firstName';
    }
    
    // Last Name validation - strict
    if (!formData.lastName || formData.lastName.trim().length === 0) {
      errors.lastName = 'Last name cannot be empty';
      if (!firstErrorField) firstErrorField = 'lastName';
    } else if (!/^[a-zA-Z\s\-'.]+$/.test(formData.lastName.trim())) {
      errors.lastName = 'Last name can only contain letters';
      if (!firstErrorField) firstErrorField = 'lastName';
    } else if (formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name is too short';
      if (!firstErrorField) firstErrorField = 'lastName';
    } else if (formData.lastName.trim().length > 50) {
      errors.lastName = 'Last name is too long (max 50 characters)';
      if (!firstErrorField) firstErrorField = 'lastName';
    }
    
    // Enhanced email validation - strict
    if (!formData.email || formData.email.trim().length === 0) {
      errors.email = 'Email cannot be empty';
      if (!firstErrorField) firstErrorField = 'email';
    } else if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)) {
      errors.email = 'Enter a valid email address';
      if (!firstErrorField) firstErrorField = 'email';
    } else {
      // Accept all valid email formats (corporate, international, etc.)
      
      // Common typo detection (optional helpful feature)
      const domain = formData.email.split('@')[1];
      const typos = {
        'gmial.com': 'gmail.com',
        'gmai.com': 'gmail.com',
        'gmil.com': 'gmail.com',
        'yahooo.com': 'yahoo.com',
        'yaho.com': 'yahoo.com',
        'hotmial.com': 'hotmail.com',
        'outlok.com': 'outlook.com'
      };
      if (domain && typos[domain]) {
        errors.email = `Did you mean ${formData.email.replace(domain, typos[domain])}?`;
        if (!firstErrorField) firstErrorField = 'email';
      }
    }
    
    // Same rule as the backend
    const passwordError = getPasswordError(formData.password);
    if (passwordError) {
      errors.password = passwordError;
      if (!firstErrorField) firstErrorField = 'password';
    }

    // Enhanced phone validation - strict for Indian mobile numbers
    if (!formData.phone || formData.phone.trim().length === 0) {
      errors.phone = 'Phone number cannot be empty';
      if (!firstErrorField) firstErrorField = 'phone';
    } else {
      const phoneDigits = formData.phone.replace(/\D/g, '');
      if (phoneDigits.length !== 10) {
        errors.phone = 'Phone number must be exactly 10 digits';
        if (!firstErrorField) firstErrorField = 'phone';
      } else if (!/^[6-9]/.test(phoneDigits)) {
        errors.phone = 'Phone number must start with 6, 7, 8, or 9';
        if (!firstErrorField) firstErrorField = 'phone';
      } else if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        errors.phone = 'Enter a valid Indian mobile number';
        if (!firstErrorField) firstErrorField = 'phone';
      }
    }
    
    // Address validation - if provided
    if (formData.address && formData.address.trim().length > 0) {
      if (formData.address.trim().length < 2) {
        errors.address = 'Address is too short';
        if (!firstErrorField) firstErrorField = 'address';
      } else if (formData.address.trim().length > 100) {
        errors.address = 'Address is too long (max 100 characters)';
        if (!firstErrorField) firstErrorField = 'address';
      }
    }
    
    // City validation - if provided
    if (formData.city && formData.city.trim().length > 0) {
      if (!/^[a-zA-Z\s]+$/.test(formData.city.trim())) {
        errors.city = 'City name can only contain letters';
        if (!firstErrorField) firstErrorField = 'city';
      } else if (formData.city.trim().length < 2) {
        errors.city = 'City name is too short';
        if (!firstErrorField) firstErrorField = 'city';
      } else if (formData.city.trim().length > 50) {
        errors.city = 'City name is too long (max 50 characters)';
        if (!firstErrorField) firstErrorField = 'city';
      }
    }
    
    // State validation - if provided
    if (formData.state && formData.state.trim().length > 0) {
      if (!/^[a-zA-Z\s]+$/.test(formData.state.trim())) {
        errors.state = 'State name can only contain letters';
        if (!firstErrorField) firstErrorField = 'state';
      } else if (formData.state.trim().length < 2) {
        errors.state = 'State name is too short';
        if (!firstErrorField) firstErrorField = 'state';
      } else if (formData.state.trim().length > 50) {
        errors.state = 'State name is too long (max 50 characters)';
        if (!firstErrorField) firstErrorField = 'state';
      }
    }
    
    // Enhanced pincode validation - strict for Indian PIN codes
    if (formData.postalCode && formData.postalCode.trim().length > 0) {
      if (!/^\d{6}$/.test(formData.postalCode)) {
        errors.postalCode = 'PIN code must be exactly 6 digits';
        if (!firstErrorField) firstErrorField = 'postalCode';
      }
    }
    
    setFieldErrors(errors);
    
    // If there are errors, scroll to top first so user sees the error banner
    if (Object.keys(errors).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // Then scroll to first error field after a brief delay
      if (firstErrorField) {
        setTimeout(() => scrollToError(firstErrorField), 300);
      }
    }
    
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent spam submissions
    const now = Date.now();
    if (now - lastSubmitTime < 3000) {
      setError('Please wait a moment before submitting again');
      return;
    }
    
    // Track submission attempts
    if (submissionAttempts >= 5) {
      const waitTime = 60 - Math.floor((now - lastSubmitTime) / 1000);
      if (waitTime > 0) {
        setError(`Too many attempts. Please wait ${waitTime} seconds before trying again`);
        return;
      } else {
        setSubmissionAttempts(0); // Reset after cooldown
      }
    }
    
    setLastSubmitTime(now);
    setSubmissionAttempts(prev => prev + 1);
    
    // Validate form before submission
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setError('');

    // Format phone number with country code for backend (India +91)
    const phoneDigits = formData.phone.replace(/\D/g, '');
    
    // Sanitize all fields before sending
    // IMPORTANT: Send null for empty optional fields to avoid backend @Size validation on empty strings
    const formattedData = {
      email: sanitizeInput(formData.email, 'email'),
      password: formData.password, // Don't sanitize password (already limited)
      firstName: sanitizeInput(formData.firstName, 'name').trim(),
      lastName: sanitizeInput(formData.lastName, 'name').trim(),
      phone: `+91${phoneDigits}`,
      // Optional fields: send null instead of empty string to pass backend validation
      address: formData.address?.trim() || null,
      city: formData.city?.trim() || null,
      state: formData.state?.trim() || null,
      postalCode: formData.postalCode?.trim() || null,
    };

    const result = await register(formattedData);

    if (result.success) {
      // Reset attempt counter on success
      setSubmissionAttempts(0);
      setLoading(false);
      
      // The new account is already signed in
      const goHome = () => navigate('/');
      modal.success('Your account has been created successfully.', {
        title: 'Registration Successful',
        confirmText: 'Continue',
        autoDismiss: false,
        onConfirm: goHome,
        onDismiss: goHome
      });
      return;
    } else {
      // Handle specific error cases with user-friendly messages
      const errorMsg = result.message?.toLowerCase() || '';
      
      // Rate limiting (429 Too Many Requests)
      if (errorMsg.includes('too many') || errorMsg.includes('rate limit') || errorMsg.includes('attempts')) {
        setError('Too many registration attempts. Please try again in an hour.');
        setSubmissionAttempts(0); // Reset counter since server is blocking
        setLastSubmitTime(0);
      }
      // Database constraint violations
      else if (errorMsg.includes('constraint') || errorMsg.includes('unique') || errorMsg.includes('duplicate')) {
        if (errorMsg.includes('email') || errorMsg.includes('uk_email') || errorMsg.includes('users.email')) {
          setError('This email is already registered. Please login or use a different email.');
          setFieldErrors({ ...fieldErrors, email: 'Email already in use' });
          scrollToError('email');
        } else if (errorMsg.includes('phone') || errorMsg.includes('uk_phone') || errorMsg.includes('users.phone')) {
          setError('This phone number is already registered. Please use a different number.');
          setFieldErrors({ ...fieldErrors, phone: 'Phone number already in use' });
          scrollToError('phone');
        } else {
          setError('This account information is already registered. Please check your email or phone number.');
        }
      }
      // Already exists messages
      else if (errorMsg.includes('already exists') || errorMsg.includes('already registered')) {
        if (errorMsg.includes('email')) {
          setError('This email is already registered. Please login or use a different email.');
          setFieldErrors({ ...fieldErrors, email: 'Email already in use' });
          scrollToError('email');
        } else if (errorMsg.includes('phone')) {
          setError('This phone number is already registered. Please use a different number.');
          setFieldErrors({ ...fieldErrors, phone: 'Phone number already in use' });
          scrollToError('phone');
        } else {
          setError('An account with this information already exists. Please login instead.');
        }
      }
      // Validation errors
      else if (errorMsg.includes('invalid email')) {
        setError('Please enter a valid email address.');
        setFieldErrors({ ...fieldErrors, email: 'Invalid email format' });
        scrollToError('email');
      } else if (errorMsg.includes('invalid phone')) {
        setError('Please enter a valid 10-digit phone number.');
        setFieldErrors({ ...fieldErrors, phone: 'Invalid phone number' });
        scrollToError('phone');
      } else if (errorMsg.includes('password')) {
        setError(PASSWORD_HELP);
        scrollToError('password');
      }
      // Network/Server errors
      else if (errorMsg.includes('network') || errorMsg.includes('failed to fetch')) {
        setError('Network error. Please check your internet connection and try again.');
      } else if (errorMsg.includes('500') || errorMsg.includes('server error')) {
        setError('Server error. Please try again in a few moments.');
      } else if (errorMsg.includes('timeout')) {
        setError('Request timed out. Please check your connection and try again.');
      }
      // Generic fallback
      else {
        setError(result.message || 'Registration failed. Please check your information and try again.');
      }
      
      // Scroll to top to show error message
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setLoading(false);
  };

  // Reset submission attempts after 1 minute
  useEffect(() => {
    if (submissionAttempts > 0) {
      const timer = setTimeout(() => {
        setSubmissionAttempts(0);
      }, 60000);
      return () => clearTimeout(timer);
    }
  }, [submissionAttempts]);

  return (
    <div className="auth-page">
      <div className="auth-container fade-in">
        <div className="auth-card">
          <div style={{ marginBottom: '16px' }}>
            <h1 className="auth-title" style={{ marginBottom: '4px' }}>Create Account</h1>
            <p className="auth-subtitle">Join Book-Karo today</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <NameFields
              fieldErrors={fieldErrors}
              firstNameRef={firstNameRef}
              formData={formData}
              handleChange={handleChange}
              lastNameRef={lastNameRef}
            />

            <EmailField
              emailRef={emailRef}
              emailSuggestions={emailSuggestions}
              fieldErrors={fieldErrors}
              formData={formData}
              handleChange={handleChange}
              handleSuggestionClick={handleSuggestionClick}
              setShowSuggestions={setShowSuggestions}
              showSuggestions={showSuggestions}
              validFields={validFields}
            />

            <PasswordField
              fieldErrors={fieldErrors}
              formData={formData}
              handleChange={handleChange}
              passwordRef={passwordRef}
              passwordStrength={passwordStrength}
              setShowPassword={setShowPassword}
              showPassword={showPassword}
            />

            <ContactFields
              addressRef={addressRef}
              fieldErrors={fieldErrors}
              formData={formData}
              handleChange={handleChange}
              phoneRef={phoneRef}
              validFields={validFields}
            />

            <LocationFields
              cityRef={cityRef}
              fieldErrors={fieldErrors}
              formData={formData}
              handleChange={handleChange}
              postalCodeRef={postalCodeRef}
              stateRef={stateRef}
            />

            <div className="form-actions-fixed">
              <p style={{ textAlign: 'center', marginBottom: '12px', fontSize: '13px', color: '#6b7280' }}>
                By creating an account you agree to the{' '}
                <Link to="/terms" target="_blank" className="auth-link">Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" target="_blank" className="auth-link">Privacy Policy</Link>.
              </p>
              <button 
                type="submit" 
                className="btn btn-auth-primary" 
                disabled={loading || submissionAttempts >= 5} 
                style={{ width: '100%' }}
                aria-busy={loading}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
              <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '14px', color: '#6b7280' }}>
                Already have an account?{' '}
                <Link to="/login" className="auth-link" style={{ color: 'var(--royal-blue)', fontWeight: '600' }}>
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
