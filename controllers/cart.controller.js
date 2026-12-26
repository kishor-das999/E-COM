import {
  addProductToCart,
  clearUserCart,
  getUserCart,
  removeProductFromCart,
  updateCartProductQuantity,
} from '../services/cart.service.js';

export async function getCart(request, response) {
  const cart = await getUserCart(request.user._id);
  response.status(200).json({ data: cart });
}

export async function addCartItem(request, response) {
  const { productId, quantity } = request.body;
  const cart = await addProductToCart(
    request.user._id,
    productId,
    quantity,
  );
  response.status(200).json({ data: cart });
}

export async function updateCartItem(request, response) {
  const cart = await updateCartProductQuantity(
    request.user._id,
    request.params.productId,
    request.body.quantity,
  );
  response.status(200).json({ data: cart });
}

export async function removeCartItem(request, response) {
  const cart = await removeProductFromCart(
    request.user._id,
    request.params.productId,
  );
  response.status(200).json({ data: cart });
}

export async function clearCart(request, response) {
  const cart = await clearUserCart(request.user._id);
  response.status(200).json({ data: cart });
}
