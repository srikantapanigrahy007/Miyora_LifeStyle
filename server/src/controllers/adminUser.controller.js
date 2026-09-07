const catchAsync = require('../utils/catchAsync');
const adminUserService = require('../services/adminUser.service');

const listUsers = catchAsync(async (req, res) => {
  const result = await adminUserService.listUsers(req.query);
  res.status(200).json({ success: true, message: 'Users fetched', data: result });
});

const listSellers = catchAsync(async (req, res) => {
  const result = await adminUserService.listSellers(req.query);
  res.status(200).json({ success: true, message: 'Sellers fetched', data: result });
});

const getUser = catchAsync(async (req, res) => {
  const user = await adminUserService.getUserById(req.params.id);
  res.status(200).json({ success: true, message: 'User fetched', data: { user } });
});

const updateStatus = catchAsync(async (req, res) => {
  const user = await adminUserService.updateUserStatus(req.user._id, req.params.id, req.body.isActive);
  res.status(200).json({ success: true, message: 'User status updated', data: { user } });
});

const updateRole = catchAsync(async (req, res) => {
  const user = await adminUserService.updateUserRole(req.user._id, req.params.id, req.body.role);
  res.status(200).json({ success: true, message: 'User role updated', data: { user } });
});

const listSellerApplications = catchAsync(async (req, res) => {
  const result = await adminUserService.listSellerApplications(req.query);
  res.status(200).json({ success: true, message: 'Seller applications fetched', data: result });
});

const approveSellerApplication = catchAsync(async (req, res) => {
  const application = await adminUserService.approveSellerApplication(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Seller application approved', data: { application } });
});

const rejectSellerApplication = catchAsync(async (req, res) => {
  const application = await adminUserService.rejectSellerApplication(req.user._id, req.params.id, req.body.reason);
  res.status(200).json({ success: true, message: 'Seller application rejected', data: { application } });
});

module.exports = {
  listUsers,
  listSellers,
  getUser,
  updateStatus,
  updateRole,
  listSellerApplications,
  approveSellerApplication,
  rejectSellerApplication,
};
