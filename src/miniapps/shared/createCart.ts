import { useSyncExternalStore } from 'react';

interface Product {
  id: number;
  name: string;
  price: number;
  image?: string;
}

export interface CartItem extends Product {
  quantity: number;
  comment: string;
  selectedAddons: number[];
}

// Catalogs may use the same product IDs. Each store owns its own snapshots and listeners.
export function createCart() {
  let items: readonly CartItem[] = [];
  const listeners = new Set<() => void>();

  const getGlobalCart = () => items;
  const subscribeToCartUpdates = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };

  function useCart() {
    return useSyncExternalStore(subscribeToCartUpdates, getGlobalCart);
  }

  function publish(next: CartItem[]) {
    items = next;
    listeners.forEach(listener => listener());
  }

  function addToGlobalCart(product: Product, comment = '', selectedAddons: number[] = []) {
    const { id, name, price, image } = product;
    const existing = items.find(item => item.id === id);
    if (existing) {
      updateGlobalCartItem(id, existing.quantity + 1);
    } else {
      publish([...items, { id, name, price, image, quantity: 1, comment, selectedAddons }]);
    }
  }

  function removeFromGlobalCart(id: number) {
    publish(items.filter(item => item.id !== id));
  }

  function updateGlobalCartItem(id: number, quantity: number, comment?: string, selectedAddons?: number[]) {
    if (quantity <= 0) return removeFromGlobalCart(id);
    publish(items.map(item => item.id === id ? {
      ...item,
      quantity,
      comment: comment ?? item.comment,
      selectedAddons: selectedAddons ?? item.selectedAddons,
    } : item));
  }

  function updateCartItemCommentWithAddons(id: number, comment: string, selectedAddons?: number[]) {
    const item = items.find(item => item.id === id);
    if (item) updateGlobalCartItem(id, item.quantity, comment, selectedAddons);
  }

  return {
    useCart, getGlobalCart, subscribeToCartUpdates,
    addToGlobalCart, removeFromGlobalCart, updateGlobalCartItem, updateCartItemCommentWithAddons,
  };
}
