import assert from 'node:assert/strict';
import test from 'node:test';
import { createCart } from '../src/miniapps/shared/createCart.ts';

const book = { id: 1, name: 'Книга', price: 500 };

test('stores with overlapping product IDs have independent carts and subscriptions', () => {
  const books = createCart();
  const clothes = createCart();
  let changes = 0;
  const unsubscribe = books.subscribeToCartUpdates(() => changes++);
  clothes.addToGlobalCart({ id: 1, name: 'Футболка', price: 900 });
  assert.equal(changes, 0);
  assert.deepEqual(books.getGlobalCart(), []);
  books.addToGlobalCart(book);
  assert.equal(changes, 1);
  unsubscribe();
  books.updateGlobalCartItem(book.id, 0);
  assert.equal(changes, 1);
  assert.deepEqual(books.getGlobalCart(), []);
  assert.equal(clothes.getGlobalCart()[0].name, 'Футболка');
});

test('updates preserve prior React snapshots, comments and selected options', () => {
  const cart = createCart();
  cart.addToGlobalCart(book, 'Подарок', [2]);
  const first = cart.getGlobalCart();
  assert.equal(first, cart.getGlobalCart());
  cart.addToGlobalCart(book);
  assert.equal(first[0].quantity, 1);
  assert.deepEqual(cart.getGlobalCart(), [{ ...first[0], quantity: 2 }]);
  cart.updateCartItemCommentWithAddons(book.id, '', []);
  assert.deepEqual(cart.getGlobalCart(), [{ ...first[0], quantity: 2, comment: '', selectedAddons: [] }]);
  assert.equal(first[0].comment, 'Подарок');
  assert.deepEqual(first[0].selectedAddons, [2]);
});
