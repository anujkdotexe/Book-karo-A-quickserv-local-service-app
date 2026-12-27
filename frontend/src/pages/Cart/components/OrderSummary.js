import React from 'react';
import { formatRupees } from '../../../services/cartQuote';

const OrderSummary = ({
  appliedCode,
  cartItems,
  couponCode,
  couponError,
  couponLoading,
  handleCheckout,
  loading,
  navigate,
  quote,
  quoteError,
  refresh,
  removeCoupon,
  setCouponCode,
  total,
  validateCoupon,
}) => (
    <>
      {/* Order Summary */}
      <div className="checkout-summary">
        <div className="checkout-summary-card">
          <h2>Order Summary</h2>

          {/* Service Items Details */}
          <div className="summary-services-list">
            {cartItems.map((item) => (
              <div key={item.id} className="summary-service-item">
                <div className="summary-service-info">
                  <div className="summary-service-name">{item.name}</div>
                  <div className="summary-service-meta">
                    <span className="summary-service-vendor">by {item.vendor?.businessName || item.vendor?.firstName || 'Vendor'}</span>
                    <span className="summary-service-location">📍 {item.city}</span>
                  </div>
                </div>
                <div className="summary-service-price">₹{item.price}</div>
              </div>
            ))}
          </div>

          <div className="summary-divider"></div>

          <div className="summary-row">
            <span>Subtotal ({cartItems.length} {cartItems.length === 1 ? 'service' : 'services'})</span>
            <span className="summary-amount">{formatRupees(quote?.itemsTotal)}</span>
          </div>

          <div className="summary-row">
            <span>Service Fee</span>
            <span className="summary-amount">{formatRupees(quote?.serviceFee)}</span>
          </div>

          {appliedCode && (
            <div className="summary-row summary-discount">
              <span>
                Discount ({appliedCode})
                <button 
                  className="remove-coupon-btn" 
                  onClick={removeCoupon}
                  title="Remove coupon"
                >
                  ✕
                </button>
              </span>
              <span className="summary-amount discount-amount">-{formatRupees(quote?.discountAmount)}</span>
            </div>
          )}

          {!appliedCode && (
            <div className="coupon-section">
              <div className="coupon-input-group">
                <input
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  onKeyPress={(e) => e.key === 'Enter' && validateCoupon()}
                  disabled={couponLoading}
                  className={couponError ? 'error' : ''}
                />
                <button
                  type="button"
                  className="btn-apply-coupon"
                  onClick={validateCoupon}
                  disabled={couponLoading || !couponCode.trim()}
                >
                  {couponLoading ? 'Checking...' : 'Apply'}
                </button>
              </div>
              {couponError && <div className="coupon-error">{couponError}</div>}
            </div>
          )}

          <div className="summary-divider"></div>

          <div className="summary-row summary-total">
            <span>Total Amount</span>
            <span className="summary-amount">{total}</span>
          </div>

          {quoteError && !appliedCode && (
            <p className="coupon-error" role="alert">
              {quoteError} <button type="button" onClick={refresh}>Retry</button>
            </p>
          )}

          <button
            type="button"
            className="btn btn-primary btn-large btn-checkout"
            onClick={handleCheckout}
            disabled={loading || !quote}
          >
            {loading ? 'Processing...' : `Confirm Booking (${total})`}
          </button>

          <button
            type="button"
            className="btn btn-outline btn-large btn-back-to-cart"
            onClick={() => navigate('/cart')}
            disabled={loading}
          >
            Back to Cart
          </button>

          <div className="checkout-info">
            <p>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              Your bookings are confirmed as soon as checkout succeeds.
            </p>
          </div>
        </div>
      </div>
    </>
);

export default OrderSummary;
