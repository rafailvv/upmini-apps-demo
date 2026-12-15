import { createCart } from '../../shared/createCart';

export type { CartItem } from '../../shared/createCart';
export const {
  useCart, getGlobalCart, subscribeToCartUpdates,
  addToGlobalCart, removeFromGlobalCart, updateGlobalCartItem, updateCartItemCommentWithAddons,
} = createCart();
