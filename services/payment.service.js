import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { runMongoTransaction } from '../utils/runMongoTransaction.js';

const paymentTransitions = {
  pending: ['succeeded', 'failed', 'cancelled'],
  processing: ['succeeded', 'failed', 'cancelled'],
  succeeded: [],
  failed: [],
  cancelled: [],
  refunded: [],
};

function serializePayment(payment) {
  return {
    id: payment._id.toString(),
    orderId: payment.order._id.toString(),
    provider: payment.provider,
    isSimulation: payment.isSimulation,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
    paidAt: payment.paidAt || null,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

function serializePaymentDetails(payment) {
  const order = payment.order;

  return {
    payment: serializePayment(payment),
    order: {
      id: order._id.toString(),
      status: order.status,
      paymentStatus: order.paymentStatus || 'unpaid',
      total: order.total,
      currency: order.currency,
    },
  };
}

function userCanAccessOrder(order, currentUser) {
  return (
    currentUser.role === 'admin' ||
    order.user.toString() === currentUser._id.toString()
  );
}

async function loadPaymentDetails(paymentId, currentUser) {
  const payment = await Payment.findById(paymentId).populate({
    path: 'order',
    select: 'user status paymentStatus total currency',
  });

  if (!payment || !payment.order) {
    throw new ApiError(404, 'Payment not found.');
  }

  if (!userCanAccessOrder(payment.order, currentUser)) {
    throw new ApiError(404, 'Payment not found.');
  }

  return serializePaymentDetails(payment);
}

export async function createPaymentRecord(orderId, provider, currentUser) {
  const paymentId = await runMongoTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session);

    if (!order || !userCanAccessOrder(order, currentUser)) {
      throw new ApiError(404, 'Order not found.');
    }

    if (order.status === 'cancelled') {
      throw new ApiError(409, 'A cancelled order cannot have a new payment.');
    }

    const currentPaymentStatus = order.paymentStatus || 'unpaid';
    if (['pending', 'paid', 'simulated'].includes(currentPaymentStatus)) {
      throw new ApiError(409, 'This order already has a pending or completed payment.');
    }

    const activePayment = await Payment.findOne({
      order: order._id,
      status: { $in: ['pending', 'processing'] },
    }).session(session);

    if (activePayment) {
      throw new ApiError(409, 'This order already has a pending payment.');
    }

    const orderUpdate = await Order.updateOne(
      {
        _id: order._id,
        $or: [
          { paymentStatus: { $in: ['unpaid', 'failed', 'cancelled'] } },
          { paymentStatus: { $exists: false } },
        ],
      },
      { $set: { paymentStatus: 'pending' } },
      { session },
    );

    if (orderUpdate.matchedCount !== 1) {
      throw new ApiError(409, 'The order payment status changed. Please retry.');
    }

    const payment = new Payment({
      order: order._id,
      provider,
      isSimulation: provider === 'simulated',
      amount: order.total,
      currency: order.currency,
      status: 'pending',
    });

    await payment.save({ session });
    return payment._id;
  });

  return loadPaymentDetails(paymentId, currentUser);
}

export async function getPaymentDetails(paymentId, currentUser) {
  return loadPaymentDetails(paymentId, currentUser);
}

async function updatePaymentStatus(paymentId, status, allowSimulation) {
  await runMongoTransaction(async (session) => {
    const payment = await Payment.findById(paymentId).session(session);

    if (!payment) {
      throw new ApiError(404, 'Payment not found.');
    }

    const order = await Order.findById(payment.order).session(session);

    if (!order) {
      throw new ApiError(404, 'Related order not found.');
    }

    if (status === 'succeeded' && payment.isSimulation && !allowSimulation) {
      throw new ApiError(
        409,
        'Use the explicit simulation endpoint; this is not a real payment.',
      );
    }

    if (payment.status === status) {
      return;
    }

    if (!paymentTransitions[payment.status]?.includes(status)) {
      throw new ApiError(
        409,
        `Payment cannot transition from "${payment.status}" to "${status}".`,
      );
    }

    if (status === 'succeeded') {
      if (payment.provider === 'cash_on_delivery' && order.status !== 'delivered') {
        throw new ApiError(
          409,
          'Cash on delivery can be marked successful only after the order is delivered and cash is collected.',
        );
      }

      if (payment.provider !== 'cash_on_delivery' && !payment.isSimulation) {
        throw new ApiError(
          409,
          'This provider has no real payment integration configured.',
        );
      }

      payment.paidAt = new Date();
      order.paymentStatus = payment.isSimulation ? 'simulated' : 'paid';
    } else {
      order.paymentStatus = status === 'failed' ? 'failed' : 'cancelled';
    }

    payment.status = status;
    await payment.save({ session });
    await order.save({ session });
  });
}

export async function setPaymentStatus(paymentId, status, currentUser) {
  await updatePaymentStatus(paymentId, status, false);
  return loadPaymentDetails(paymentId, currentUser);
}

export async function simulatePaymentSuccess(paymentId, currentUser) {
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new ApiError(404, 'Payment not found.');
  }

  if (payment.provider !== 'simulated' || !payment.isSimulation) {
    throw new ApiError(
      409,
      'Only a simulated payment record can use this endpoint.',
    );
  }

  await updatePaymentStatus(paymentId, 'succeeded', true);
  return loadPaymentDetails(paymentId, currentUser);
}
