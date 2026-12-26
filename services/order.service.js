import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { runMongoTransaction } from '../utils/runMongoTransaction.js';

const orderTransitions = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

function roundMoney(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

async function restoreOrderInventory(order, session) {
  for (const item of order.items) {
    const result = await Product.updateOne(
      { _id: item.product },
      { $inc: { stock: item.quantity } },
      { session },
    );

    if (result.matchedCount !== 1) {
      throw new ApiError(
        409,
        'Inventory could not be restored because an order product is missing.',
      );
    }
  }
}

function buildOrderListQuery({ page, limit, status }, userId) {
  const query = {};

  if (userId) {
    query.user = userId;
  }

  if (status) {
    query.status = status;
  }

  return { query, skip: (page - 1) * limit, page, limit };
}

async function listOrders(filters, userId) {
  const { query, skip, page, limit } = buildOrderListQuery(filters, userId);
  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(query),
  ]);

  return {
    data: orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function createOrderFromCart(userId, shippingAddress) {
  const createdOrder = await runMongoTransaction(async (session) => {
    const cart = await Cart.findOne({ user: userId }).session(session);

    if (!cart || cart.items.length === 0) {
      throw new ApiError(409, 'Your cart is empty.');
    }

    const orderItems = [];
    let currency;

    for (const cartItem of cart.items) {
      const product = await Product.findOne({
        _id: cartItem.product,
        isActive: true,
      }).session(session);

      if (!product) {
        throw new ApiError(
          409,
          'A cart product is no longer available. Review your cart and try again.',
        );
      }

      if (product.stock < cartItem.quantity) {
        throw new ApiError(
          409,
          `Insufficient stock for "${product.name}". Review your cart and try again.`,
        );
      }

      if (currency && currency !== product.currency) {
        throw new ApiError(
          409,
          'All products in an order must use the same currency.',
        );
      }
      currency = product.currency;

      const inventoryUpdate = await Product.updateOne(
        {
          _id: product._id,
          isActive: true,
          stock: { $gte: cartItem.quantity },
        },
        { $inc: { stock: -cartItem.quantity } },
        { session },
      );

      if (inventoryUpdate.modifiedCount !== 1) {
        throw new ApiError(
          409,
          `Stock changed for "${product.name}". Review your cart and try again.`,
        );
      }

      orderItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.price,
        quantity: cartItem.quantity,
      });
    }

    const subtotal = roundMoney(
      orderItems.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      ),
    );

    const [order] = await Order.create(
      [
        {
          user: userId,
          items: orderItems,
          shippingAddress,
          subtotal,
          tax: 0,
          shippingCost: 0,
          total: subtotal,
          currency,
          status: 'pending',
          paymentStatus: 'unpaid',
        },
      ],
      { session },
    );

    cart.items = [];
    await cart.save({ session });
    return order;
  });

  return Order.findById(createdOrder._id).populate('user', 'name email');
}

export async function getMyOrders(userId, filters) {
  return listOrders(filters, userId);
}

export async function getAllOrders(filters) {
  return listOrders(filters);
}

export async function getOrderById(orderId, currentUser) {
  const query = { _id: orderId };

  if (currentUser.role !== 'admin') {
    query.user = currentUser._id;
  }

  const order = await Order.findOne(query).populate('user', 'name email');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  return order;
}

async function changeOrderStatus(orderId, status, userId) {
  const changedOrder = await runMongoTransaction(async (session) => {
    const query = { _id: orderId };
    if (userId) {
      query.user = userId;
    }

    const order = await Order.findOne(query).session(session);

    if (!order) {
      throw new ApiError(404, 'Order not found.');
    }

    if (order.status === status) {
      return order;
    }

    if (!orderTransitions[order.status].includes(status)) {
      throw new ApiError(
        409,
        `Order cannot transition from "${order.status}" to "${status}".`,
      );
    }

    if (userId && status !== 'cancelled') {
      throw new ApiError(403, 'Customers can only cancel their own orders.');
    }

    if (userId && order.status !== 'pending') {
      throw new ApiError(
        409,
        'Customers may cancel an order only while it is pending.',
      );
    }

    if (status === 'cancelled') {
      if (order.paymentStatus === 'paid') {
        throw new ApiError(
          409,
          'Paid orders cannot be cancelled until a refund workflow is available.',
        );
      }

      await restoreOrderInventory(order, session);
      await Payment.updateMany(
        {
          order: order._id,
          status: { $in: ['pending', 'processing'] },
        },
        { $set: { status: 'cancelled' } },
        { session },
      );
      order.paymentStatus = 'cancelled';
      order.cancelledAt = new Date();
    }

    order.status = status;
    await order.save({ session });
    return order;
  });

  return Order.findById(changedOrder._id).populate('user', 'name email');
}

export async function updateOrderStatus(orderId, status) {
  return changeOrderStatus(orderId, status);
}

export async function cancelMyOrder(orderId, userId) {
  return changeOrderStatus(orderId, 'cancelled', userId);
}
