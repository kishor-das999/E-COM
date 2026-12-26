import {
  deactivateUser,
  getCompletedPaidRevenue,
  getDashboardStatistics,
  getOrderTotals,
  getProductTotals,
  getUserDetails,
  getUserTotals,
  listUsers,
  updateUserRole,
} from '../services/admin.service.js';

export async function listUsersHandler(request, response) {
  const result = await listUsers(request.validatedQuery);
  response.status(200).json(result);
}

export async function getUserHandler(request, response) {
  const user = await getUserDetails(request.params.userId);
  response.status(200).json({ data: user });
}

export async function updateUserRoleHandler(request, response) {
  const user = await updateUserRole(
    request.params.userId,
    request.body.role,
    request.user._id,
  );
  response.status(200).json({ data: user });
}

export async function deactivateUserHandler(request, response) {
  const user = await deactivateUser(
    request.params.userId,
    request.user._id,
  );
  response.status(200).json({
    message: 'User deactivated successfully.',
    data: user,
  });
}

export async function getDashboardStatsHandler(_request, response) {
  const statistics = await getDashboardStatistics();
  response.status(200).json({ data: statistics });
}

export async function getProductTotalsHandler(_request, response) {
  response.status(200).json({ data: await getProductTotals() });
}

export async function getOrderTotalsHandler(_request, response) {
  response.status(200).json({ data: await getOrderTotals() });
}

export async function getUserTotalsHandler(_request, response) {
  response.status(200).json({ data: await getUserTotals() });
}

export async function getRevenueHandler(_request, response) {
  response.status(200).json({ data: await getCompletedPaidRevenue() });
}
