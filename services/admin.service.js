import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegExp } from '../utils/escapeRegExp.js';
import { runMongoTransaction } from '../utils/runMongoTransaction.js';

const orderStatuses = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

function serializeAdminUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listUsers(filters) {
  const { page, limit, search, role, isActive } = filters;
  const query = {};

  if (role) {
    query.role = role;
  }

  if (isActive !== undefined) {
    query.isActive = isActive;
  }

  if (search) {
    const safeSearch = escapeRegExp(search);
    query.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select('name email role isActive createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(query),
  ]);

  return {
    data: users.map(serializeAdminUser),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUserDetails(userId) {
  const user = await User.findById(userId).select(
    'name email role isActive createdAt updatedAt',
  );

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return serializeAdminUser(user);
}

export async function updateUserRole(userId, role, adminId) {
  return runMongoTransaction(async (session) => {
    const user = await User.findById(userId).session(session);

    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    if (user._id.equals(adminId) && role !== 'admin') {
      throw new ApiError(409, 'You cannot remove your own admin role.');
    }

    if (user.isActive && user.role === 'admin' && role !== 'admin') {
      const activeAdminCount = await User.countDocuments({
        role: 'admin',
        isActive: true,
      }).session(session);

      if (activeAdminCount <= 1) {
        throw new ApiError(409, 'The last active admin cannot be demoted.');
      }
    }

    user.role = role;
    await user.save({ session });
    return serializeAdminUser(user);
  });
}

export async function deactivateUser(userId, adminId) {
  return runMongoTransaction(async (session) => {
    const user = await User.findById(userId).session(session);

    if (!user || !user.isActive) {
      throw new ApiError(404, 'Active user not found.');
    }

    if (user._id.equals(adminId)) {
      throw new ApiError(409, 'You cannot deactivate your own admin account.');
    }

    if (user.role === 'admin') {
      const activeAdminCount = await User.countDocuments({
        role: 'admin',
        isActive: true,
      }).session(session);

      if (activeAdminCount <= 1) {
        throw new ApiError(409, 'The last active admin cannot be deactivated.');
      }
    }

    user.isActive = false;
    await user.save({ session });
    return serializeAdminUser(user);
  });
}

export async function getProductTotals() {
  const [total, active] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
  ]);

  return {
    total,
    active,
    inactive: total - active,
  };
}

export async function getOrderTotals() {
  const [total, groupedStatuses] = await Promise.all([
    Order.countDocuments(),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const byStatus = Object.fromEntries(orderStatuses.map((status) => [status, 0]));
  for (const group of groupedStatuses) {
    byStatus[group._id] = group.count;
  }

  return { total, byStatus };
}

export async function getUserTotals() {
  const [total, active] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
  ]);

  return {
    total,
    active,
    inactive: total - active,
  };
}

export async function getCompletedPaidRevenue() {
  const groupedRevenue = await Order.aggregate([
    {
      $match: {
        status: 'delivered',
        paymentStatus: 'paid',
      },
    },
    {
      $group: {
        _id: '$currency',
        revenue: { $sum: '$total' },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const revenueByCurrency = groupedRevenue.map((group) => ({
    currency: group._id,
    revenue: Math.round((group.revenue + Number.EPSILON) * 100) / 100,
    orderCount: group.orderCount,
  }));

  return {
    completedAndPaidOrderCount: revenueByCurrency.reduce(
      (total, group) => total + group.orderCount,
      0,
    ),
    revenueByCurrency,
  };
}

export async function getDashboardStatistics() {
  const [products, orders, users, revenue] = await Promise.all([
    getProductTotals(),
    getOrderTotals(),
    getUserTotals(),
    getCompletedPaidRevenue(),
  ]);

  return { products, orders, users, revenue };
}
