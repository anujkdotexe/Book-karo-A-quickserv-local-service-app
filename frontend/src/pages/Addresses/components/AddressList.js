import React from 'react';
import { BriefcaseIcon, HouseIcon, MapPinIcon, TvIcon } from 'lucide-react';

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
          <HouseIcon size={48} />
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
                  <HouseIcon size={16} />
                )}
                {address.addressType === 'WORK' && (
                  <TvIcon size={16} />
                )}
                {address.addressType === 'OFFICE' && (
                  <BriefcaseIcon size={16} />
                )}
                {address.addressType === 'OTHER' && (
                  <MapPinIcon size={16} />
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
                  <MapPinIcon size={16} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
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
