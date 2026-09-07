const User = require('../models/User');
const ApiError = require('../utils/ApiError');

function serializeAddress(addr) {
  return {
    _id: addr._id,
    label: addr.label || '',
    fullName: addr.fullName,
    phone: addr.phone,
    line1: addr.line1,
    line2: addr.line2 || '',
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
    isDefault: addr.isDefault,
  };
}

async function listAddresses(userId) {
  const user = await User.findById(userId);
  return user.addresses.map(serializeAddress);
}

async function addAddress(userId, data) {
  const user = await User.findById(userId);

  // The very first address a customer adds becomes their default automatically;
  // otherwise only an explicit isDefault:true reassigns it.
  if (data.isDefault || user.addresses.length === 0) {
    user.addresses.forEach((a) => {
      a.isDefault = false;
    });
    data.isDefault = true;
  }

  user.addresses.push(data);
  await user.save();
  return user.addresses.map(serializeAddress);
}

async function updateAddress(userId, addressId, data) {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);
  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  if (data.isDefault) {
    user.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }
  Object.assign(address, data);
  await user.save();
  return user.addresses.map(serializeAddress);
}

async function deleteAddress(userId, addressId) {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);
  if (!address) {
    throw new ApiError(404, 'Address not found');
  }

  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }
  await user.save();
  return user.addresses.map(serializeAddress);
}

module.exports = { listAddresses, addAddress, updateAddress, deleteAddress, serializeAddress };
