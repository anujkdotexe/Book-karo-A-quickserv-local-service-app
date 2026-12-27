import React from 'react';

const AddressForm = ({
  editingAddress,
  fieldErrors,
  formData,
  handleCancel,
  handleInputChange,
  handleSubmit,
  showForm,
}) => (
    <>
      {showForm && (
        <div className="address-form-card">
          <h2>{editingAddress ? 'Edit Address' : 'Add New Address'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Address Type *</label>
                <select
                  name="addressType"
                  value={formData.addressType}
                  onChange={handleInputChange}
                  required
                >
                  <option value="HOME">Home</option>
                  <option value="WORK">Work</option>
                  <option value="OFFICE">Office</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>House/Flat Number *</label>
              <input
                type="text"
                name="houseNumber"
                value={formData.houseNumber}
                onChange={handleInputChange}
                placeholder="A-101, House #45"
                aria-invalid={!!fieldErrors.houseNumber}
                aria-describedby={fieldErrors.houseNumber ? 'houseNumber-error' : undefined}
              />
              {fieldErrors.houseNumber && (
                <span className="field-error" id="houseNumber-error" role="alert">
                  {fieldErrors.houseNumber}
                </span>
              )}
            </div>

            <div className="form-group">
              <label>Building/Society Name *</label>
              <input
                type="text"
                name="buildingName"
                value={formData.buildingName}
                onChange={handleInputChange}
                placeholder="Sunshine Apartments, Green Villa"
                aria-invalid={!!fieldErrors.buildingName}
                aria-describedby={fieldErrors.buildingName ? 'buildingName-error' : undefined}
              />
              {fieldErrors.buildingName && (
                <span className="field-error" id="buildingName-error" role="alert">
                  {fieldErrors.buildingName}
                </span>
              )}
            </div>

            <div className="form-group">
              <label>Street/Road Name</label>
              <input
                type="text"
                name="street"
                value={formData.street}
                onChange={handleInputChange}
                placeholder="MG Road, Park Street"
              />
            </div>

            <div className="form-group">
              <label>Area/Locality *</label>
              <input
                type="text"
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                placeholder="Andheri West, Koramangala"
                aria-invalid={!!fieldErrors.area}
                aria-describedby={fieldErrors.area ? 'area-error' : undefined}
              />
              {fieldErrors.area && (
                <span className="field-error" id="area-error" role="alert">
                  {fieldErrors.area}
                </span>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>City *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="Mumbai"
                  autoComplete="address-level2"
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
                <label>State *</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="Maharashtra"
                  autoComplete="address-level1"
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
                <label>Pincode *</label>
                <input
                  type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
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

            <div className="form-group">
              <label>Landmark</label>
              <input
                type="text"
                name="landmark"
                value={formData.landmark}
                onChange={handleInputChange}
                placeholder="Nearby landmark (optional)"
              />
            </div>

            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={formData.isDefault}
                  onChange={handleInputChange}
                />
                Set as default address
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingAddress ? 'Update Address' : 'Save Address'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </>
);

export default AddressForm;
