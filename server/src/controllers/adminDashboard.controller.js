const catchAsync = require('../utils/catchAsync');
const dashboardService = require('../services/dashboard.service');

const getDashboard = catchAsync(async (req, res) => {
  const data = await dashboardService.getDashboard(req.query);
  res.status(200).json({ success: true, message: 'Dashboard fetched', data });
});

module.exports = { getDashboard };
