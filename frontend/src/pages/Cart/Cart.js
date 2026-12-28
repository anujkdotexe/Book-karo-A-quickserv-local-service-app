import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useModal } from '../../components/Modal/Modal';
import { favoriteAPI } from '../../services/api';
import { useCartQuote, formatRupees } from '../../services/cartQuote';
import LoadingSpinner from '../../components/LoadingSpinner';
import './Cart.css';
import { MapPinIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react';

const Cart = () => {
  const { cartItems, loaded, removeFromCart, clearCart } = useCart();
  const modal = useModal();
  const navigate = useNavigate();
  const { quote, error: quoteError, refresh } = useCartQuote(cartItems);

  const handleRemove = async (cartItemId, serviceName) => {
    if (await removeFromCart(cartItemId)) {
      modal.success(`${serviceName} removed from cart`);
    } else {
      modal.error(`Failed to remove ${serviceName}. Please try again.`);
    }
  };

  const clearAll = async (successMessage) => {
    if (await clearCart()) {
      modal.success(successMessage);
    } else {
      modal.error('Failed to clear cart. Please try again.');
    }
  };

  const handleClearCart = () => {
    // Offer "Move to Favorites" option before clearing cart
    const count = cartItems.length;
    modal.confirm(
      `You have ${count} item(s) in your cart. What would you like to do?`,
      {
        title: 'Clear Cart',
        confirmText: 'Move to Favorites & Clear',
        cancelText: 'Just Clear Cart',
        alternateText: 'Keep Cart',
        onConfirm: async () => {
          // Save items as favorites before clearing
          try {
            for (const item of cartItems) {
              await favoriteAPI.addToFavorites(item.serviceId);
            }
          } catch (err) {
            modal.error('Failed to move items to favorites. Cart not cleared.');
            return;
          }
          await clearAll(`${count} item(s) moved to favorites and cart cleared`);
        },
        onCancel: () => clearAll('Cart cleared successfully')
      }
    );
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      modal.error('Your cart is empty');
      return;
    }
    // Navigate to multi-service booking page
    navigate('/cart/checkout');
  };

  if (!loaded && cartItems.length === 0) {
    return <LoadingSpinner message="Loading your cart..." fullScreen />;
  }

  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-cart-card">
            <ShoppingCartIcon size={48} />
            <h2>Your Cart is Empty</h2>
            <p>Add services to your cart to book multiple services at once</p>
            <div className="empty-cart-benefits">
              <h3>Why use the cart?</h3>
              <ul>
                <li>Book multiple services in one go</li>
                <li>Review all your services before booking</li>
                <li>Save time with batch bookings</li>
                <li>Easily manage and modify selections</li>
              </ul>
            </div>
            <Link to="/services" className="btn btn-primary btn-large">
              Browse Services
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
          <p>{cartItems.length} {cartItems.length === 1 ? 'service' : 'services'} in your cart</p>
          <button onClick={handleClearCart} className="btn btn-outline btn-clear">
            Clear Cart
          </button>
        </div>

        <div className="cart-content">
          <div className="cart-items">
            {cartItems.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p className="cart-item-description">{item.description}</p>
                  <div className="cart-item-details">
                    <span className="cart-item-category">{item.category}</span>
                    <span className="cart-item-location">
                      <MapPinIcon size={16} />
                      {item.city}, {item.state}
                    </span>
                    {item.vendor && (
                      <span className="cart-item-vendor">
                        By {item.vendor.firstName} {item.vendor.lastName}
                      </span>
                    )}
                  </div>
                </div>
                <div className="cart-item-actions">
                  <div className="cart-item-price">₹{item.price}</div>
                  <button 
                    onClick={() => handleRemove(item.id, item.name)}
                    className="btn btn-remove"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2Icon size={20} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="cart-summary-card">
              <h2>Order Summary</h2>
              <div className="cart-summary-row">
                <span>Subtotal ({cartItems.length} {cartItems.length === 1 ? 'service' : 'services'})</span>
                <span className="cart-summary-amount">{formatRupees(quote?.itemsTotal)}</span>
              </div>
              <div className="cart-summary-row">
                <span>Service Fee</span>
                <span className="cart-summary-amount">{formatRupees(quote?.serviceFee)}</span>
              </div>
              <div className="cart-summary-divider"></div>
              <div className="cart-summary-row cart-summary-total">
                <span>Total</span>
                <span className="cart-summary-amount">{formatRupees(quote?.totalAmount)}</span>
              </div>
              {quoteError && (
                <p className="error-message" role="alert">
                  {quoteError} <button type="button" onClick={refresh}>Retry</button>
                </p>
              )}
              <button onClick={handleCheckout} className="btn btn-primary btn-large btn-checkout">
                Proceed to Checkout
              </button>
              <Link to="/services" className="btn btn-outline btn-large">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
