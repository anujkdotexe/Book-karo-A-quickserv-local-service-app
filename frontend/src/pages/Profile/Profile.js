import React, { useState, useEffect } from 'react';
import { userAPI } from '../../services/api';
import ProfilePicture from './ProfilePicture';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import { useAuth } from '../../context/AuthContext';
import { getPasswordError } from '../../utils/password';
import './Profile.css';
import PasswordChangeForm from './components/PasswordChangeForm';
import ProfileDetails from './components/ProfileDetails';

const Profile = () => {
  const modal = useModal();
  const { updateToken } = useAuth();
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [originalData, setOriginalData] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [profileCompletion, setProfileCompletion] = useState({ percentage: 0, missing: [] });

  // Calculate profile completeness
  const calculateProfileCompletion = (data) => {
    const requiredFields = [
      { key: 'firstName', label: 'First Name' },
      { key: 'lastName', label: 'Last Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone Number' },
      { key: 'address', label: 'Address' },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State' },
      { key: 'postalCode', label: 'Pincode' },
    ];

    const completed = requiredFields.filter(field => 
      data[field.key] && data[field.key].toString().trim().length > 0
    );

    const missing = requiredFields
      .filter(field => !data[field.key] || data[field.key].toString().trim().length === 0)
      .map(field => field.label);

    const percentage = Math.round((completed.length / requiredFields.length) * 100);

    return { percentage, missing };
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await userAPI.getProfile();
      const userData = response.data.data;
      setProfile(userData);
      const profileData = {
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        phone: userData.phone || '',
        address: userData.address || '',
        city: userData.city || '',
        state: userData.state || '',
        postalCode: userData.postalCode || '',
      };
      setFormData(profileData);
      setOriginalData(profileData);
      setLastUpdated(userData.updatedAt || userData.createdAt);
      
      // Calculate profile completion
      const completion = calculateProfileCompletion({ ...userData, ...profileData });
      setProfileCompletion(completion);
      
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your profile. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Check for unsaved changes
  useEffect(() => {
    const hasChanges = JSON.stringify(formData) !== JSON.stringify(originalData);
    setHasUnsavedChanges(hasChanges);
  }, [formData, originalData]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges && isEditing) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, isEditing]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    // Clear field-specific error when user types
    if (fieldErrors[name]) {
      setFieldErrors({ ...fieldErrors, [name]: '' });
    }
  };

  const validateForm = () => {
    const errors = {};
    
    // First Name validation
    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required';
    } else if (formData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters';
    }
    
    // Last Name validation
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required';
    } else if (formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters';
    }
    
    // Phone validation - standardized to match Register.js (Indian mobile: 10 digits starting with 6-9)
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else {
      const phoneDigits = formData.phone.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        errors.phone = 'Phone must be exactly 10 digits starting with 6-9';
      }
    }
    
    // Address validation (optional, but if provided must be valid)
    if (formData.address && formData.address.trim().length < 5) {
      errors.address = 'Address must be at least 5 characters';
    }
    
    // City validation (optional, but if provided must be valid)
    if (formData.city && formData.city.trim().length < 2) {
      errors.city = 'City name must be at least 2 characters';
    }
    
    // State validation (optional, but if provided must be valid)
    if (formData.state && formData.state.trim().length < 2) {
      errors.state = 'State name must be at least 2 characters';
    }
    
    // Postal Code validation (India - exactly 6 digits)
    if (formData.postalCode && !/^\d{6}$/.test(formData.postalCode.trim())) {
      errors.postalCode = 'Pincode must be exactly 6 digits';
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate form before submission
    if (!validateForm()) {
      setError('Please fix the errors below before saving');
      modal.error('Please fix the validation errors before saving your profile');
      return;
    }

    try {
      await userAPI.updateProfile(formData);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      setHasUnsavedChanges(false);
      
      modal.success('Profile updated successfully');
      
      fetchProfile();
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update profile';
      
      // Handle backend validation errors
      if (err.response?.data?.errors) {
        const backendErrors = {};
        err.response.data.errors.forEach(error => {
          const field = error.field || 'general';
          backendErrors[field] = error.message;
        });
        setFieldErrors(backendErrors);
      }
      
      setError(errorMsg);
      modal.error(errorMsg);
    }
  };

  const handleCancelEdit = () => {
    if (hasUnsavedChanges) {
      modal.confirm('You have unsaved changes. Are you sure you want to cancel?', {
        onConfirm: () => {
          setFormData(originalData);
          setFieldErrors({});
          setIsEditing(false);
          setHasUnsavedChanges(false);
        }
      });
    } else {
      setIsEditing(false);
      setFieldErrors({});
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value,
    });
    if (passwordErrors[name]) {
      setPasswordErrors({ ...passwordErrors, [name]: '' });
    }
  };

  const validatePasswordForm = () => {
    const errors = {};
    
    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }
    
    const passwordError = getPasswordError(passwordData.newPassword);
    if (passwordError) {
      errors.newPassword = passwordError;
    }
    
    if (!passwordData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    if (passwordData.currentPassword === passwordData.newPassword) {
      errors.newPassword = 'New password must be different from current password';
    }
    
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    
    if (!validatePasswordForm()) {
      modal.error('Please fix the validation errors');
      return;
    }
    
    try {
      const response = await userAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      // Older tokens are rejected from now on
      updateToken(response.data.data);
      
      modal.success('Password changed successfully');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordErrors({});
      setShowPasswordChange(false);
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to change password';
      modal.error(errorMsg);
      if (err.response?.status === 400 && /current password is incorrect/i.test(errorMsg)) {
        setPasswordErrors({ currentPassword: 'Current password is incorrect' });
      }
    }
  };

  const copyToClipboard = (text, label) => {
    // Check if Clipboard API is available
    if (!navigator.clipboard) {
      // Fallback for older browsers or non-HTTPS contexts
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        modal.success(`${label} copied to clipboard`);
      } catch (err) {
        modal.error('Failed to copy to clipboard');
      }
      document.body.removeChild(textArea);
      return;
    }

    // Modern Clipboard API
    navigator.clipboard.writeText(text).then(() => {
      modal.success(`${label} copied to clipboard`);
    }).catch(() => {
      modal.error('Failed to copy to clipboard');
    });
  };

  const formatLastUpdated = (date) => {
    if (!date) return 'Not available';
    // Handle date properly - parse as ISO string to avoid timezone issues
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <LoadingSpinner message="Loading profile..." fullScreen />;
  }

  if (error && !profile) {
    return (
      <ErrorModal
        title="Failed to Load Profile"
        message={error}
        onRefresh={fetchProfile}
        onClose={() => setError('')}
      />
    );
  }

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-container fade-in">
          <div className="profile-header">
            <div>
              <h1>My Profile</h1>
              {lastUpdated && (
                <p className="last-updated">
                  Last updated: {formatLastUpdated(lastUpdated)}
                </p>
              )}
              {profileCompletion.percentage < 100 && (
                <div className="profile-completion">
                  <div className="completion-bar">
                    <div 
                      className="completion-fill" 
                      style={{ width: `${profileCompletion.percentage}%` }}
                    />
                  </div>
                  <p className="completion-text">
                    Profile {profileCompletion.percentage}% complete
                  </p>
                  {profileCompletion.missing.length > 0 && (
                    <p className="missing-fields">
                      Missing: {profileCompletion.missing.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="header-actions">
              {hasUnsavedChanges && isEditing && (
                <span className="unsaved-indicator" role="status" aria-live="polite">
                  Unsaved changes
                </span>
              )}
              <button
                className="btn btn-outline"
                onClick={() => setShowPasswordChange(!showPasswordChange)}
                aria-expanded={showPasswordChange}
              >
                Change Password
              </button>
              <button
                className="btn btn-primary"
                onClick={() => isEditing ? handleCancelEdit() : setIsEditing(true)}
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </button>
            </div>
          </div>

          <ProfilePicture
            path={profile?.profilePicture}
            onUploaded={(profilePicture) => setProfile((current) => ({ ...current, profilePicture }))}
          />

          {error && (
            <div className="error-message" role="alert" aria-live="polite">
              {error}
            </div>
          )}
          {success && (
            <div className="success-message" role="alert" aria-live="polite">
              {success}
            </div>
          )}

          <PasswordChangeForm
            handlePasswordChange={handlePasswordChange}
            handlePasswordSubmit={handlePasswordSubmit}
            passwordData={passwordData}
            passwordErrors={passwordErrors}
            setPasswordData={setPasswordData}
            setPasswordErrors={setPasswordErrors}
            setShowConfirmPassword={setShowConfirmPassword}
            setShowCurrentPassword={setShowCurrentPassword}
            setShowNewPassword={setShowNewPassword}
            setShowPasswordChange={setShowPasswordChange}
            showConfirmPassword={showConfirmPassword}
            showCurrentPassword={showCurrentPassword}
            showNewPassword={showNewPassword}
            showPasswordChange={showPasswordChange}
          />

          <ProfileDetails
            copyToClipboard={copyToClipboard}
            fieldErrors={fieldErrors}
            formData={formData}
            handleCancelEdit={handleCancelEdit}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            isEditing={isEditing}
            profile={profile}
            setFormData={setFormData}
          />
        </div>
      </div>
    </div>
  );
};

export default Profile;
