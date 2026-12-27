import { useCallback, useEffect, useState } from 'react';
import { cartAPI } from './api';

// Server-side price of the cart. Refetched when the cart or coupon changes,
// and empty while loading so that stale amounts are never shown.
export const useCartQuote = (cartItems, couponCode) => {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  const cartKey = cartItems.map((item) => `${item.id}:${item.price}`).join(',');
  const key = `${cartKey}|${couponCode || ''}|${version}`;

  useEffect(() => {
    if (!cartKey) return undefined;
    let active = true;
    cartAPI.getQuote(couponCode)
      .then((response) => { if (active) setResult({ key, quote: response.data.data }); })
      .catch((err) => {
        if (active) {
          setResult({ key, error: err.response?.data?.message || 'Could not price your cart. Please try again.' });
        }
      });
    return () => { active = false; };
  }, [key, cartKey, couponCode]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const current = result.key === key ? result : {};

  return { quote: current.quote, error: current.error, refresh };
};

export const formatRupees = (amount) =>
  amount == null ? '…' : `₹${Number(amount).toLocaleString('en-IN')}`;
