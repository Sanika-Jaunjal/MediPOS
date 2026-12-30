import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { quickmedApi } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  pharmacyId: null,
  pharmacyName: null,
  pharmacyCode: null,
  pharmacyAddress: null,
  items: [],
  totalItems: 0,
  requiresPrescription: false,
  subtotal: 0,
  gstAmount: 0,
  deliveryFee: 0,
  totalAmount: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const res = await quickmedApi.getCart();
      const next = res?.data || EMPTY_CART;
      setCart(next);
      return next;
    } catch {
      return EMPTY_CART;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (medicineId, quantity = 1, clearExistingCart = false) => {
    const res = await quickmedApi.addToCart({ medicineId, quantity, clearExistingCart });
    if (res?.data) setCart(res.data);
    return res?.data;
  };

  const updateItem = async (itemId, quantity) => {
    const res = await quickmedApi.updateCartItem(itemId, quantity);
    if (res?.data) setCart(res.data);
    return res?.data;
  };

  const removeItem = async (itemId) => {
    const res = await quickmedApi.removeCartItem(itemId);
    if (res?.data) setCart(res.data);
    return res?.data;
  };

  const clearCart = async () => {
    const res = await quickmedApi.clearCart();
    setCart(res?.data || EMPTY_CART);
    return res?.data || EMPTY_CART;
  };

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addItem, updateItem, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
