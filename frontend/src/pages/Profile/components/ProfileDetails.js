import React from 'react';

const ProfileDetails = ({
  copyToClipboard,
  fieldErrors,
  formData,
  handleCancelEdit,
  handleChange,
  handleSubmit,
  isEditing,
  profile,
  setFormData,
}) => (
    <>
      {isEditing ? (
        <form onSubmit={handleSubmit} className="profile-form" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                onBlur={(e) => {
                  setFormData(prev => ({ ...prev, firstName: e.target.value.trim() }));
                }}
                autoComplete="given-name"
                aria-required="true"
                aria-invalid={!!fieldErrors.firstName}
                aria-describedby={fieldErrors.firstName ? 'firstName-error' : undefined}
              />
              {fieldErrors.firstName && (
                <span className="field-error" id="firstName-error" role="alert">
                  {fieldErrors.firstName}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="lastName">Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                onBlur={(e) => {
                  setFormData(prev => ({ ...prev, lastName: e.target.value.trim() }));
                }}
                autoComplete="family-name"
                aria-required="true"
                aria-invalid={!!fieldErrors.lastName}
                aria-describedby={fieldErrors.lastName ? 'lastName-error' : undefined}
              />
              {fieldErrors.lastName && (
                <span className="field-error" id="lastName-error" role="alert">
                  {fieldErrors.lastName}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone Number *</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              onBlur={(e) => {
                setFormData(prev => ({ ...prev, phone: e.target.value.trim() }));
              }}
              autoComplete="tel"
              placeholder="+91 98765 43210"
              aria-required="true"
              aria-invalid={!!fieldErrors.phone}
              aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
            />
            {fieldErrors.phone && (
              <span className="field-error" id="phone-error" role="alert">
                {fieldErrors.phone}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              onBlur={(e) => {
                setFormData(prev => ({ ...prev, address: e.target.value.trim() }));
              }}
              autoComplete="address-line1"
              placeholder="Plot No. 123, Sector 45, Road Name"
              aria-invalid={!!fieldErrors.address}
              aria-describedby={fieldErrors.address ? 'address-error' : undefined}
            />
            {fieldErrors.address && (
              <span className="field-error" id="address-error" role="alert">
                {fieldErrors.address}
              </span>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                onBlur={(e) => {
                  setFormData(prev => ({ ...prev, city: e.target.value.trim() }));
                }}
                autoComplete="address-level2"
                placeholder="Mumbai"
                aria-invalid={!!fieldErrors.city}
                aria-describedby={fieldErrors.city ? 'city-error' : undefined}
              />
              {fieldErrors.city && (
                <span className="field-error" id="city-error" role="alert">
                  {fieldErrors.city}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="state">State</label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                onBlur={(e) => {
                  setFormData(prev => ({ ...prev, state: e.target.value.trim() }));
                }}
                autoComplete="address-level1"
                placeholder="Maharashtra"
                aria-invalid={!!fieldErrors.state}
                aria-describedby={fieldErrors.state ? 'state-error' : undefined}
              />
              {fieldErrors.state && (
                <span className="field-error" id="state-error" role="alert">
                  {fieldErrors.state}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="postalCode">Postal Code</label>
              <input
                type="text"
                id="postalCode"
                name="postalCode"
                value={formData.postalCode}
                onChange={handleChange}
                onBlur={(e) => {
                  setFormData(prev => ({ ...prev, postalCode: e.target.value.trim() }));
                }}
                autoComplete="postal-code"
                placeholder="400001"
                maxLength="6"
                aria-invalid={!!fieldErrors.postalCode}
                aria-describedby={fieldErrors.postalCode ? 'postalCode-error' : undefined}
              />
              {fieldErrors.postalCode && (
                <span className="field-error" id="postalCode-error" role="alert">
                  {fieldErrors.postalCode}
                </span>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
            <button type="button" className="btn btn-outline" onClick={handleCancelEdit}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="profile-info">
          <div className="info-card" role="region" aria-label="Personal Information">
            <div className="card-header">
              <h3>Personal Information</h3>
            </div>
            <div className="info-row">
              <span className="info-label">Name:</span>
              <span className="info-value">
                {profile?.firstName} {profile?.lastName}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Email:</span>
              <div className="info-value-with-action">
                <span className="info-value">{profile?.email}</span>
                <button 
                  className="copy-btn" 
                  onClick={() => copyToClipboard(profile?.email, 'Email')}
                  aria-label="Copy email to clipboard"
                  title="Copy email"
                >
                  <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                    <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="info-row">
              <span className="info-label">Phone:</span>
              <div className="info-value-with-action">
                <span className="info-value">{profile?.phone}</span>
                <button 
                  className="copy-btn" 
                  onClick={() => copyToClipboard(profile?.phone, 'Phone')}
                  aria-label="Copy phone to clipboard"
                  title="Copy phone"
                >
                  <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                    <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="section-separator"></div>

          <div className="info-card" role="region" aria-label="Address Information">
            <div className="card-header">
              <h3>Address Information</h3>
            </div>
            <div className="info-row">
              <span className="info-label">Street:</span>
              <span className="info-value">{profile?.address || 'Not provided'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">City:</span>
              <span className="info-value">{profile?.city || 'Not provided'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">State:</span>
              <span className="info-value">{profile?.state || 'Not provided'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Postal Code:</span>
              <span className="info-value">{profile?.postalCode || 'Not provided'}</span>
            </div>
          </div>
        </div>
      )}
    </>
);

export default ProfileDetails;
