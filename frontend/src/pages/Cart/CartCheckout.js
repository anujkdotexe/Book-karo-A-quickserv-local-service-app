import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useModal } from '../../components/Modal/Modal';
import { addressAPI } from '../../services/api';
import { cartAPI } from '../../services/api';
import { useCartQuote, formatRupees } from '../../services/cartQuote';
import LoadingSpinner from '../../components/LoadingSpinner';
import './CartCheckout.css';
import CheckoutForm from './components/CheckoutForm';
import OrderSummary from './components/OrderSummary';

/**
 * Multi-Service Checkout Component
 * Allows booking multiple services from cart in one transaction
 */
const CartCheckout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, loaded } = useCart();
  const modal = useModal();

  // Restore state from location if returning from payment page
  const savedState = location.state;

  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [commonBookingData, setCommonBookingData] = useState(
    savedState?.bookingData || {
      addressId: null,
      bookingDate: '',
      bookingTime: '',
      notes: ''
    }
  );

  const [couponCode, setCouponCode] = useState(savedState?.couponCode || '');
  const [appliedCode, setAppliedCode] = useState(savedState?.couponCode || null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState(null);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { quote, error: quoteError, refresh } = useCartQuote(cartItems, appliedCode);

  // A coupon can stop applying when the cart changes
  useEffect(() => {
    if (appliedCode && quoteError) {
      setCouponError(quoteError);
      setAppliedCode(null);
    }
  }, [appliedCode, quoteError]);

  // Redirect if cart is empty
  useEffect(() => {
    if (loaded && cartItems.length === 0) {
      modal.error('Your cart is empty. Please add services first.');
      navigate('/services');
    }
  }, [loaded, cartItems, navigate, modal]);

  // Fetch user addresses (extracted so it can be re-used)
  const fetchAddresses = async () => {
    try {
      setAddressesLoading(true);
      const response = await addressAPI.getUserAddresses();
      const addressData = response.data.data || [];
      setAddresses(addressData);

      // Auto-select default address if available
      const defaultAddr = addressData.find(addr => addr.isDefault);
      if (defaultAddr) {
        setCommonBookingData(prev => ({
          ...prev,
          addressId: defaultAddr.id
        }));
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Failed to load addresses. Please try refreshing the page.';
      modal.error(errorMsg);
    } finally {
      setAddressesLoading(false);
    }
  };

  // Fetch addresses on mount and when window regains focus (covers returning from address edit)
  useEffect(() => {
    fetchAddresses();

    const handleFocus = () => {
      fetchAddresses();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [modal]);

  // Track unsaved changes
  useEffect(() => {
    const hasData = commonBookingData.bookingDate || 
                    commonBookingData.bookingTime || 
                    commonBookingData.notes;
    setHasUnsavedChanges(hasData);
  }, [commonBookingData]);

  // Warn on page leave with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved booking details. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Convert addressId to number, or null if empty
    const processedValue = name === 'addressId' 
      ? (value === '' ? null : Number(value))
      : value;
    
    setCommonBookingData(prev => ({
      ...prev,
      [name]: processedValue
    }));
  };

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code');
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      const response = await cartAPI.getQuote(couponCode.trim().toUpperCase());
      const priced = response.data.data;
      setAppliedCode(priced.couponCode);
      modal.success(`Coupon applied! You save ${formatRupees(priced.discountAmount)}`);
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Invalid coupon code';
      setCouponError(errorMsg);
      setAppliedCode(null);
      modal.error(errorMsg);
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setAppliedCode(null);
    setCouponError(null);
    modal.info('Coupon removed');
  };

  const validateForm = () => {
    if (!commonBookingData.addressId) {
      modal.error('Please select a service address');
      return false;
    }

    // Validate selected address city matches all cart items
    const selectedAddress = addresses.find(addr => addr.id === commonBookingData.addressId);
    if (selectedAddress) {
      const addressCity = selectedAddress.city?.trim().toLowerCase();
      const mismatchedServices = cartItems.filter(item => {
        const serviceCity = item.city?.trim().toLowerCase();
        return serviceCity && addressCity && serviceCity !== addressCity;
      });

      if (mismatchedServices.length > 0) {
        const serviceNames = mismatchedServices.map(s => s.serviceName || s.name).join(', ');
        modal.error(
          `City mismatch detected! Your selected address is in ${selectedAddress.city}, but the following services are in different cities: ${serviceNames}. ` +
          `Please either select an address in the service city or remove these services from your cart.`
        );
        return false;
      }
    }

    // Strict date validation with trimming
    const dateValue = commonBookingData.bookingDate?.trim();
    if (!dateValue || dateValue === '') {
      modal.error('Please select a booking date');
      return false;
    }

    if (!commonBookingData.bookingTime) {
      modal.error('Please select a booking time');
      return false;
    }

    // Validate date is not in the past
    try {
      const selectedDate = new Date(dateValue);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Check if date is valid
      if (isNaN(selectedDate.getTime())) {
        modal.error('Please select a valid booking date');
        return false;
      }

      if (selectedDate < today) {
        modal.error('Booking date cannot be in the past');
        return false;
      }
    } catch (error) {
      modal.error('Invalid date format. Please select a date from the calendar.');
      return false;
    }

    return true;
  };

  const handleCheckout = async () => {
    if (!validateForm()) return;

    // Prevent double submission
    if (loading) return;

    setLoading(true);

    try {
      // Navigate to payment page with cart data and booking details
      // Payment page will handle creating bookings after successful payment
      navigate('/payment/cart', {
        state: {
          cartItems: cartItems,
          bookingData: commonBookingData,
          couponCode: appliedCode
        }
      });
      
      setHasUnsavedChanges(false);
    } catch (error) {
      modal.error('Failed to proceed to payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!loaded && cartItems.length === 0) {
    return <LoadingSpinner message="Loading your cart..." fullScreen />;
  }

  const total = formatRupees(quote?.totalAmount);

  return (
    <div className="checkout-page container">
      <div className="checkout-header">
        <h1>Checkout</h1>
        <p>Complete your booking for {cartItems.length} service(s)</p>
      </div>

      <div className="checkout-content">
        <CheckoutForm
          addresses={addresses}
          addressesLoading={addressesLoading}
          cartItems={cartItems}
          commonBookingData={commonBookingData}
          handleCheckout={handleCheckout}
          handleInputChange={handleInputChange}
          navigate={navigate}
        />

        <OrderSummary
          appliedCode={appliedCode}
          cartItems={cartItems}
          couponCode={couponCode}
          couponError={couponError}
          couponLoading={couponLoading}
          handleCheckout={handleCheckout}
          loading={loading}
          navigate={navigate}
          quote={quote}
          quoteError={quoteError}
          refresh={refresh}
          removeCoupon={removeCoupon}
          setCouponCode={setCouponCode}
          total={total}
          validateCoupon={validateCoupon}
        />
      </div>
    </div>
  );
};

export default CartCheckout;
