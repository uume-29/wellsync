/**
 * WellSync Smart Grocery Categorization & Shelf Life Intelligence
 * Clinical, practical heuristics for Indian & Global household grocery management.
 *
 * Categorization rules:
 * 1. Bulk / Monthly: rice, atta, dal, lentils, cooking oil, ghee, sugar, whole grains.
 *    - High shelf-life staples (2-12 months).
 *    - Estimated on 4-week monthly consumption scaled by household size.
 *
 * 2. Fresh / Perishable: vegetables, leafy greens, fruits, fresh milk, bread, curd, paneer, eggs.
 *    - Low to medium shelf life (3-28 days; leafy greens: 3-5 days; root veggies: 21-30 days).
 *    - Short-term quantities based on upcoming weekly meals (7 days) to prevent spoilage.
 *
 * 3. Refill / Occasional: spices, seasonings, sauces, condiments, snacks, baking & household essentials.
 *    - Long shelf-life pantry items consumed in small increments.
 *    - Suggested for purchase only when pantry stock is depleted or marked low stock, or requested by user.
 */

// Purchase Categories
const PURCHASE_CATEGORIES = {
  BULK: 'bulk',
  FRESH: 'fresh',
  REFILL: 'refill',
};

// Purchase Frequencies
const PURCHASE_FREQUENCIES = {
  MONTHLY: 'monthly',
  WEEKLY: 'weekly',
  AS_NEEDED: 'as_needed',
};

/**
 * Determine purchase category based on ingredient name and food group
 */
const getPurchaseCategory = (name) => {
  if (!name || typeof name !== 'string') return PURCHASE_CATEGORIES.BULK;
  const n = name.toLowerCase().trim();

  // 1. Fresh / Perishables: leafy greens, tender produce, fresh dairy, bakery, fruits, fresh proteins
  if (
    /spinach|palak|methi|fenugreek|coriander|cilantro|mint|pudina|lettuce|kale|greens|curry leaf|curry leaves/i.test(
      n
    ) ||
    /tomato|onion|potato|garlic|ginger|cucumber|capsicum|bell pepper|cauliflower|broccoli|cabbage|bhindi|okra|lady finger|beans|french bean|peas|green pea|zucchini|bottle gourd|lauki|ghiya|tinda|parwal|mushroom|lemon|lime|chilli|chili|carrot|beetroot|sweet potato|brinjal|eggplant|baingan|pumpkin|radish|mooli/i.test(
      n
    ) ||
    /banana|apple|orange|papaya|mango|berry|berries|strawberry|blueberry|pomegranate|pear|guava|grapes|watermelon|melon|muskmelon|kiwi|citrus|fruit/i.test(
      n
    ) ||
    /milk|fresh milk|bread|brown bread|white bread|pav|bun|curd|yogurt|dahi|paneer|cottage cheese|tofu|ricotta/i.test(
      n
    ) ||
    /egg|eggs|chicken|fish|salmon|mutton|prawn|prawns|meat|keema/i.test(n)
  ) {
    return PURCHASE_CATEGORIES.FRESH;
  }

  // 2. Refill / Occasional: spices, masalas, condiments, sauces, packaged snacks, baking essentials
  if (
    /turmeric|haldi|cumin|jeera|coriander powder|dhaniya powder|chilli powder|mirch powder|garam masala|masala|black pepper|pepper|peppercorn|salt|black salt|rock salt|sendha|cinnamon|dalchini|cardamom|elaichi|clove|laung|cloves|hing|asafoetida|mustard seed|rai|sarson|kasuri methi|chat masala|chaat masala|kitchen king|bay leaf|tejpatta|fennel|saunf|ajwain|carom|seasoning|oregano|chili flakes/i.test(
      n
    ) ||
    /sauce|ketchup|soy sauce|soya sauce|vinegar|mayo|mayonnaise|chili sauce|mustard sauce|jam|honey|peanut butter|tahini|dressing|chutney|pickle|achar/i.test(
      n
    ) ||
    /baking powder|baking soda|yeast|vanilla|cocoa|tea|chai|coffee|dishwash|soap|sponge|tissue|foil|clean/i.test(
      n
    ) ||
    /biscuit|cookie|namkeen|chips|cracker|raisin|kishmish|cashew|kaju|almond|badam|walnut|akhrot|seed|flax|chia|pumpkin seed|sunflower seed/i.test(
      n
    )
  ) {
    return PURCHASE_CATEGORIES.REFILL;
  }

  // 3. Bulk / Monthly: staple grains, flours, lentils, pulses, cooking oils, sugar
  if (
    /rice|basmati|brown rice|atta|wheat|whole wheat|flour|maida|sooji|semolina|rava|poha|dalia|broken wheat|oats|quinoa|pasta|noodle|macaroni|millet|ragi|jowar|bajra/i.test(
      n
    ) ||
    /dal|lentil|toor|arhar|moong|urad|chana dal|masoor|chana|chickpea|kabuli chana|kala chana|rajma|kidney bean|soya chunk|soy chunk|lobia|black eyed|pulse|legume/i.test(
      n
    ) ||
    /oil|ghee|mustard oil|sunflower oil|olive oil|groundnut oil|sesame oil|til oil|vegetable oil|refined oil|canola oil|coconut oil/i.test(
      n
    ) ||
    /sugar|jaggery|gur|gud|brown sugar|shakkar/i.test(n)
  ) {
    return PURCHASE_CATEGORIES.BULK;
  }

  // Default fallback
  return PURCHASE_CATEGORIES.BULK;
};

/**
 * Determine purchase frequency from purchase category
 */
const getPurchaseFrequency = (purchaseCategory) => {
  switch (purchaseCategory) {
    case PURCHASE_CATEGORIES.FRESH:
      return PURCHASE_FREQUENCIES.WEEKLY;
    case PURCHASE_CATEGORIES.REFILL:
      return PURCHASE_FREQUENCIES.AS_NEEDED;
    case PURCHASE_CATEGORIES.BULK:
    default:
      return PURCHASE_FREQUENCIES.MONTHLY;
  }
};

/**
 * Realistic shelf life intelligence based on clinical food science
 * Differentiates leafy greens (3-5 days), tender vegetables (5-7 days), root vegetables (21-30 days),
 * fresh dairy (3-7 days), and staples (2-12 months).
 */
const getShelfLifeInfo = (name, purchaseCategory) => {
  const n = (name || '').toLowerCase().trim();

  // Highly perishable: Leafy greens & fresh herbs
  if (/spinach|palak|methi|fenugreek|coriander|cilantro|mint|pudina|lettuce|kale|greens/i.test(n)) {
    return {
      days: 4,
      label: '3-5 days (High Perishable)',
      storageTip: 'Store dry in an airtight container lined with paper towel.',
    };
  }

  // Very short shelf life: Fresh poultry, seafood, raw meat
  if (/chicken|fish|salmon|mutton|prawn|meat|keema/i.test(n)) {
    return {
      days: 2,
      label: '2-3 days (Fresh / Freeze)',
      storageTip: 'Keep refrigerated at 0-4°C or freeze for long-term storage.',
    };
  }

  // Short shelf life: Fresh bread, milk, curd, paneer, tofu
  if (/milk|fresh milk|bread|pav|bun|curd|yogurt|dahi|paneer|cottage cheese|tofu/i.test(n)) {
    return {
      days: 5,
      label: '4-6 days (Fresh Dairy / Bakery)',
      storageTip: 'Refrigerate immediately; consume fresh within expiry date.',
    };
  }

  // Tender fresh produce: Tomato, cucumber, capsicum, bhindi, beans, mushrooms
  if (
    /tomato|cucumber|capsicum|bell pepper|cauliflower|broccoli|cabbage|bhindi|okra|beans|peas|zucchini|bottle gourd|lauki|mushroom|lemon|lime|chilli/i.test(
      n
    )
  ) {
    return {
      days: 7,
      label: '5-7 days (Weekly Perishable)',
      storageTip: 'Keep in crisper drawer; wash only immediately before cooking.',
    };
  }

  // Soft fruits: banana, berries, papaya, mango
  if (/banana|berry|berries|strawberry|blueberry|papaya|mango|grapes/i.test(n)) {
    return {
      days: 5,
      label: '4-6 days (Soft Fruit)',
      storageTip: 'Keep bananas at room temperature; refrigerate ripe berries.',
    };
  }

  // Hard fruits: apple, orange, pomegranate
  if (/apple|orange|pomegranate|pear|guava|citrus/i.test(n)) {
    return {
      days: 18,
      label: '2-3 weeks (Hard Fruit)',
      storageTip: 'Stores well on counter or refrigerated for longer crispness.',
    };
  }

  // Semi-perishable root vegetables: potato, onion, garlic, ginger, sweet potato, beetroot
  if (/potato|onion|garlic|ginger|sweet potato|beetroot/i.test(n)) {
    return {
      days: 25,
      label: '3-4 weeks (Cool & Dry Root Veg)',
      storageTip: 'Store in a ventilated, dark and dry spot; keep onions and potatoes apart.',
    };
  }

  // Eggs
  if (/egg|eggs/i.test(n)) {
    return {
      days: 24,
      label: '3-4 weeks (Refrigerated Eggs)',
      storageTip: 'Store in main refrigerator shelf, not door tray, for stable temperature.',
    };
  }

  // Flours & Atta (milled grain)
  if (/atta|flour|whole wheat|maida|sooji|semolina|rava|poha|dalia|oats/i.test(n)) {
    return {
      days: 75,
      label: '2-3 months (Airtight Storage)',
      storageTip: 'Keep in an airtight container away from moisture and direct sunlight.',
    };
  }

  // Dry grains & rice
  if (/rice|basmati|brown rice|quinoa|millet|ragi|jowar|bajra/i.test(n)) {
    return {
      days: 180,
      label: '6 months (Dry Staple)',
      storageTip: 'Dry pantry stable; keep in sealed container with bay leaf to deter pests.',
    };
  }

  // Dry pulses & dals
  if (/dal|lentil|chana|chickpea|rajma|kidney bean|soya|lobia/i.test(n)) {
    return {
      days: 180,
      label: '6 months (Dry Staple)',
      storageTip: 'Pantry staple; keep clean and dry.',
    };
  }

  // Cooking oils & Ghee
  if (/oil|ghee|mustard oil|sunflower oil|olive oil/i.test(n)) {
    return {
      days: 270,
      label: '9-12 months (Ambient Stable)',
      storageTip: 'Keep capped in a cool, shaded cupboard away from stove heat.',
    };
  }

  // Dry spices & Salt & Sugar
  if (
    /turmeric|haldi|cumin|jeera|coriander powder|chilli powder|masala|pepper|salt|cinnamon|cardamom|clove|hing|sugar|jaggery/i.test(
      n
    )
  ) {
    return {
      days: 365,
      label: '12 months (Pantry Stable)',
      storageTip: 'Keep in airtight jars; avoid scooping with wet spoons.',
    };
  }

  // Sauces & Condiments
  if (/sauce|ketchup|soy sauce|vinegar|mayo|jam|honey|peanut butter/i.test(n)) {
    return {
      days: 120,
      label: '3-4 months (Condiment)',
      storageTip: 'Refrigerate after seal is broken; check best before date.',
    };
  }

  // Nuts & seeds
  if (/nut|almond|cashew|walnut|raisin|seed|flax|chia/i.test(n)) {
    return {
      days: 90,
      label: '3 months (Cool & Dry)',
      storageTip: 'Store in airtight jar or refrigerate in hot climate to prevent rancidity.',
    };
  }

  // Category-based fallback
  if (purchaseCategory === PURCHASE_CATEGORIES.FRESH) {
    return {
      days: 7,
      label: '5-7 days (Fresh Produce)',
      storageTip: 'Store chilled and consume fresh.',
    };
  }
  if (purchaseCategory === PURCHASE_CATEGORIES.REFILL) {
    return {
      days: 180,
      label: '6 months (Occasional/Refill)',
      storageTip: 'Keep in airtight pantry jar.',
    };
  }

  return {
    days: 90,
    label: '2-3 months (Pantry Staple)',
    storageTip: 'Store in a cool and dry location.',
  };
};

/**
 * Determine next suggested purchase timing description
 */
const getNextSuggestedPurchase = (purchaseCategory, shelfLifeDays, neededQuantity, isSufficientlyStocked) => {
  if (isSufficientlyStocked || neededQuantity === 0) {
    return 'Sufficiently stocked in pantry';
  }

  if (purchaseCategory === PURCHASE_CATEGORIES.FRESH) {
    if (shelfLifeDays <= 4) {
      return 'Buy for current 3-4 day meal cycle';
    }
    return 'Weekly fresh grocery run (every 5-7 days)';
  }

  if (purchaseCategory === PURCHASE_CATEGORIES.REFILL) {
    return 'Refill when pantry stock drops low';
  }

  // Bulk staples
  return 'Monthly staple restock (beginning of month)';
};

/**
 * Human-readable category label and badge theme
 */
const getCategoryMetadata = (category) => {
  switch (category) {
    case PURCHASE_CATEGORIES.FRESH:
      return {
        label: 'Fresh / Weekly',
        description: 'Perishables purchased in short weekly batches based on upcoming meals',
        theme: 'emerald',
      };
    case PURCHASE_CATEGORIES.REFILL:
      return {
        label: 'Refill / Occasional',
        description: 'Spices, sauces & snacks suggested when stock runs low or requested',
        theme: 'amber',
      };
    case PURCHASE_CATEGORIES.BULK:
    default:
      return {
        label: 'Bulk / Monthly',
        description: 'High shelf-life staples (rice, atta, dal, oil) estimated for the month',
        theme: 'blue',
      };
  }
};

module.exports = {
  PURCHASE_CATEGORIES,
  PURCHASE_FREQUENCIES,
  getPurchaseCategory,
  getPurchaseFrequency,
  getShelfLifeInfo,
  getNextSuggestedPurchase,
  getCategoryMetadata,
};
