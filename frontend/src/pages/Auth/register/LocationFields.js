import React from 'react';

const LocationFields = ({
  cityRef,
  fieldErrors,
  formData,
  handleChange,
  postalCodeRef,
  stateRef,
}) => (
    <div className="form-row">
      <div className="form-group">
        <label htmlFor="city">City</label>
        <input
          ref={cityRef}
          type="text"
          id="city"
          name="city"
          value={formData.city}
          onChange={handleChange}
          placeholder="Mumbai"
          maxLength={50}
          autoComplete="address-level2"
          aria-invalid={!!fieldErrors.city}
          aria-describedby={fieldErrors.city ? 'city-error' : undefined}
          className={fieldErrors.city ? 'input-error' : ''}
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
          ref={stateRef}
          type="text"
          id="state"
          name="state"
          value={formData.state}
          onChange={handleChange}
          placeholder="Maharashtra"
          maxLength={50}
          autoComplete="address-level1"
          aria-invalid={!!fieldErrors.state}
          aria-describedby={fieldErrors.state ? 'state-error' : undefined}
          className={fieldErrors.state ? 'input-error' : ''}
        />
        {fieldErrors.state && (
          <span className="field-error" id="state-error" role="alert">
            {fieldErrors.state}
          </span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="postalCode">PIN Code</label>
        <input
          ref={postalCodeRef}
          type="text"
          id="postalCode"
          name="postalCode"
          value={formData.postalCode}
          onChange={handleChange}
          placeholder="400001"
          maxLength={6}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="postal-code"
          aria-invalid={!!fieldErrors.postalCode}
          aria-describedby={fieldErrors.postalCode ? 'postalCode-error' : undefined}
          className={fieldErrors.postalCode ? 'input-error' : ''}
        />
        {fieldErrors.postalCode && (
          <span className="field-error" id="postalCode-error" role="alert">
            {fieldErrors.postalCode}
          </span>
        )}
      </div>
    </div>
);

export default LocationFields;
