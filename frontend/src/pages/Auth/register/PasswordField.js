import React from 'react';
import { PASSWORD_HELP } from '../../../utils/password';

const PasswordField = ({
  fieldErrors,
  formData,
  handleChange,
  passwordRef,
  passwordStrength,
  setShowPassword,
  showPassword,
}) => (
    <div className="form-group">
      <label htmlFor="password">Password *</label>
      <div className="password-input-wrapper">
        <input
          ref={passwordRef}
          type={showPassword ? 'text' : 'password'}
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Min. 8 characters"
          required
          minLength={8}
          maxLength={64}
          autoComplete="new-password"
          aria-invalid={!!fieldErrors.password}
          aria-describedby={fieldErrors.password ? 'password-error password-requirements' : 'password-requirements'}
          className={fieldErrors.password ? 'input-error' : ''}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          tabIndex={0}
        >
          {showPassword ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {fieldErrors.password && (
        <span className="field-error" id="password-error" role="alert">
          {fieldErrors.password}
        </span>
      )}
      {!fieldErrors.password && formData.password && (
        <div className="password-strength-indicator" aria-live="polite">
          <div className="strength-bar" role="progressbar" aria-valuenow={passwordStrength.score} aria-valuemin="0" aria-valuemax="100">
            <div 
              className="strength-fill" 
              style={{ 
                width: `${passwordStrength.score}%`, 
                backgroundColor: passwordStrength.color 
              }}
            ></div>
          </div>
          <div className="strength-label" style={{ color: passwordStrength.color }}>
            {passwordStrength.label}
          </div>
        </div>
      )}
      {!fieldErrors.password && !formData.password && (
        <small id="password-requirements">{PASSWORD_HELP}</small>
      )}
    </div>
);

export default PasswordField;
