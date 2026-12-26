import {
  cancelMyOrder,
  createOrderFromCart,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
} from '../services/order.service.js';

export async function createOrder(request, response) {
  const order = await createOrderFromCart(
    request.user._id,
    request.body.shippingAddress,
  );
  response.status(201).json({ data: order });
}

export async function listMyOrders(request, response) {
  const result = await getMyOrders(
    request.user._id,
    request.validatedQuery,
  );
  response.status(200).json(result);
}

export async function listAllOrders(request, response) {
  const result = await getAllOrders(request.validatedQuery);
  response.status(200).json(result);
}

export async function getOrder(request, response) {
  const order = await getOrderById(request.params.orderId, request.user);
  response.status(200).json({ data: order });
}

export async function changeOrderStatus(request, response) {
  const order = await updateOrderStatus(
    request.params.orderId,
    request.body.status,
  );
  response.status(200).json({ data: order });
}

export async function cancelOrder(request, response) {
  const order = await cancelMyOrder(
    request.params.orderId,
    request.user._id,
  );
  response.status(200).json({ data: order });
}
