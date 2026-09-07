const catchAsync = require('../utils/catchAsync');
const sellerDashboardService = require('../services/sellerDashboard.service');

const getDashboard = catchAsync(async (req, res) => {
  const data = await sellerDashboardService.getSellerDashboard(req.user._id);
  res.status(200).json({ success: true, message: 'Dashboard fetched', data });
});

module.exports = { getDashboard };
