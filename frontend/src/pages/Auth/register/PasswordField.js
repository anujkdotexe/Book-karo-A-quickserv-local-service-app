import React from 'react';
import { PASSWORD_HELP } from '../../../utils/password';
import { EyeIcon, EyeOffIcon } from 'lucide-react';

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
            <EyeOffIcon size={20} aria-hidden="true" />
          ) : (
            <EyeIcon size={20} aria-hidden="true" />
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
