'use strict';

const router = require('express').Router();
const { auth, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/footwearController');

const ADMIN_ROLES = ['super_admin', 'admin', 'business_owner', 'store_admin', 'inventory_manager', 'manager'];

// Public Footwear Department & Sizing Endpoints
router.get('/home', ctrl.getFootwearHome);
router.get('/categories', ctrl.listFootwearCategories);
router.get('/products', ctrl.listFootwearProducts);
router.get('/size-systems', ctrl.getSizeSystems);
router.get('/size-charts', ctrl.getSizeCharts);
router.get('/size-charts/:id', ctrl.getSizeChartDetail);
router.get('/conversions', ctrl.getConversions);
router.get('/attributes', ctrl.getAttributes);
router.get('/measurement-guide', ctrl.getMeasurementGuideHandler);
router.get('/products/:id/size-guide', ctrl.getProductSizeGuideHandler);
router.post('/size-finder', ctrl.runSizeFinder);

// Opt-in Customer Saved Foot Measurements
router.get('/my-measurements', auth, ctrl.getMyMeasurements);
router.post('/my-measurements', auth, ctrl.saveMyMeasurement);
router.delete('/my-measurements/:id', auth, ctrl.deleteMyMeasurement);

// Admin Footwear Category, Size Chart & Product Matrix Management
router.post('/categories', auth, requireRole(...ADMIN_ROLES), ctrl.adminCreateCategory);
router.put('/categories/:id', auth, requireRole(...ADMIN_ROLES), ctrl.adminUpdateCategory);
router.delete('/categories/:id', auth, requireRole(...ADMIN_ROLES), ctrl.adminDeleteCategory);

router.post('/size-charts', auth, requireRole(...ADMIN_ROLES), ctrl.adminUpsertSizeChart);
router.put('/size-charts/:id', auth, requireRole(...ADMIN_ROLES), ctrl.adminUpsertSizeChart);
router.delete('/size-charts/:id', auth, requireRole(...ADMIN_ROLES), ctrl.adminDeleteSizeChart);

router.put('/products/:id/details', auth, requireRole(...ADMIN_ROLES), ctrl.adminSaveFootwearProduct);

module.exports = router;
