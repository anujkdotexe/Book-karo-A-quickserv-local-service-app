import React from 'react';

const EmailField = ({
  emailRef,
  emailSuggestions,
  fieldErrors,
  formData,
  handleChange,
  handleSuggestionClick,
  setShowSuggestions,
  showSuggestions,
  validFields,
}) => (
    <div className="form-group">
      <label htmlFor="email">Email Address *</label>
      <div className="email-autocomplete-wrapper">
        <div className="input-with-validation">
          <input
            ref={emailRef}
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            onFocus={() => {
              if (emailSuggestions.length > 0 && formData.email.includes('@')) {
                setShowSuggestions(true);
              }
            }}
            onBlur={(e) => {
              // Check email availability with backend
              // Delay hiding to allow clicking on suggestions
              setTimeout(() => setShowSuggestions(false), 200);
            }}
            placeholder="rajesh@example.com"
            required
            maxLength={100}
            autoComplete="email"
            aria-invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            className={fieldErrors.email ? 'input-error' : ''}
          />
          {validFields.email === true && (
            <span className="validation-check" aria-label="Valid email"></span>
          )}
          {validFields.email === false && (
            <span className="validation-error" aria-label="Invalid email"></span>
          )}
        </div>
        {showSuggestions && emailSuggestions.length > 0 && (
          <ul className="email-suggestions" role="listbox">
            {emailSuggestions.map((suggestion, index) => (
              <li
                key={index}
                onClick={() => handleSuggestionClick(suggestion)}
                className="suggestion-item"
                role="option"
                aria-selected={formData.email === suggestion}
                tabIndex={0}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') handleSuggestionClick(suggestion);
                }}
              >
                {suggestion}
              </li>
            ))}
          </ul>
        )}
      </div>
      {fieldErrors.email && (
        <span className="field-error" id="email-error" role="alert">
          {fieldErrors.email}
        </span>
      )}
      {!fieldErrors.email && formData.email && !formData.email.includes('@') && (
        <small style={{ color: '#ff6b6b' }}>Email must contain @ symbol</small>
      )}
      {!fieldErrors.email && formData.email && formData.email.includes('@') && !formData.email.includes('.') && (
        <small style={{ color: '#ff6b6b' }}>Email must contain domain (e.g., gmail.com)</small>
      )}
      {!fieldErrors.email && formData.email && validFields.email === false && formData.email.includes('@') && formData.email.includes('.') && (
        <small style={{ color: '#ff6b6b' }}>Please enter a valid email format</small>
      )}
    </div>
);

export default EmailField;
