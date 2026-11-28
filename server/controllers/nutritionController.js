const { searchFoods, getFoodDetails } = require('../services/nutritionService');
const { lookupBarcode } = require('../services/barcodeService');

/**
 * @desc    Search official USDA FoodData Central database
 * @route   GET /api/nutrition/search
 * @access  Private
 */
const searchNutrition = async (req, res) => {
  try {
    const { query, page, pageSize } = req.query;

    if (!query || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a food name query to search.',
      });
    }

    const data = await searchFoods(query, { page, pageSize });

    res.status(200).json(data);
  } catch (error) {
    console.error('[Nutrition Controller - searchNutrition]:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to search USDA nutrition database.',
    });
  }
};

/**
 * @desc    Get detailed nutritional breakdown for a USDA food item
 * @route   GET /api/nutrition/food/:fdcId
 * @access  Private
 */
const getNutritionDetails = async (req, res) => {
  try {
    const { fdcId } = req.params;

    if (!fdcId) {
      return res.status(400).json({
        success: false,
        message: 'Food ID (fdcId) parameter is required.',
      });
    }

    const data = await getFoodDetails(fdcId);

    res.status(200).json(data);
  } catch (error) {
    console.error('[Nutrition Controller - getNutritionDetails]:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve food details from USDA database.',
    });
  }
};

/**
 * @desc    Lookup packaged food by barcode via Open Food Facts
 * @route   GET /api/nutrition/barcode/:barcode
 * @access  Private
 */
const getBarcodeProduct = async (req, res) => {
  try {
    const { barcode } = req.params;

    if (!barcode) {
      return res.status(400).json({
        success: false,
        message: 'Barcode parameter is required.',
      });
    }

    const data = await lookupBarcode(barcode);

    if (!data.found) {
      return res.status(404).json(data);
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('[Nutrition Controller - getBarcodeProduct]:', error.message);
    const isValidation = error.message?.includes('Invalid barcode format');
    const status = isValidation ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to lookup barcode product.',
    });
  }
};

module.exports = {
  searchNutrition,
  getNutritionDetails,
  getBarcodeProduct,
};
