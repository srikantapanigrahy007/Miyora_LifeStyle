const User = require('../models/User');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Never spreads the raw document — guarantees password/refreshTokenHash/googleId
// (all `select:false` on the schema, but that only guards queries, not an
// in-memory document right after a .save() in the same request) can never leak.
function serializeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    avatar: user.avatar?.url || '',
    role: user.role,
    authProvider: user.authProvider,
    isActive: user.isActive,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function buildFilter({ search, role, isActive }) {
  const filter = {};
  if (role) filter.role = role;
  if (isActive === 'true') filter.isActive = true;
  if (isActive === 'false') filter.isActive = false;
  if (search) {
    const re = { $regex: escapeRegex(String(search)), $options: 'i' };
    filter.$or = [{ name: re }, { email: re }];
  }
  return filter;
}

async function listUsers({ page, limit, search, role, isActive } = {}) {
  const filter = buildFilter({ search, role, isActive });

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(serializeUser),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function listSellers({ page, limit, search, isActive } = {}) {
  const result = await listUsers({ page, limit, search, role: 'SELLER', isActive });

  const sellerIds = result.users.map((u) => u._id);
  const counts = await Product.aggregate([
    { $match: { seller: { $in: sellerIds } } },
    { $group: { _id: '$seller', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  return {
    sellers: result.users.map((u) => ({ ...u, productCount: countMap.get(String(u._id)) || 0 })),
    pagination: result.pagination,
  };
}

async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return serializeUser(user);
}

async function updateUserStatus(adminId, userId, isActive) {
  if (String(adminId) === String(userId) && !isActive) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.isActive = isActive;
  await user.save();
  return serializeUser(user);
}

// Deliberately its own shape (not serializeUser) — the admin's application list is
// about the application, not the account, so it leads with applied/decided dates
// and the rejection reason rather than role/isActive/authProvider.
function serializeSellerApplication(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    createdAt: user.createdAt,
    status: user.sellerApplication.status,
    appliedAt: user.sellerApplication.appliedAt,
    decidedAt: user.sellerApplication.decidedAt,
    rejectionReason: user.sellerApplication.rejectionReason || '',
  };
}

async function listSellerApplications({ page, limit, status } = {}) {
  const filter = { sellerApplication: { $ne: null } };
  if (['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    filter['sellerApplication.status'] = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ 'sellerApplication.appliedAt': -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return {
    applications: users.map(serializeSellerApplication),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function approveSellerApplication(adminId, userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (!user.sellerApplication || user.sellerApplication.status !== 'PENDING') {
    throw new ApiError(409, 'This user does not have a pending seller application');
  }

  user.role = 'SELLER';
  user.sellerApplication.status = 'APPROVED';
  user.sellerApplication.decidedAt = new Date();
  user.sellerApplication.decidedBy = adminId;
  await user.save();
  return serializeSellerApplication(user);
}

async function rejectSellerApplication(adminId, userId, reason) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (!user.sellerApplication || user.sellerApplication.status !== 'PENDING') {
    throw new ApiError(409, 'This user does not have a pending seller application');
  }

  user.sellerApplication.status = 'REJECTED';
  user.sellerApplication.decidedAt = new Date();
  user.sellerApplication.decidedBy = adminId;
  user.sellerApplication.rejectionReason = reason || '';
  await user.save();
  return serializeSellerApplication(user);
}

async function updateUserRole(adminId, userId, role) {
  if (String(adminId) === String(userId) && role !== 'ADMIN') {
    throw new ApiError(400, 'You cannot change your own admin role');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.role = role;
  await user.save();
  return serializeUser(user);
}

module.exports = {
  listUsers,
  listSellers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  listSellerApplications,
  approveSellerApplication,
  rejectSellerApplication,
};
