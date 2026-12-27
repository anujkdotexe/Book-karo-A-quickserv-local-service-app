import React from 'react';

const NameFields = ({
  fieldErrors,
  firstNameRef,
  formData,
  handleChange,
  lastNameRef,
}) => (
    <div className="form-row">
      <div className="form-group">
        <label htmlFor="firstName">First Name *</label>
        <input
          ref={firstNameRef}
          type="text"
          id="firstName"
          name="firstName"
          value={formData.firstName}
          onChange={handleChange}
          placeholder="Rajesh"
          required
          maxLength={50}
          autoComplete="given-name"
          aria-invalid={!!fieldErrors.firstName}
          aria-describedby={fieldErrors.firstName ? 'firstName-error' : undefined}
          className={fieldErrors.firstName ? 'input-error' : ''}
        />
        {fieldErrors.firstName && (
          <span className="field-error" id="firstName-error" role="alert">
            {fieldErrors.firstName}
          </span>
        )}
        {!fieldErrors.firstName && formData.firstName && formData.firstName.length < 2 && (
          <small style={{ color: '#ff6b6b' }}>First name must be at least 2 characters</small>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="lastName">Last Name *</label>
        <input
          ref={lastNameRef}
          type="text"
          id="lastName"
          name="lastName"
          value={formData.lastName}
          onChange={handleChange}
          placeholder="Kumar"
          required
          maxLength={50}
          autoComplete="family-name"
          aria-invalid={!!fieldErrors.lastName}
          aria-describedby={fieldErrors.lastName ? 'lastName-error' : undefined}
          className={fieldErrors.lastName ? 'input-error' : ''}
        />
        {fieldErrors.lastName && (
          <span className="field-error" id="lastName-error" role="alert">
            {fieldErrors.lastName}
          </span>
        )}
        {!fieldErrors.lastName && formData.lastName && formData.lastName.length < 2 && (
          <small style={{ color: '#ff6b6b' }}>Last name must be at least 2 characters</small>
        )}
      </div>
    </div>
);

export default NameFields;
