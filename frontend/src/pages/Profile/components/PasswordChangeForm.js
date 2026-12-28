import React from 'react';
import { PASSWORD_HELP } from '../../../utils/password';
import { EyeIcon, EyeOffIcon, XIcon } from 'lucide-react';

const PasswordChangeForm = ({
  handlePasswordChange,
  handlePasswordSubmit,
  passwordData,
  passwordErrors,
  setPasswordData,
  setPasswordErrors,
  setShowConfirmPassword,
  setShowCurrentPassword,
  setShowNewPassword,
  setShowPasswordChange,
  showConfirmPassword,
  showCurrentPassword,
  showNewPassword,
  showPasswordChange,
}) => (
    <>
      {showPasswordChange && (
        <div className="password-change-section">
          <div className="section-header">
            <h2>Change Password</h2>
            <button 
              className="close-btn" 
              onClick={() => {
                setShowPasswordChange(false);
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setPasswordErrors({});
              }}
              aria-label="Close password change form"
            >
              <XIcon size={20} fill="currentColor" />
            </button>
          </div>
          <form onSubmit={handlePasswordSubmit} className="password-form" noValidate>
            <div className="form-group">
              <label htmlFor="currentPassword">Current Password *</label>
              <div className="password-input-wrapper">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  id="currentPassword"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  aria-required="true"
                  aria-invalid={!!passwordErrors.currentPassword}
                  aria-describedby={passwordErrors.currentPassword ? 'currentPassword-error' : undefined}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrentPassword ? (
                    <EyeOffIcon size={20} fill="currentColor" />
                  ) : (
                    <EyeIcon size={20} fill="currentColor" />
                  )}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <span className="field-error" id="currentPassword-error" role="alert">
                  {passwordErrors.currentPassword}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password *</label>
              <div className="password-input-wrapper">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  id="newPassword"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  aria-required="true"
                  aria-invalid={!!passwordErrors.newPassword}
                  aria-describedby={passwordErrors.newPassword ? 'newPassword-error' : 'newPassword-help'}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPassword ? (
                    <EyeOffIcon size={20} fill="currentColor" />
                  ) : (
                    <EyeIcon size={20} fill="currentColor" />
                  )}
                </button>
              </div>
              {passwordErrors.newPassword ? (
                <span className="field-error" id="newPassword-error" role="alert">
                  {passwordErrors.newPassword}
                </span>
              ) : (
                <span className="field-help" id="newPassword-help">
                  {PASSWORD_HELP}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password *</label>
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  aria-required="true"
                  aria-invalid={!!passwordErrors.confirmPassword}
                  aria-describedby={passwordErrors.confirmPassword ? 'confirmPassword-error' : undefined}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOffIcon size={20} fill="currentColor" />
                  ) : (
                    <EyeIcon size={20} fill="currentColor" />
                  )}
                </button>
              </div>
              {passwordErrors.confirmPassword && (
                <span className="field-error" id="confirmPassword-error" role="alert">
                  {passwordErrors.confirmPassword}
                </span>
              )}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Change Password
              </button>
              {/* Removed duplicate Cancel button - X button in header already provides this functionality */}
            </div>
          </form>
        </div>
      )}
    </>
);

export default PasswordChangeForm;
