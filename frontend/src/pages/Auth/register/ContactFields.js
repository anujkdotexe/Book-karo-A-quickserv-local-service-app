import React from 'react';

const ContactFields = ({
  addressRef,
  fieldErrors,
  formData,
  handleChange,
  phoneRef,
  validFields,
}) => (
    <>
      <div className="form-group">
        <label htmlFor="phone">
          Phone Number * 
          <span style={{ fontWeight: 'normal', color: '#666', marginLeft: '8px' }}>
            (India +91)
          </span>
        </label>
        <div className="input-with-validation">
          <input
            ref={phoneRef}
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="9876543210"
            maxLength={10}
            required
            autoComplete="tel"
            inputMode="numeric"
            pattern="[0-9-]*"
            aria-invalid={!!fieldErrors.phone}
            aria-describedby={fieldErrors.phone ? 'phone-error' : 'phone-help'}
            className={fieldErrors.phone ? 'input-error' : ''}
          />
          {validFields.phone === true && (
            <span className="validation-check" aria-label="Valid phone number"></span>
          )}
          {validFields.phone === false && (
            <span className="validation-error" aria-label="Invalid phone number"></span>
          )}
        </div>
        {fieldErrors.phone && (
          <span className="field-error" id="phone-error" role="alert">
            {fieldErrors.phone}
          </span>
        )}
        {!fieldErrors.phone && formData.phone && formData.phone.length < 10 && (
          <small id="phone-help" style={{ color: '#ff6b6b' }}>
            {formData.phone.length}/10 digits - Need {10 - formData.phone.length} more
          </small>
        )}
        {!fieldErrors.phone && (!formData.phone || formData.phone.length === 0) && (
          <small id="phone-help">10-digit mobile number starting with 6, 7, 8, or 9</small>
        )}
        {!fieldErrors.phone && formData.phone && formData.phone.length === 10 && validFields.phone === false && (
          <small id="phone-help" style={{ color: '#ff6b6b' }}>
            Must start with 6, 7, 8, or 9
          </small>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="address">Address</label>
        <input
          ref={addressRef}
          type="text"
          id="address"
          name="address"
          value={formData.address}
          onChange={handleChange}
          placeholder="Plot No. 123, Sector 45"
          maxLength={100}
          autoComplete="street-address"
          aria-invalid={!!fieldErrors.address}
          aria-describedby={fieldErrors.address ? 'address-error' : undefined}
          className={fieldErrors.address ? 'input-error' : ''}
        />
        {fieldErrors.address && (
          <span className="field-error" id="address-error" role="alert">
            {fieldErrors.address}
          </span>
        )}
      </div>
    </>
);

export default ContactFields;
