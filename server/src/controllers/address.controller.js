const catchAsync = require('../utils/catchAsync');
const addressService = require('../services/address.service');

const listAddresses = catchAsync(async (req, res) => {
  const addresses = await addressService.listAddresses(req.user._id);
  res.status(200).json({ success: true, message: 'Addresses fetched', data: { addresses } });
});

const addAddress = catchAsync(async (req, res) => {
  const addresses = await addressService.addAddress(req.user._id, req.body);
  res.status(201).json({ success: true, message: 'Address added', data: { addresses } });
});

const updateAddress = catchAsync(async (req, res) => {
  const addresses = await addressService.updateAddress(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Address updated', data: { addresses } });
});

const deleteAddress = catchAsync(async (req, res) => {
  const addresses = await addressService.deleteAddress(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Address deleted', data: { addresses } });
});

module.exports = { listAddresses, addAddress, updateAddress, deleteAddress };
