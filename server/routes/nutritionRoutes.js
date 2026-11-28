const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  searchNutrition,
  getNutritionDetails,
  getBarcodeProduct,
} = require('../controllers/nutritionController');

// All nutrition routes require authentication
router.use(protect);

router.get('/search', searchNutrition);
router.get('/food/:fdcId', getNutritionDetails);
router.get('/barcode/:barcode', getBarcodeProduct);

module.exports = router;
