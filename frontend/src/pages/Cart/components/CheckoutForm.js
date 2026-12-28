import React from 'react';
import { CheckIcon } from 'lucide-react';

const CheckoutForm = ({
  addresses,
  addressesLoading,
  cartItems,
  commonBookingData,
  handleCheckout,
  handleInputChange,
  navigate,
}) => (
    <>
      {/* Booking Details Form */}
      <div className="booking-form-section">
        <div className="booking-form-card">
          <h2>Booking Details</h2>
          <p className="form-subtitle">These details will apply to all services in your cart</p>

          <form onSubmit={(e) => { e.preventDefault(); handleCheckout(); }}>
            <div className="form-group">
              <label htmlFor="addressId">
                Service Address <span className="required">*</span>
              </label>
              {addressesLoading ? (
                <p className="loading-text">Loading addresses...</p>
              ) : addresses.length === 0 ? (
                <div className="no-addresses-warning">
                  <p>You don't have any saved addresses.</p>
                  <button 
                    type="button"
                    className="btn btn-outline btn-small"
                    onClick={() => navigate('/addresses')}
                  >
                    Add Address
                  </button>
                </div>
              ) : (
                <>
                  <select
                    id="addressId"
                    name="addressId"
                    value={commonBookingData.addressId || ''}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">-- Select Address --</option>
                    {addresses.map(addr => {
                      // Check if address city matches all cart items
                      const addressCity = addr.city?.trim().toLowerCase();
                      const allServicesMatch = cartItems.every(item => {
                        const serviceCity = item.city?.trim().toLowerCase();
                        return !serviceCity || !addressCity || serviceCity === addressCity;
                      });

                      return (
                        <option key={addr.id} value={addr.id}>
                          {addr.label || 'Address'} - {addr.addressLine1}, {addr.city}, {addr.state} {addr.postalCode}
                          {addr.isDefault ? ' (Default)' : ''}
                          {allServicesMatch && <> <CheckIcon size={16} aria-label="All services match" /></>}
                        </option>
                      );
                    })}
                  </select>
                  <small className="form-help">
                    {(() => {
                      // Show unique cities from cart items
                      const serviceCities = [...new Set(cartItems.map(item => item.city).filter(Boolean))];
                      // Determine selected address city (normalized)
                      const selectedAddr = addresses.find(a => a.id === commonBookingData.addressId);
                      const selectedCity = selectedAddr?.city?.trim().toLowerCase();

                      // Check if all services match the selected address city
                      const servicesMatchSelected = selectedCity && cartItems.every(item => {
                        const svcCity = item.city?.trim().toLowerCase();
                        return !svcCity || svcCity === selectedCity;
                      });

                      if (serviceCities.length === 0) return null;

                      // If multiple service cities in cart, always show a warning
                      if (serviceCities.length > 1) {
                        return (
                          <span style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--navy-blue)' }}>
                            Services in cart are from multiple cities: <strong>{serviceCities.join(', ')}</strong>. Please remove services from other cities or split your checkout.
                          </span>
                        );
                      }

                      // Single city in cart - show message only when selected address does NOT match
                      if (!servicesMatchSelected) {
                        return (
                          <span style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--navy-blue)' }}>
                            Services in cart are from: <strong>{serviceCities[0]}</strong>. Select a matching address.
                          </span>
                        );
                      }

                      // If we reach here, selected address matches services - show nothing
                      return null;
                    })()}
                    <button 
                      type="button" 
                      className="link-button"
                      onClick={() => navigate('/addresses')}
                    >
                      Manage addresses
                    </button>
                  </small>
                </>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="bookingDate">
                Booking Date <span className="required">*</span>
              </label>
              <input
                type="date"
                id="bookingDate"
                name="bookingDate"
                value={commonBookingData.bookingDate}
                onChange={handleInputChange}
                min={new Date().toISOString().split('T')[0]}
                max={new Date(new Date().getFullYear() + 2, 11, 31).toISOString().split('T')[0]}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="bookingTime">
                Preferred Time <span className="required">*</span>
              </label>
              <input
                type="time"
                id="bookingTime"
                name="bookingTime"
                value={commonBookingData.bookingTime}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="notes">Additional Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={commonBookingData.notes}
                onChange={handleInputChange}
                placeholder="Any special requirements or instructions for the service providers..."
                rows="4"
                maxLength={500}
              />
              <small className="character-count">
                {commonBookingData.notes.length}/500 characters
              </small>
            </div>
          </form>
        </div>

        {/* Services Summary */}
        <div className="services-summary">
          <h3>Services to be booked ({cartItems.length})</h3>
          <div className="services-list">
            {cartItems.map(service => (
              <div key={service.id} className="service-summary-item">
                <div>
                  <h4>{service.name}</h4>
                  <p>{service.category} • {service.city}</p>
                </div>
                <span className="service-price">₹{service.price}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
);

export default CheckoutForm;
