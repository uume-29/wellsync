const axios = require('axios');

const OPEN_FOOD_FACTS_BASE_URL = 'https://world.openfoodfacts.org/api/v2/product';
const DEFAULT_TIMEOUT_MS = 10000;
const USER_AGENT = 'WellSync - WebApp - Version 1.0 - https://wellsync.app';

// In-memory cache for barcode lookups (30 min TTL)
const cache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;

const getCache = (key) => {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    cache.delete(key);
    return null;
  }
  return item.data;
};

const setCache = (key, data) => {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
};

/**
 * Validates barcode format (EAN-13, EAN-8, UPC-A, UPC-E)
 */
const validateBarcode = (barcodeInput) => {
  if (!barcodeInput || typeof barcodeInput !== 'string') {
    throw new Error('Barcode is required as a string.');
  }

  const clean = barcodeInput.trim().replace(/[-\s]/g, '');
  if (!/^\d{8,14}$/.test(clean)) {
    throw new Error('Invalid barcode format. Expected 8 to 14 numeric digits (EAN-8, EAN-13, UPC-A, or UPC-E).');
  }

  return clean;
};

/**
 * Looks up a packaged food product by barcode using Open Food Facts
 */
const lookupBarcode = async (barcodeInput) => {
  const barcode = validateBarcode(barcodeInput);

  const cached = getCache(barcode);
  if (cached) {
    return cached;
  }

  try {
    const res = await axios.get(`${OPEN_FOOD_FACTS_BASE_URL}/${barcode}.json`, {
      timeout: DEFAULT_TIMEOUT_MS,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
    });

    const data = res.data;

    // Check if product was found
    if (!data || data.status !== 1 || !data.product) {
      const notFoundResult = {
        success: false,
        found: false,
        barcode,
        message:
          data?.status_verbose ||
          `Product with barcode ${barcode} was not found in the Open Food Facts database. You can search the USDA database or log it manually.`,
      };
      return notFoundResult;
    }

    const prod = data.product;
    const nutriments = prod.nutriments || {};

    // Helper to safely extract finite numeric value
    const parseNum = (val) => {
      if (val === undefined || val === null || val === '') return null;
      const n = Number(val);
      return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
    };

    // Calories: check kcal first, then convert from kJ if needed
    let calories100g = parseNum(nutriments['energy-kcal_100g']);
    if (calories100g === null && nutriments['energy_100g'] !== undefined) {
      const kj = Number(nutriments['energy_100g']);
      if (Number.isFinite(kj)) calories100g = Math.round(kj / 4.184);
    }

    let caloriesServing = parseNum(nutriments['energy-kcal_serving']);
    if (caloriesServing === null && nutriments['energy_serving'] !== undefined) {
      const kj = Number(nutriments['energy_serving']);
      if (Number.isFinite(kj)) caloriesServing = Math.round(kj / 4.184);
    }

    const protein100g = parseNum(nutriments.proteins_100g);
    const proteinServing = parseNum(nutriments.proteins_serving);

    const carbs100g = parseNum(nutriments.carbohydrates_100g);
    const carbsServing = parseNum(nutriments.carbohydrates_serving);

    const fats100g = parseNum(nutriments.fat_100g);
    const fatsServing = parseNum(nutriments.fat_serving);

    const fiber100g = parseNum(nutriments.fiber_100g);
    const fiberServing = parseNum(nutriments.fiber_serving);

    // Assess completeness
    const missingNutrients = [];
    if (calories100g === null && caloriesServing === null) missingNutrients.push('Calories');
    if (protein100g === null && proteinServing === null) missingNutrients.push('Protein');
    if (carbs100g === null && carbsServing === null) missingNutrients.push('Carbs');
    if (fats100g === null && fatsServing === null) missingNutrients.push('Fats');
    if (fiber100g === null && fiberServing === null) missingNutrients.push('Fiber');

    const isComplete = missingNutrients.length === 0;

    const result = {
      success: true,
      found: true,
      barcode,
      productName: prod.product_name || prod.product_name_en || prod.generic_name || 'Packaged Product',
      brand: prod.brands || null,
      categories: prod.categories || null,
      imageUrl: prod.image_front_url || prod.image_url || null,
      servingSize: prod.serving_size || null,
      servingQuantity: prod.serving_quantity ? Number(prod.serving_quantity) : null,
      ingredients: prod.ingredients_text || null,
      source: 'Open Food Facts',
      completeness: {
        isComplete,
        missingNutrients,
        notice: !isComplete
          ? `Manufacturer did not report: ${missingNutrients.join(', ')}. You can adjust these values manually.`
          : 'Complete nutritional facts reported by manufacturer.',
      },
      nutrients: {
        per100g: {
          calories: { value: calories100g, unit: 'kcal', isMissing: calories100g === null },
          protein: { value: protein100g, unit: 'g', isMissing: protein100g === null },
          carbs: { value: carbs100g, unit: 'g', isMissing: carbs100g === null },
          fats: { value: fats100g, unit: 'g', isMissing: fats100g === null },
          fiber: { value: fiber100g, unit: 'g', isMissing: fiber100g === null },
        },
        perServing: {
          calories: { value: caloriesServing, unit: 'kcal', isMissing: caloriesServing === null },
          protein: { value: proteinServing, unit: 'g', isMissing: proteinServing === null },
          carbs: { value: carbsServing, unit: 'g', isMissing: carbsServing === null },
          fats: { value: fatsServing, unit: 'g', isMissing: fatsServing === null },
          fiber: { value: fiberServing, unit: 'g', isMissing: fiberServing === null },
        },
      },
    };

    setCache(barcode, result);
    return result;
  } catch (err) {
    if (err.response?.status === 404) {
      return {
        success: false,
        found: false,
        barcode,
        message: `Product with barcode ${barcode} was not found in the Open Food Facts database.`,
      };
    }
    console.error('[Open Food Facts Barcode Error]:', err.message);
    throw new Error(`Failed to lookup barcode: ${err.message}`);
  }
};

module.exports = {
  lookupBarcode,
  validateBarcode,
};
