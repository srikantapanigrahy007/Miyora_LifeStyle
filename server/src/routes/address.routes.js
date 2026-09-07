const express = require('express');
const { listAddresses, addAddress, updateAddress, deleteAddress } = require('../controllers/address.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { createAddressSchema, updateAddressSchema } = require('../validators/address.validator');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Addresses are scoped to req.user throughout the service layer, so cross-user
// access is impossible by construction (never looked up by addressId alone).
router.use(protect, authorize('CUSTOMER'));

router.get('/', listAddresses);
router.post('/', validate(createAddressSchema), addAddress);
router.patch('/:id', validateObjectIdParam('id'), validate(updateAddressSchema), updateAddress);
router.delete('/:id', validateObjectIdParam('id'), deleteAddress);

module.exports = router;
