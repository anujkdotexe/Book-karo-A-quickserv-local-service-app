import React from 'react';

const AddressList = ({
  addresses,
  handleDelete,
  handleEdit,
  handleSetDefault,
  setShowForm,
}) => (
    <div className="addresses-list">
      {addresses.length === 0 ? (
        <div className="empty-state-card">
          <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <h2>No Saved Addresses</h2>
          <p>Save your frequently used addresses to make service bookings faster and easier!</p>
          <div className="empty-state-benefits">
            <h3>Why save addresses?</h3>
            <ul>
              <li>Quick checkout for service bookings</li>
              <li>Save multiple locations (home, office, etc.)</li>
              <li>Set a default address for convenience</li>
              <li>Update or manage addresses anytime</li>
            </ul>
          </div>
          <button
            className="btn btn-primary btn-large"
            onClick={() => setShowForm(true)}
          >
            Add Your First Address
          </button>
        </div>
      ) : (
        addresses.map((address) => (
          <div key={address.id} className="address-card">
            <div className="address-header">
              <div className={`address-type-badge type-${address.addressType.toLowerCase()}`}>
                {address.addressType === 'HOME' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                )}
                {address.addressType === 'WORK' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect>
                    <polyline points="17 2 12 7 7 2"></polyline>
                  </svg>
                )}
                {address.addressType === 'OFFICE' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                  </svg>
                )}
                {address.addressType === 'OTHER' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                )}
                {address.addressType}
              </div>
              {address.isDefault && (
                <span className="default-badge">Default</span>
              )}
            </div>

            <div className="address-details">
              <p className="address-line">
                {address.houseNumber && `${address.houseNumber}, `}
                {address.buildingName || address.addressLine1 || 'Building not specified'}
              </p>
              {(address.street || address.addressLine2) && (
                <p className="address-line">
                  {address.street || address.addressLine2}
                </p>
              )}
              <p className="address-line">
                {address.area && `${address.area}, `}
                {address.city || 'City'}, {address.state || 'State'} - {address.postalCode || 'PIN'}
              </p>
              {address.landmark && (
                <p className="address-landmark">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }}>
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  {address.landmark}
                </p>
              )}
            </div>

            <div className="address-actions">
              {!address.isDefault && (
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => handleSetDefault(address.id)}
                >
                  Set as Default
                </button>
              )}
              <button
                className="btn btn-sm btn-outline"
                onClick={() => handleEdit(address)}
              >
                Edit
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(address.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
);

export default AddressList;
