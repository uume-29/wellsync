const axios = require('axios');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';
const DEFAULT_TIMEOUT_MS = 10000;

// Simple in-memory cache with 15-minute TTL
const cache = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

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
    // Evict oldest entries
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
};

/**
 * Sanitize error message to prevent leaking secrets/keys
 */
const sanitizeError = (errMsg) => {
  if (!errMsg) return 'USDA Nutrition API service temporarily unavailable';
  return errMsg.replace(/api_key=[^&\s]+/gi, 'api_key=***').replace(/key=[^&\s]+/gi, 'key=***');
};

/**
 * Common Indian food recognition pattern
 */
const INDIAN_FOOD_REGEX = /\b(paneer|dal|daal|dhal|roti|chapati|chappatti|naan|paratha|idli|dosa|poha|upma|biryani|curry|masala|samosa|chana|chole|khichdi|kadhi|halwa|ladoo|raita|tandoori|tikka|sambar|rasam|matar|palak|aloo|gobi)\b/i;

/**
 * Robust nutrient extractor supporting both Search results format and Single Food format
 */
const extractNutrientValue = (foodNutrients, targetNumbers = [], targetNames = []) => {
  if (!Array.isArray(foodNutrients) || foodNutrients.length === 0) {
    return null;
  }

  for (const item of foodNutrients) {
    // Single Food format: item.nutrient = { number, name, unitName } and item.amount
    const num = String(item.nutrient?.number || item.nutrientNumber || item.nutrientId || '');
    const name = String(item.nutrient?.name || item.nutrientName || '').toLowerCase();
    const rawVal = item.amount !== undefined ? item.amount : item.value;

    const numberMatch = targetNumbers.some((tNum) => String(tNum) === num);
    const nameMatch = targetNames.some((tName) => name.includes(tName.toLowerCase()));

    if (numberMatch || nameMatch) {
      if (rawVal !== undefined && rawVal !== null && Number.isFinite(Number(rawVal))) {
        return Math.round(Number(rawVal) * 10) / 10;
      }
    }
  }

  // Explicitly return null if not present in the record (DO NOT treat missing as 0)
  return null;
};

/**
 * Extracts energy in kcal, handling cases where only kJ is reported
 */
const extractCalories = (foodNutrients) => {
  // Check KCAL first
  const kcal = extractNutrientValue(foodNutrients, ['208', '208.1', '1008'], ['energy']);
  if (kcal !== null) return Math.round(kcal);

  // If KCAL is missing, check kJ (nutrientNumber 268) and convert
  const kj = extractNutrientValue(foodNutrients, ['268'], ['energy']);
  if (kj !== null) {
    return Math.round(kj / 4.184);
  }

  return null;
};

/**
 * Formats a single food summary for search results
 */
const formatFoodSummary = (food) => {
  const nutrients = food.foodNutrients || [];
  const description = food.description || 'Unknown Food';
  const brand = food.brandOwner || food.brandName || null;
  const isIndian = INDIAN_FOOD_REGEX.test(description) || INDIAN_FOOD_REGEX.test(food.brandedFoodCategory || '');

  const calories = extractCalories(nutrients);
  const protein = extractNutrientValue(nutrients, ['203', '1003'], ['protein']);
  const carbs = extractNutrientValue(nutrients, ['205', '1005'], ['carbohydrate']);
  const fats = extractNutrientValue(nutrients, ['204', '1004'], ['total lipid', 'fat']);
  const fiber = extractNutrientValue(nutrients, ['291', '1079'], ['fiber']);

  return {
    fdcId: food.fdcId,
    foodName: description,
    brand,
    dataType: food.dataType,
    category: food.brandedFoodCategory || food.foodCategory || null,
    servingSize: food.servingSize ? Number(food.servingSize) : null,
    servingSizeUnit: food.servingSizeUnit || 'g',
    householdServing: food.householdServingFullText || null,
    servingBasis: food.servingSize
      ? `Per serving (${food.servingSize}${food.servingSizeUnit || 'g'}${food.householdServingFullText ? ` / ${food.householdServingFullText}` : ''})`
      : 'Per 100g',
    isApproximateIndian: isIndian,
    indianMatchNotice: isIndian
      ? 'Culinary match: Homemade Indian dishes vary based on oils, ghee, and recipes. Adjust portion and macros as needed.'
      : null,
    nutrients: {
      calories: { value: calories, unit: 'kcal', isMissing: calories === null },
      protein: { value: protein, unit: 'g', isMissing: protein === null },
      carbs: { value: carbs, unit: 'g', isMissing: carbs === null },
      fats: { value: fats, unit: 'g', isMissing: fats === null },
      fiber: { value: fiber, unit: 'g', isMissing: fiber === null },
    },
  };
};

/**
 * Searches the official USDA FoodData Central API by food name
 */
const searchFoods = async (query, { page = 1, pageSize = 20 } = {}) => {
  if (!query || !query.trim()) {
    throw new Error('Please enter a food name to search.');
  }

  const cleanQuery = query.trim();
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const size = Math.max(1, Math.min(50, parseInt(pageSize, 10) || 20));

  const cacheKey = `search_${cleanQuery.toLowerCase()}_p${pageNum}_s${size}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return cached;
  }

  const apiKey = process.env.USDA_API_KEY || 'DEMO_KEY';

  try {
    const payload = {
      query: cleanQuery,
      dataType: ['Foundation', 'SR Legacy', 'Branded', 'Survey (FNDDS)'],
      pageSize: size,
      pageNumber: pageNum,
      sortBy: 'dataType.keyword',
      sortOrder: 'asc',
    };

    const res = await axios.post(`${USDA_BASE_URL}/foods/search?api_key=${apiKey}`, payload, {
      timeout: DEFAULT_TIMEOUT_MS,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const foods = Array.isArray(res.data?.foods) ? res.data.foods.map(formatFoodSummary) : [];
    const totalHits = res.data?.totalHits || 0;
    const totalPages = Math.ceil(totalHits / size);

    const result = {
      success: true,
      query: cleanQuery,
      page: pageNum,
      pageSize: size,
      totalHits,
      totalPages,
      foods,
      source: 'USDA FoodData Central',
    };

    setCache(cacheKey, result);
    return result;
  } catch (err) {
    const safeMsg = sanitizeError(err.response?.data?.message || err.message);
    console.error('[USDA Nutrition Service - Search Error]:', safeMsg);
    throw new Error(`Failed to search USDA database: ${safeMsg}`);
  }
};

/**
 * Retrieves detailed nutritional profile and portion options for a single USDA food entry
 */
const getFoodDetails = async (fdcId) => {
  if (!fdcId) {
    throw new Error('Food ID (fdcId) is required.');
  }

  const cacheKey = `food_${fdcId}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return cached;
  }

  const apiKey = process.env.USDA_API_KEY || 'DEMO_KEY';

  try {
    const res = await axios.get(`${USDA_BASE_URL}/food/${fdcId}?api_key=${apiKey}`, {
      timeout: DEFAULT_TIMEOUT_MS,
    });

    const data = res.data;
    const nutrients = data.foodNutrients || [];
    const description = data.description || 'Unknown Food';
    const isIndian = INDIAN_FOOD_REGEX.test(description) || INDIAN_FOOD_REGEX.test(data.brandedFoodCategory || '');

    // Extract core macronutrients
    const calories = extractCalories(nutrients);
    const protein = extractNutrientValue(nutrients, ['203', '1003'], ['protein']);
    const carbs = extractNutrientValue(nutrients, ['205', '1005'], ['carbohydrate']);
    const fats = extractNutrientValue(nutrients, ['204', '1004'], ['total lipid', 'fat']);
    const fiber = extractNutrientValue(nutrients, ['291', '1079'], ['fiber']);
    const sugars = extractNutrientValue(nutrients, ['269'], ['sugars, total']);
    const sodium = extractNutrientValue(nutrients, ['307'], ['sodium']);
    const calcium = extractNutrientValue(nutrients, ['301'], ['calcium']);
    const iron = extractNutrientValue(nutrients, ['303'], ['iron']);
    const potassium = extractNutrientValue(nutrients, ['306'], ['potassium']);

    // Determine baseline serving basis
    const hasBrandedServing = data.servingSize && Number.isFinite(Number(data.servingSize));
    const baselineGrams = hasBrandedServing ? Number(data.servingSize) : 100;
    const baselineBasis = hasBrandedServing
      ? `Per serving (${data.servingSize}${data.servingSizeUnit || 'g'})`
      : 'Per 100g';

    // Build selectable portion options
    const portionOptions = [];

    // Option 1: 100g reference
    portionOptions.push({
      id: '100g',
      label: '100 grams',
      gramWeight: 100,
    });

    // Option 2: Branded serving if provided
    if (hasBrandedServing) {
      portionOptions.push({
        id: 'serving',
        label: `1 serving (${data.servingSize}${data.servingSizeUnit || 'g'}${data.householdServingFullText ? ` / ${data.householdServingFullText}` : ''})`,
        gramWeight: Number(data.servingSize),
        isDefault: true,
      });
    }

    // Option 3: Additional household measures from foodPortions
    if (Array.isArray(data.foodPortions)) {
      data.foodPortions.forEach((fp, idx) => {
        if (fp.gramWeight && Number(fp.gramWeight) > 0) {
          const desc = fp.portionDescription || fp.modifier || `${fp.amount || 1} measure`;
          portionOptions.push({
            id: `portion_${idx}`,
            label: `${desc} (${Math.round(fp.gramWeight)}g)`,
            gramWeight: Number(fp.gramWeight),
          });
        }
      });
    }

    const result = {
      success: true,
      fdcId: data.fdcId,
      foodName: description,
      brand: data.brandOwner || data.brandName || null,
      dataType: data.dataType,
      category: data.brandedFoodCategory || data.foodCategory || null,
      ingredients: data.ingredients || null,
      baselineGrams,
      baselineBasis,
      portionOptions,
      isApproximateIndian: isIndian,
      indianMatchNotice: isIndian
        ? 'Approximate recipe match: Homemade Indian dishes vary based on oil, ghee, and cooking methods. Please verify portions and adjust.'
        : null,
      nutrients: {
        calories: { value: calories, unit: 'kcal', isMissing: calories === null },
        protein: { value: protein, unit: 'g', isMissing: protein === null },
        carbs: { value: carbs, unit: 'g', isMissing: carbs === null },
        fats: { value: fats, unit: 'g', isMissing: fats === null },
        fiber: { value: fiber, unit: 'g', isMissing: fiber === null },
        sugars: { value: sugars, unit: 'g', isMissing: sugars === null },
        sodium: { value: sodium, unit: 'mg', isMissing: sodium === null },
        calcium: { value: calcium, unit: 'mg', isMissing: calcium === null },
        iron: { value: iron, unit: 'mg', isMissing: iron === null },
        potassium: { value: potassium, unit: 'mg', isMissing: potassium === null },
      },
      source: 'USDA FoodData Central',
    };

    setCache(cacheKey, result);
    return result;
  } catch (err) {
    const safeMsg = sanitizeError(err.response?.data?.message || err.message);
    console.error('[USDA Nutrition Service - Get Details Error]:', safeMsg);
    throw new Error(`Failed to retrieve USDA food details: ${safeMsg}`);
  }
};

module.exports = {
  searchFoods,
  getFoodDetails,
  extractNutrientValue,
  extractCalories,
  formatFoodSummary,
};
