import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  BookOpen, Plus, Camera, Trash2, Edit3,
  ArrowLeft, ChevronLeft, ChevronRight, 
  RefreshCw, X, Upload, AlertCircle, CheckCircle2,
  Calendar, Sparkles, Info, Search, Barcode, Database,
  Sliders, ExternalLink, ArrowRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import BarcodeScannerModal from '../../components/BarcodeScannerModal';
import foodDiaryHeaderImg from '../../assets/dashboard/food-diary.jpg';

// Instant search suggestion chips for Indian and common wellness foods
const SUGGESTED_SEARCHES = [
  'Paneer',
  'Dal Tadka',
  'Roti',
  'Oatmeal',
  'Greek Yogurt',
  'Chicken Breast',
  'Idli',
  'Brown Rice',
];

// Pre-packaged test food samples with realistic base64 or quick analysis targets
const SAMPLE_PRESETS = [
  {
    id: 'avocado_toast',
    label: 'Avocado Toast & Egg',
    emoji: '🥑',
    samplePayload: {
      foodName: 'Artisan Avocado Sourdough with Soft-Poached Egg',
      mealType: 'breakfast',
      servingSize: '1 plate (2 slices)',
      calories: 385,
      macros: { protein: 16, carbs: 28, fats: 22, fiber: 9 },
      ingredients: ['Sourdough bread', 'Haas avocado', 'Poached egg', 'Microgreens', 'Hemp seeds'],
      confidenceScore: 0.94,
      confidencePercentage: '94%',
      healthHighlights: 'Monounsaturated fatty acids and bioavailable choline supporting cellular recovery.',
      disclaimer: 'Nutritional metrics are AI approximations based on visual recognition. Actual values vary based on ingredients and portion sizes.',
    },
  },
  {
    id: 'quinoa_bowl',
    label: 'Quinoa Veggie Bowl',
    emoji: '🥗',
    samplePayload: {
      foodName: 'Mediterranean Quinoa Bowl with Spiced Chickpeas & Greens',
      mealType: 'lunch',
      servingSize: '1 large bowl (~400g)',
      calories: 520,
      macros: { protein: 21, carbs: 64, fats: 16, fiber: 14 },
      ingredients: ['Cooked quinoa', 'Roasted chickpeas', 'Cucumber', 'Baby spinach', 'Lemon-herb tahini'],
      confidenceScore: 0.92,
      confidencePercentage: '92%',
      healthHighlights: 'Complete plant protein profile combined with high soluble fiber for balanced glycemic control.',
      disclaimer: 'Nutritional metrics are AI approximations based on visual recognition. Actual values vary based on ingredients and portion sizes.',
    },
  },
  {
    id: 'berry_smoothie',
    label: 'Wild Berry Smoothie',
    emoji: '🫐',
    samplePayload: {
      foodName: 'Wild Blueberry & Spinach Chia Seed Protein Smoothie',
      mealType: 'snack',
      servingSize: '1 glass (~350ml)',
      calories: 310,
      macros: { protein: 24, carbs: 32, fats: 6, fiber: 8 },
      ingredients: ['Wild blueberries', 'Baby spinach', 'Oat milk', 'Organic chia seeds', 'Plant protein'],
      confidenceScore: 0.91,
      confidencePercentage: '91%',
      healthHighlights: 'Anthocyanins from blueberries and omega-3 alpha-linolenic acids reduce exercise oxidative stress.',
      disclaimer: 'Nutritional metrics are AI approximations based on visual recognition. Actual values vary based on ingredients and portion sizes.',
    },
  },
];

// Helper to get local date in YYYY-MM-DD without UTC day shifts
export const getLocalDateStr = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper to safely shift date string by N days in local calendar
export const shiftDateStr = (dateStr, days) => {
  if (!dateStr) return getLocalDateStr();
  const [year, month, day] = dateStr.split('-').map(Number);
  // Use noon (12:00) to eliminate any daylight saving or timezone boundary transitions
  const target = new Date(year, month - 1, day + days, 12, 0, 0);
  return getLocalDateStr(target);
};

// Helper to format date strings for display
export const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const targetDate = new Date(year, month - 1, day, 12, 0, 0);
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const diffTime = today.getTime() - targetDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  const options = { month: 'short', day: 'numeric' };
  const dateFormatted = targetDate.toLocaleDateString(undefined, options);

  if (diffDays === 0) return `Today, ${dateFormatted}`;
  if (diffDays === 1) return `Yesterday, ${dateFormatted}`;
  if (diffDays === -1) return `Tomorrow, ${dateFormatted}`;
  return `${targetDate.toLocaleDateString(undefined, { weekday: 'short' })}, ${dateFormatted}`;
};

export default function FoodDiaryView() {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Date selection state (YYYY-MM-DD in user's local timezone)
  const todayStr = getLocalDateStr(new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Data states
  const [meals, setMeals] = useState([]);
  const [summary, setSummary] = useState({
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFats: 0,
    totalFiber: 0,
    entryCount: 0,
    calorieTarget: user?.preferences?.calorieTarget || 2000,
    caloriePercentage: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);

  // Modal states
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logMode, setLogMode] = useState('search'); // 'search', 'barcode', 'vision', or 'manual'
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);

  // USDA Nutrition Database Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingNutrition, setSearchingNutrition] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchPagination, setSearchPagination] = useState({ page: 1, totalPages: 1, totalHits: 0 });
  const [searchError, setSearchError] = useState(null);
  const [selectedFoodDetail, setSelectedFoodDetail] = useState(null);
  const [loadingFoodDetail, setLoadingFoodDetail] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [selectedPortionId, setSelectedPortionId] = useState('100g');
  const [customPortionGrams, setCustomPortionGrams] = useState('100');
  const [scaledNutrients, setScaledNutrients] = useState({
    calories: null,
    protein: null,
    carbs: null,
    fats: null,
    fiber: null,
  });
  const [usdaMealType, setUsdaMealType] = useState('lunch');
  const [usdaNotes, setUsdaNotes] = useState('');
  const [savingUsda, setSavingUsda] = useState(false);
  const [saveSearchError, setSaveSearchError] = useState(null);

  // Barcode Scanner & Product Lookup States
  const [isBarcodeScannerModalOpen, setIsBarcodeScannerModalOpen] = useState(false);
  const [barcodeInputVal, setBarcodeInputVal] = useState('');
  const [lookingUpBarcode, setLookingUpBarcode] = useState(false);
  const [barcodeProduct, setBarcodeProduct] = useState(null);
  const [barcodeError, setBarcodeError] = useState(null);
  const [barcodePortionBasis, setBarcodePortionBasis] = useState('per100g'); // 'per100g' or 'perServing'
  const [barcodeServingCount, setBarcodeServingCount] = useState('1');
  const [barcodeGrams, setBarcodeGrams] = useState('100');
  const [scaledBarcodeNutrients, setScaledBarcodeNutrients] = useState({
    calories: null,
    protein: null,
    carbs: null,
    fats: null,
    fiber: null,
  });
  const [barcodeMealType, setBarcodeMealType] = useState('snack');
  const [barcodeNotes, setBarcodeNotes] = useState('');
  const [savingBarcode, setSavingBarcode] = useState(false);
  const [saveBarcodeError, setSaveBarcodeError] = useState(null);

  // Vision scanner states
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [visionError, setVisionError] = useState(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState(null);
  const [uploadedImageMimeType, setUploadedImageMimeType] = useState('image/jpeg');
  const [isSamplePreset, setIsSamplePreset] = useState(false);
  const [samplePresetLabel, setSamplePresetLabel] = useState('');
  const [saveVisionError, setSaveVisionError] = useState(null);

  // Editable Vision Result Form
  const [reviewFoodName, setReviewFoodName] = useState('');
  const [reviewMealType, setReviewMealType] = useState('lunch');
  const [reviewServingSize, setReviewServingSize] = useState('1 serving');
  const [reviewCalories, setReviewCalories] = useState('');
  const [reviewProtein, setReviewProtein] = useState('');
  const [reviewCarbs, setReviewCarbs] = useState('');
  const [reviewFats, setReviewFats] = useState('');
  const [reviewFiber, setReviewFiber] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingVision, setSavingVision] = useState(false);

  // Manual entry states
  const [manualName, setManualName] = useState('');
  const [manualType, setManualType] = useState('breakfast');
  const [manualServing, setManualServing] = useState('1 serving');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFats, setManualFats] = useState('');
  const [manualFiber, setManualFiber] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [savingManual, setSavingManual] = useState(false);
  const [saveManualError, setSaveManualError] = useState(null);

  // Load diary entries for selected date
  const fetchDiaryEntries = async (date) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.foodDiary.getByDate(date);
      setMeals(data.entries || []);
      setSummary(
        data.summary || {
          totalCalories: 0,
          totalProtein: 0,
          totalCarbs: 0,
          totalFats: 0,
          totalFiber: 0,
          entryCount: 0,
          calorieTarget: user?.preferences?.calorieTarget || 2000,
          caloriePercentage: 0,
        }
      );
    } catch (err) {
      console.error('Failed to load food diary:', err);
      setError('Could not retrieve food diary records from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiaryEntries(selectedDate);
  }, [selectedDate]);

  // Date Navigation handlers
  const handlePrevDay = () => {
    setSelectedDate((prev) => shiftDateStr(prev, -1));
  };

  const handleNextDay = () => {
    setSelectedDate((prev) => shiftDateStr(prev, 1));
  };

  const handleTodayClick = () => {
    setSelectedDate(todayStr);
  };

  // Helper for generating idempotent client request ID
  const generateRequestId = (prefix = 'req') =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  // -------------------------------------------------------------
  // USDA NUTRITION DATABASE LOGIC & PORTION SCALING
  // -------------------------------------------------------------
  const calculateScaledNutrients = (foodDetail, targetGrams) => {
    if (!foodDetail || !foodDetail.nutrients) return;
    const grams = parseFloat(targetGrams);
    if (!Number.isFinite(grams) || isNaN(grams) || grams <= 0) {
      setScaledNutrients({
        calories: null,
        protein: null,
        carbs: null,
        fats: null,
        fiber: null,
      });
      return;
    }

    const baseline = foodDetail.baselineGrams || 100;
    const multiplier = grams / baseline;

    const scale = (nutrientObj) => {
      if (!nutrientObj || nutrientObj.isMissing || nutrientObj.value === null) {
        return null; // Missing values remain null (never silently zero)
      }
      return Math.round(nutrientObj.value * multiplier * 10) / 10;
    };

    setScaledNutrients({
      calories: scale(foodDetail.nutrients.calories) !== null ? Math.round(scale(foodDetail.nutrients.calories)) : null,
      protein: scale(foodDetail.nutrients.protein),
      carbs: scale(foodDetail.nutrients.carbs),
      fats: scale(foodDetail.nutrients.fats),
      fiber: scale(foodDetail.nutrients.fiber),
    });
  };

  const handleSearchSubmit = async (e, pageNum = 1) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchingNutrition(true);
    setSearchError(null);
    setSelectedFoodDetail(null);

    try {
      const res = await api.nutrition.search(searchQuery.trim(), pageNum, 12);
      if (res && res.success) {
        setSearchResults(res.foods || []);
        setSearchPagination({
          page: res.page || 1,
          totalPages: res.totalPages || 1,
          totalHits: res.totalHits || 0,
        });
      } else {
        setSearchError(res?.message || 'No search results found.');
      }
    } catch (err) {
      console.error('Nutrition search error:', err);
      setSearchError(err.response?.data?.message || err.message || 'Unable to connect to USDA nutrition database.');
    } finally {
      setSearchingNutrition(false);
    }
  };

  const handleSelectFoodItem = async (food) => {
    setLoadingFoodDetail(true);
    setDetailError(null);
    setSelectedFoodDetail(null);

    try {
      const details = await api.nutrition.getFoodDetails(food.fdcId);
      if (details && details.success) {
        setSelectedFoodDetail(details);
        // Default to portion if available, else 100g
        const defaultPortion = details.portionOptions?.find((p) => p.isDefault) || details.portionOptions?.[0];
        const initialPortionId = defaultPortion ? defaultPortion.id : '100g';
        const initialGrams = defaultPortion ? defaultPortion.gramWeight : 100;
        setSelectedPortionId(initialPortionId);
        setCustomPortionGrams(String(initialGrams));
        calculateScaledNutrients(details, initialGrams);
      } else {
        setDetailError('Failed to load full nutritional breakdown for this food.');
      }
    } catch (err) {
      console.error('Food detail error:', err);
      setDetailError(err.response?.data?.message || err.message || 'Unable to load food details.');
    } finally {
      setLoadingFoodDetail(false);
    }
  };

  const handlePortionOptionChange = (portionId) => {
    setSelectedPortionId(portionId);
    if (!selectedFoodDetail) return;

    const portion = selectedFoodDetail.portionOptions?.find((p) => p.id === portionId);
    if (portion) {
      setCustomPortionGrams(String(portion.gramWeight));
      calculateScaledNutrients(selectedFoodDetail, portion.gramWeight);
    }
  };

  const handleCustomGramsChange = (val) => {
    setCustomPortionGrams(val);
    setSelectedPortionId('custom');
    if (selectedFoodDetail) {
      calculateScaledNutrients(selectedFoodDetail, val);
    }
  };

  const handleSaveUsdaFood = async (e) => {
    e.preventDefault();
    if (!selectedFoodDetail || savingUsda) return;

    setSavingUsda(true);
    setSaveSearchError(null);

    const grams = parseFloat(customPortionGrams) || 100;
    const portionObj = selectedFoodDetail.portionOptions?.find((p) => p.id === selectedPortionId);
    const portionDesc = portionObj ? portionObj.label : `${grams}g`;

    const payload = {
      foodName: selectedFoodDetail.foodName,
      mealType: usdaMealType,
      date: selectedDate,
      servingSize: `${grams}g (${portionDesc})`,
      calories: scaledNutrients.calories !== null ? Math.max(0, scaledNutrients.calories) : 0,
      macros: {
        protein: scaledNutrients.protein !== null ? Math.max(0, scaledNutrients.protein) : 0,
        carbs: scaledNutrients.carbs !== null ? Math.max(0, scaledNutrients.carbs) : 0,
        fats: scaledNutrients.fats !== null ? Math.max(0, scaledNutrients.fats) : 0,
        fiber: scaledNutrients.fiber !== null ? Math.max(0, scaledNutrients.fiber) : 0,
      },
      notes: (usdaNotes.trim() + (selectedFoodDetail.isApproximateIndian ? ' [Approximate Indian Match]' : '')).trim(),
      source: 'usda',
      sourceDetails: {
        provider: 'USDA FoodData Central',
        externalId: String(selectedFoodDetail.fdcId),
        servingBasis: selectedFoodDetail.baselineBasis,
        brand: selectedFoodDetail.brand,
        completeness: 'Official USDA Record',
        isApproximate: Boolean(selectedFoodDetail.isApproximateIndian),
        originalNutrients: selectedFoodDetail.nutrients,
      },
      clientRequestId: generateRequestId('usda'),
    };

    try {
      await api.foodDiary.createEntry(payload);
      await fetchDiaryEntries(selectedDate);
      setIsLogModalOpen(false);
      setSelectedFoodDetail(null);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      console.error('Failed to save USDA food:', err);
      setSaveSearchError(err.response?.data?.message || 'Failed to save USDA food entry to diary.');
    } finally {
      setSavingUsda(false);
    }
  };

  // -------------------------------------------------------------
  // OPEN FOOD FACTS BARCODE LOGIC & SCALING
  // -------------------------------------------------------------
  const calculateBarcodeNutrients = (product, basis, servingCount, gramsVal) => {
    if (!product || !product.nutrients) return;

    if (basis === 'perServing' && product.nutrients.perServing?.calories?.value !== null) {
      const count = parseFloat(servingCount) || 1;
      const src = product.nutrients.perServing;
      const scale = (item) => (item?.value !== null && item?.value !== undefined ? Math.round(item.value * count * 10) / 10 : null);
      setScaledBarcodeNutrients({
        calories: scale(src.calories) !== null ? Math.round(scale(src.calories)) : null,
        protein: scale(src.protein),
        carbs: scale(src.carbs),
        fats: scale(src.fats),
        fiber: scale(src.fiber),
      });
    } else {
      // Scale per 100g
      const grams = parseFloat(gramsVal) || 100;
      const multiplier = grams / 100;
      const src = product.nutrients.per100g;
      const scale = (item) => (item?.value !== null && item?.value !== undefined ? Math.round(item.value * multiplier * 10) / 10 : null);
      setScaledBarcodeNutrients({
        calories: scale(src.calories) !== null ? Math.round(scale(src.calories)) : null,
        protein: scale(src.protein),
        carbs: scale(src.carbs),
        fats: scale(src.fats),
        fiber: scale(src.fiber),
      });
    }
  };

  const handleBarcodeLookup = async (code) => {
    if (!code) return;
    const clean = code.trim().replace(/[-\s]/g, '');
    setLookingUpBarcode(true);
    setBarcodeError(null);
    setBarcodeProduct(null);

    try {
      const res = await api.nutrition.lookupBarcode(clean);
      if (res && res.found && res.productName) {
        setBarcodeProduct(res);
        const hasServing = res.nutrients?.perServing?.calories?.value !== null;
        const initialBasis = hasServing ? 'perServing' : 'per100g';
        setBarcodePortionBasis(initialBasis);
        setBarcodeServingCount('1');
        const initialGrams = res.servingQuantity || 100;
        setBarcodeGrams(String(initialGrams));
        calculateBarcodeNutrients(res, initialBasis, 1, initialGrams);
      } else {
        setBarcodeError(res?.message || `Barcode ${clean} was not found in Open Food Facts.`);
      }
    } catch (err) {
      console.error('Barcode lookup error:', err);
      setBarcodeError(
        err.response?.data?.message || err.message || `Product with barcode ${clean} not found in database.`
      );
    } finally {
      setLookingUpBarcode(false);
    }
  };

  const handleBarcodeDetected = (code) => {
    setIsBarcodeScannerModalOpen(false);
    setLogMode('barcode');
    setIsLogModalOpen(true);
    setBarcodeInputVal(code);
    handleBarcodeLookup(code);
  };

  const handleSaveBarcodeProduct = async (e) => {
    e.preventDefault();
    if (!barcodeProduct || savingBarcode) return;

    setSavingBarcode(true);
    setSaveBarcodeError(null);

    const title = (barcodeProduct.brand ? `${barcodeProduct.brand} - ` : '') + barcodeProduct.productName;
    const servingLabel =
      barcodePortionBasis === 'perServing'
        ? `${barcodeServingCount} serving (${barcodeProduct.servingSize || 'standard portion'})`
        : `${barcodeGrams}g`;

    const payload = {
      foodName: title,
      mealType: barcodeMealType,
      date: selectedDate,
      servingSize: servingLabel,
      calories: scaledBarcodeNutrients.calories !== null ? Math.max(0, scaledBarcodeNutrients.calories) : 0,
      macros: {
        protein: scaledBarcodeNutrients.protein !== null ? Math.max(0, scaledBarcodeNutrients.protein) : 0,
        carbs: scaledBarcodeNutrients.carbs !== null ? Math.max(0, scaledBarcodeNutrients.carbs) : 0,
        fats: scaledBarcodeNutrients.fats !== null ? Math.max(0, scaledBarcodeNutrients.fats) : 0,
        fiber: scaledBarcodeNutrients.fiber !== null ? Math.max(0, scaledBarcodeNutrients.fiber) : 0,
      },
      notes: barcodeNotes.trim(),
      source: 'barcode',
      sourceDetails: {
        provider: 'Open Food Facts',
        externalId: barcodeProduct.barcode,
        servingBasis: barcodePortionBasis === 'perServing' ? 'Per Serving' : 'Per 100g',
        brand: barcodeProduct.brand,
        completeness: barcodeProduct.completeness?.isComplete ? 'Complete Facts' : 'Partial / Incomplete',
        isApproximate: false,
        originalNutrients: barcodeProduct.nutrients,
      },
      clientRequestId: generateRequestId('barcode'),
    };

    try {
      await api.foodDiary.createEntry(payload);
      await fetchDiaryEntries(selectedDate);
      setIsLogModalOpen(false);
      setBarcodeProduct(null);
      setBarcodeInputVal('');
    } catch (err) {
      console.error('Failed to save barcode product:', err);
      setSaveBarcodeError(err.response?.data?.message || 'Failed to save barcode product to diary.');
    } finally {
      setSavingBarcode(false);
    }
  };

  // Image Upload & Gemini Vision Analysis
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset previous errors and result states
    setVisionError(null);
    setSaveVisionError(null);
    setIsSamplePreset(false);

    if (!file.type.startsWith('image/')) {
      setVisionError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setVisionError('Image size exceeds 8MB. Please choose a smaller photo.');
      return;
    }

    const mime = file.type || 'image/jpeg';
    setUploadedImageMimeType(mime);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result;
      setUploadedImagePreview(base64Data);
      runVisionAnalysis(base64Data, mime);
    };
    reader.onerror = () => {
      setVisionError('Failed to read image file. Please try again.');
    };
    reader.readAsDataURL(file);
    // Reset input value so selecting the same file again triggers onChange
    e.target.value = '';
  };

  const runVisionAnalysis = async (imageData, mimeType) => {
    if (!imageData) return;
    setAnalyzingPhoto(true);
    setScanResult(null);
    setVisionError(null);
    setSaveVisionError(null);
    setIsSamplePreset(false);

    try {
      const res = await api.foodDiary.analyzeImage(imageData, mimeType || uploadedImageMimeType);
      if (res && res.success && res.data) {
        setIsSamplePreset(false);
        populateReviewForm(res.data);
      } else {
        setScanResult(null);
        setVisionError(
          res?.message || 'The uploaded photo could not be recognized as edible food. Please try a clearer angle or log manually.'
        );
      }
    } catch (err) {
      console.error('Vision API analysis failed:', err);
      // Strictly do NOT inject sample presets as fake analysis result
      setScanResult(null);
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        'AI photo scanner was unable to analyze this photo. The service may be busy, image unclear, or network offline.';
      setVisionError(errorMessage);
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  const handleSelectPreset = (preset) => {
    setVisionError(null);
    setSaveVisionError(null);
    setUploadedImagePreview(null);
    setAnalyzingPhoto(true);
    setScanResult(null);

    setTimeout(() => {
      setAnalyzingPhoto(false);
      setIsSamplePreset(true);
      setSamplePresetLabel(preset.label);
      populateReviewForm(preset.samplePayload);
    }, 350);
  };

  const populateReviewForm = (payload) => {
    setScanResult(payload);
    setReviewFoodName(payload.foodName || '');
    setReviewMealType(payload.mealType || 'lunch');
    setReviewServingSize(payload.servingSize || '1 standard portion');
    setReviewCalories(String(payload.calories ?? 350));
    setReviewProtein(String(payload.macros?.protein ?? 15));
    setReviewCarbs(String(payload.macros?.carbs ?? 45));
    setReviewFats(String(payload.macros?.fats ?? 12));
    setReviewFiber(String(payload.macros?.fiber ?? 6));
    setReviewNotes(payload.healthHighlights || '');
  };

  // Save confirmed AI scan entry to MongoDB
  const handleSaveScanResult = async (e) => {
    e.preventDefault();
    if (savingVision) return; // Prevent double submit
    if (!reviewFoodName.trim() || !reviewCalories) return;

    setSavingVision(true);
    setSaveVisionError(null);

    // Validate nutrition numbers on client before sending
    const parsedCal = parseInt(reviewCalories, 10);
    const parsedProt = Math.max(0, parseFloat(reviewProtein) || 0);
    const parsedCarb = Math.max(0, parseFloat(reviewCarbs) || 0);
    const parsedFat = Math.max(0, parseFloat(reviewFats) || 0);
    const parsedFib = Math.max(0, parseFloat(reviewFiber) || 0);

    if (isNaN(parsedCal) || parsedCal < 0 || parsedCal > 5000) {
      setSaveVisionError('Calories must be a valid number between 0 and 5000 kcal.');
      setSavingVision(false);
      return;
    }

    try {
      const newEntryPayload = {
        foodName: reviewFoodName.trim(),
        mealType: reviewMealType,
        date: selectedDate,
        servingSize: reviewServingSize.trim() || '1 serving',
        calories: parsedCal,
        macros: {
          protein: parsedProt,
          carbs: parsedCarb,
          fats: parsedFat,
          fiber: parsedFib,
        },
        notes: (reviewNotes.trim() + (isSamplePreset ? ' (Logged from demonstration sample)' : '')).trim(),
        source: isSamplePreset ? 'manual' : 'ai_vision',
        confidence: isSamplePreset ? null : (scanResult?.confidenceScore || 0.9),
        clientRequestId: generateRequestId('vision'),
      };

      await api.foodDiary.createEntry(newEntryPayload);
      await fetchDiaryEntries(selectedDate);

      // On successful save, close modal and clear form
      setIsLogModalOpen(false);
      setScanResult(null);
      setUploadedImagePreview(null);
      setVisionError(null);
      setSaveVisionError(null);
      setIsSamplePreset(false);
    } catch (err) {
      console.error('Failed to save AI food entry:', err);
      // Keep user's entered form values intact and display actionable error
      setSaveVisionError(err.response?.data?.message || err.message || 'Failed to save food entry to database.');
    } finally {
      setSavingVision(false);
    }
  };

  // Manual entry submission
  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (savingManual) return; // Prevent double submit
    if (!manualName.trim() || !manualCalories) return;

    setSavingManual(true);
    setSaveManualError(null);

    const parsedCal = parseInt(manualCalories, 10);
    const parsedProt = Math.max(0, parseFloat(manualProtein) || 0);
    const parsedCarb = Math.max(0, parseFloat(manualCarbs) || 0);
    const parsedFat = Math.max(0, parseFloat(manualFats) || 0);
    const parsedFib = Math.max(0, parseFloat(manualFiber) || 0);

    if (isNaN(parsedCal) || parsedCal < 0 || parsedCal > 5000) {
      setSaveManualError('Calories must be a valid number between 0 and 5000 kcal.');
      setSavingManual(false);
      return;
    }

    try {
      const newEntryPayload = {
        foodName: manualName.trim(),
        mealType: manualType,
        date: selectedDate,
        servingSize: manualServing.trim() || '1 serving',
        calories: parsedCal,
        macros: {
          protein: parsedProt,
          carbs: parsedCarb,
          fats: parsedFat,
          fiber: parsedFib,
        },
        notes: manualNotes.trim(),
        source: 'manual',
        clientRequestId: generateRequestId('manual'),
      };

      await api.foodDiary.createEntry(newEntryPayload);
      await fetchDiaryEntries(selectedDate);

      // On successful save, close modal and reset fields
      setIsLogModalOpen(false);
      setManualName('');
      setManualCalories('');
      setManualProtein('');
      setManualCarbs('');
      setManualFats('');
      setManualFiber('');
      setManualNotes('');
      setSaveManualError(null);
    } catch (err) {
      console.error('Failed to create manual entry:', err);
      // Keep user's entered form values completely intact!
      setSaveManualError(err.response?.data?.message || err.message || 'Failed to save entry to database.');
    } finally {
      setSavingManual(false);
    }
  };

  // Delete Meal
  const handleDeleteMeal = async (id) => {
    if (!window.confirm('Are you sure you want to remove this meal from your diary?')) return;
    try {
      await api.foodDiary.deleteEntry(id);
      await fetchDiaryEntries(selectedDate);
    } catch (err) {
      console.error('Failed to delete meal:', err);
      alert('Could not delete meal entry.');
    }
  };

  // Edit Meal
  const handleOpenEdit = (meal) => {
    setEditingMeal({
      ...meal,
      calories: meal.calories || '',
      protein: meal.macros?.protein ?? meal.protein ?? '',
      carbs: meal.macros?.carbs ?? meal.carbs ?? '',
      fats: meal.macros?.fats ?? meal.fats ?? '',
      fiber: meal.macros?.fiber ?? meal.fiber ?? '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingMeal || !editingMeal.foodName.trim()) return;

    try {
      await api.foodDiary.updateEntry(editingMeal._id, {
        foodName: editingMeal.foodName.trim(),
        mealType: editingMeal.mealType,
        servingSize: editingMeal.servingSize,
        calories: parseInt(editingMeal.calories, 10) || 0,
        macros: {
          protein: parseInt(editingMeal.protein, 10) || 0,
          carbs: parseInt(editingMeal.carbs, 10) || 0,
          fats: parseInt(editingMeal.fats, 10) || 0,
          fiber: parseInt(editingMeal.fiber, 10) || 0,
        },
        notes: editingMeal.notes || '',
      });
      setIsEditModalOpen(false);
      setEditingMeal(null);
      await fetchDiaryEntries(selectedDate);
    } catch (err) {
      console.error('Failed to update meal:', err);
      alert('Failed to update meal entry.');
    }
  };

  const calorieTarget = summary.calorieTarget || 2000;
  const caloriePercent = Math.min(100, Math.round((summary.totalCalories / calorieTarget) * 100));

  return (
    <div className="space-y-8 animate-fade-slide-up pb-16">
      
      {/* Top Breadcrumb */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50 rounded-lg px-1.5 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* ============================================================ */}
      {/* 1. VISUAL HEADER WITH DEDICATED AI FOOD DIARY FLAT-LAY       */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF4E8] text-[11px] font-bold text-[#D9A441]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Daily Food Log</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E293B] tracking-tight">
              Food Diary & Photo Scanner
            </h1>
            
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-xl">
              Track what you eat every day. Search for foods, scan barcodes, take a food photo, or type it in manually.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                onClick={() => {
                  setLogMode('search');
                  setIsLogModalOpen(true);
                  setSelectedFoodDetail(null);
                  setSearchError(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search Food</span>
              </button>

              <button
                onClick={() => {
                  setLogMode('barcode');
                  setIsLogModalOpen(true);
                  setBarcodeProduct(null);
                  setBarcodeError(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1E293B] hover:bg-[#0f172a] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <Barcode className="w-4 h-4" />
                <span>Scan Barcode</span>
              </button>

              <button
                onClick={() => {
                  setLogMode('vision');
                  setIsLogModalOpen(true);
                  setScanResult(null);
                  setVisionError(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF4E8] hover:bg-[#faebd0] text-[#D9A441] border border-[#D9A441]/30 text-xs font-bold shadow-2xs transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Food Photo Scan</span>
              </button>

              <button
                onClick={() => {
                  setLogMode('manual');
                  setIsLogModalOpen(true);
                  setSaveManualError(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F8FAF7] hover:bg-[#EBF1ED] text-[#1E293B] text-xs font-bold border border-gray-200/90 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#6B8E7B]" />
                <span>Type In Food</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-[#FAF4E8] group">
              {!imgError ? (
                <img
                  src={foodDiaryHeaderImg}
                  alt="Food photography with avocado toast, chia pudding, and daily food journal"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-tr from-[#FAF4E8] to-white text-center">
                  <BookOpen className="w-8 h-8 text-[#D9A441] mb-2" />
                  <span className="text-xs font-bold text-[#1E293B]">Daily Food Diary</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs">
                <span className="font-bold bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-md text-[11px]">
                  Food Diary
                </span>
                <span className="text-[10px] text-[#FAF4E8] font-semibold">
                  Smart Food Scanner
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. DATE NAVIGATOR & PROGRESS METRICS                         */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200/90 shadow-2xs space-y-6">
        
        {/* Date Selector Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handlePrevDay}
              className="p-2 rounded-xl text-gray-500 hover:text-[#1E293B] hover:bg-[#F8FAF7] transition-colors cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#6B8E7B]" />
              <div>
                <span className="text-xs font-extrabold text-[#1E293B] block">
                  {formatDateDisplay(selectedDate)}
                </span>
                <span className="text-[10px] text-[#64748B]">{selectedDate}</span>
              </div>
            </div>

            <button
              onClick={handleNextDay}
              className="p-2 rounded-xl text-gray-500 hover:text-[#1E293B] hover:bg-[#F8FAF7] transition-colors cursor-pointer"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {selectedDate !== todayStr && (
              <button
                onClick={handleTodayClick}
                className="px-2.5 py-1 text-[11px] font-bold text-[#6B8E7B] bg-[#EBF1ED] rounded-lg hover:bg-[#d8e6dc] transition-colors ml-1 cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          <div className="text-left sm:text-right flex items-center sm:block justify-between">
            <span className="text-xs text-[#64748B] block">Calories Today</span>
            <span className="text-base font-extrabold text-[#1E293B]">
              {summary.totalCalories} <span className="text-xs font-normal text-gray-400">/ {calorieTarget} kcal</span>
            </span>
          </div>
        </div>

        {/* Calorie Progress Bar */}
        <div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                caloriePercent > 105 ? 'bg-amber-500' : 'bg-gradient-to-r from-[#6B8E7B] to-[#567564]'
              }`}
              style={{ width: `${Math.min(100, caloriePercent)}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-[#64748B] mt-1.5 font-semibold">
            <span>{summary.totalCalories} eaten ({caloriePercent}%)</span>
            <span>{Math.max(0, calorieTarget - summary.totalCalories)} kcal left</span>
          </div>
        </div>

        {/* Macro Nutrients Distribution */}
        <div className="grid grid-cols-4 gap-3 pt-2 border-t border-gray-100">
          <div className="bg-[#F8FAF7] p-3 rounded-2xl text-center">
            <span className="text-[10px] text-[#64748B] block font-bold uppercase tracking-wider">Protein</span>
            <span className="text-base font-extrabold text-[#6B8E7B]">{summary.totalProtein}g</span>
          </div>
          <div className="bg-[#F8FAF7] p-3 rounded-2xl text-center">
            <span className="text-[10px] text-[#64748B] block font-bold uppercase tracking-wider">Carbs</span>
            <span className="text-base font-extrabold text-[#1E293B]">{summary.totalCarbs}g</span>
          </div>
          <div className="bg-[#F8FAF7] p-3 rounded-2xl text-center">
            <span className="text-[10px] text-[#64748B] block font-bold uppercase tracking-wider">Fats</span>
            <span className="text-base font-extrabold text-[#D9A441]">{summary.totalFats}g</span>
          </div>
          <div className="bg-[#F8FAF7] p-3 rounded-2xl text-center">
            <span className="text-[10px] text-[#64748B] block font-bold uppercase tracking-wider">Fiber</span>
            <span className="text-base font-extrabold text-emerald-700">{summary.totalFiber}g</span>
          </div>
        </div>

      </div>

      {/* ============================================================ */}
      {/* 3. LOGGED MEAL ENTRIES LIST                                  */}
      {/* ============================================================ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1E293B]">
            Food Logged for {formatDateDisplay(selectedDate)}
          </h2>
          <span className="text-xs text-[#64748B]">{meals.length} items added</span>
        </div>

        {loading ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 space-y-3">
            <RefreshCw className="w-6 h-6 text-[#6B8E7B] animate-spin mx-auto" />
            <p className="text-xs text-[#64748B] font-semibold">Loading your food log...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-50 rounded-2xl border border-red-200 text-center space-y-3">
            <AlertCircle className="w-6 h-6 text-red-600 mx-auto" />
            <p className="text-xs font-bold text-red-700">{error}</p>
            <button
              onClick={() => fetchDiaryEntries(selectedDate)}
              className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl"
            >
              Retry
            </button>
          </div>
        ) : meals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meals.map((meal) => {
              const proteinVal = meal.macros?.protein ?? meal.protein ?? 0;
              const carbsVal = meal.macros?.carbs ?? meal.carbs ?? 0;
              const fatsVal = meal.macros?.fats ?? meal.fats ?? 0;
              const fiberVal = meal.macros?.fiber ?? meal.fiber ?? 0;

              return (
                <div 
                  key={meal._id || meal.id}
                  className="bg-white rounded-3xl p-5 border border-gray-200/90 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#EBF1ED] text-[#6B8E7B]">
                        {meal.mealType || meal.type}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#64748B] font-semibold">{meal.time}</span>
                        <button
                          onClick={() => handleOpenEdit(meal)}
                          className="text-gray-400 hover:text-[#6B8E7B] p-1 rounded-lg transition-colors cursor-pointer"
                          title="Edit entry"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteMeal(meal._id || meal.id)}
                          className="text-gray-400 hover:text-red-600 p-1 rounded-lg transition-colors cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-[#1E293B] leading-snug">
                      {meal.foodName || meal.name}
                    </h3>
                    {meal.servingSize && (
                      <p className="text-[11px] text-[#64748B] mt-0.5">Portion: {meal.servingSize}</p>
                    )}

                    <div className="grid grid-cols-4 gap-2 my-3 text-center bg-[#F8FAF7] p-2 rounded-xl">
                      <div>
                        <span className="text-[9px] text-[#64748B] block">Calories</span>
                        <span className="text-xs font-bold text-[#1E293B]">{meal.calories}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-[#64748B] block">Protein</span>
                        <span className="text-xs font-bold text-[#6B8E7B]">{proteinVal}g</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-[#64748B] block">Carbs</span>
                        <span className="text-xs font-bold text-[#1E293B]">{carbsVal}g</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-[#64748B] block">Fats</span>
                        <span className="text-xs font-bold text-[#D9A441]">{fatsVal}g</span>
                      </div>
                    </div>

                    {meal.notes && (
                      <p className="text-[11px] text-[#64748B] italic bg-[#F8FAF7] px-2.5 py-1.5 rounded-lg mb-2">
                        "{meal.notes}"
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {meal.source === 'usda' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Food Database</span>
                        </span>
                      ) : meal.source === 'barcode' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/80">
                          <Barcode className="w-3.5 h-3.5 text-blue-600" />
                          <span>Barcode Scan</span>
                        </span>
                      ) : meal.source === 'ai_vision' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1E293B]">
                          📸 Photo Scan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-gray-600">
                          ✍️ Typed In
                        </span>
                      )}

                      {meal.sourceDetails?.isApproximate && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/80">
                          Approximate Match
                        </span>
                      )}
                    </div>

                    {meal.confidence && meal.source === 'ai_vision' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {Math.round(meal.confidence * 100)}% match
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-10 border border-dashed border-gray-200 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-[#1E293B]">Nothing logged yet for {formatDateDisplay(selectedDate)}</h3>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Add what you ate today by searching foods, scanning a barcode, taking a photo, or typing it in.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <button
                onClick={() => {
                  setLogMode('search');
                  setIsLogModalOpen(true);
                  setSelectedFoodDetail(null);
                  setSearchError(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6B8E7B] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Food</span>
              </button>
              <button
                onClick={() => {
                  setLogMode('barcode');
                  setIsLogModalOpen(true);
                  setBarcodeProduct(null);
                  setBarcodeError(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E293B] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                <Barcode className="w-3.5 h-3.5" />
                <span>Scan Barcode</span>
              </button>
              <button
                onClick={() => {
                  setLogMode('vision');
                  setIsLogModalOpen(true);
                  setScanResult(null);
                  setVisionError(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FAF4E8] text-[#D9A441] border border-[#D9A441]/30 text-xs font-bold rounded-xl cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Photo Scan</span>
              </button>
              <button
                onClick={() => {
                  setLogMode('manual');
                  setIsLogModalOpen(true);
                  setSaveManualError(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F8FAF7] border border-gray-200 text-[#1E293B] text-xs font-bold rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#6B8E7B]" />
                <span>Type In Food</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 4. LOG MEAL MODAL (SEARCH, BARCODE, VISION & MANUAL)         */}
      {/* ============================================================ */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] shadow-2xl border border-gray-200 animate-fade-slide-up flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#1E293B]">
                  {logMode === 'search'
                    ? 'Search for Food'
                    : logMode === 'barcode'
                    ? 'Scan Barcode'
                    : logMode === 'vision'
                    ? 'Scan Food Photo'
                    : 'Type In Food Manually'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {logMode === 'search'
                    ? 'Search thousands of foods to see calories, protein, carbs, and fat'
                    : logMode === 'barcode'
                    ? 'Scan a food package barcode using your camera or enter the number'
                    : logMode === 'vision'
                    ? 'Take or upload a photo of your food to estimate calories and nutrients'
                    : 'Type in the food name, portion, and calories yourself'}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsLogModalOpen(false);
                  setVisionError(null);
                  setSaveVisionError(null);
                  setSaveManualError(null);
                  setSearchError(null);
                  setSaveSearchError(null);
                  setBarcodeError(null);
                  setSaveBarcodeError(null);
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4-Way Mode Switcher Tabs */}
            <div className="px-5 sm:px-6 pt-4 shrink-0 bg-white">
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#F8FAF7] rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setLogMode('search');
                    setSearchError(null);
                    setSaveSearchError(null);
                  }}
                  className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer truncate px-1 text-center ${
                    logMode === 'search' ? 'bg-white text-[#1E293B] shadow-2xs' : 'text-[#64748B]'
                  }`}
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogMode('barcode');
                    setBarcodeError(null);
                    setSaveBarcodeError(null);
                  }}
                  className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer truncate px-1 text-center ${
                    logMode === 'barcode' ? 'bg-white text-[#1E293B] shadow-2xs' : 'text-[#64748B]'
                  }`}
                >
                  Barcode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogMode('vision');
                    setVisionError(null);
                    setSaveVisionError(null);
                  }}
                  className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer truncate px-1 text-center ${
                    logMode === 'vision' ? 'bg-white text-[#1E293B] shadow-2xs' : 'text-[#64748B]'
                  }`}
                >
                  AI Vision
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogMode('manual');
                    setSaveManualError(null);
                  }}
                  className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all cursor-pointer truncate px-1 text-center ${
                    logMode === 'manual' ? 'bg-white text-[#1E293B] shadow-2xs' : 'text-[#64748B]'
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-4 overscroll-contain">
              
              {/* ======================================================= */}
              {/* TAB 1: USDA NUTRITION DATABASE SEARCH                   */}
              {/* ======================================================= */}
              {logMode === 'search' && (
                <div className="space-y-4">
                  {!selectedFoodDetail ? (
                    <>
                      {/* Search Input Box */}
                      <form onSubmit={(e) => handleSearchSubmit(e, 1)} className="space-y-2.5">
                        <div className="relative">
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search foods (e.g., paneer, dal, oatmeal, salmon)..."
                            className="w-full px-4 py-2.5 pl-10 pr-20 bg-[#F8FAF7] border border-gray-200 rounded-2xl text-xs sm:text-sm focus:ring-2 focus:ring-[#6B8E7B]"
                          />
                          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                          <button
                            type="submit"
                            disabled={searchingNutrition || !searchQuery.trim()}
                            className="absolute right-1.5 top-1.5 px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                          >
                            {searchingNutrition ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Search'}
                          </button>
                        </div>

                        {/* Quick Suggestions Chips */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Quick:</span>
                          {SUGGESTED_SEARCHES.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setSearchQuery(tag);
                                setSearchingNutrition(true);
                                setSearchError(null);
                                api.nutrition
                                  .search(tag, 1, 12)
                                  .then((res) => {
                                    setSearchResults(res.foods || []);
                                    setSearchPagination({
                                      page: res.page || 1,
                                      totalPages: res.totalPages || 1,
                                      totalHits: res.totalHits || 0,
                                    });
                                  })
                                  .catch((err) => {
                                    setSearchError(err.response?.data?.message || err.message);
                                  })
                                  .finally(() => setSearchingNutrition(false));
                              }}
                              className="px-2.5 py-1 rounded-xl bg-[#F8FAF7] hover:bg-[#EBF1ED] border border-gray-200 text-[11px] font-semibold text-[#1E293B] transition-colors cursor-pointer"
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </form>

                      {/* Search Error Banner */}
                      {searchError && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          <span>{searchError}</span>
                        </div>
                      )}

                      {/* Searching Spinner */}
                      {searchingNutrition && (
                        <div className="p-8 text-center space-y-2 bg-[#F8FAF7] rounded-2xl border border-gray-100">
                          <RefreshCw className="w-6 h-6 text-[#6B8E7B] animate-spin mx-auto" />
                          <p className="text-xs font-bold text-[#1E293B]">Looking up food in the database...</p>
                          <p className="text-[10px] text-[#64748B]">Finding food details and nutrition numbers</p>
                        </div>
                      )}

                      {/* Search Results List */}
                      {!searchingNutrition && searchResults.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] text-[#64748B] font-semibold pb-1">
                            <span>{searchPagination.totalHits} foods found</span>
                            <span>Page {searchPagination.page} of {searchPagination.totalPages}</span>
                          </div>

                          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                            {searchResults.map((food) => (
                              <div
                                key={food.fdcId}
                                onClick={() => handleSelectFoodItem(food)}
                                className="p-3 bg-white hover:bg-[#F8FAF7] rounded-2xl border border-gray-200 hover:border-[#6B8E7B] transition-all cursor-pointer shadow-2xs space-y-1.5 group"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h4 className="text-xs sm:text-sm font-bold text-[#1E293B] group-hover:text-[#6B8E7B] transition-colors">
                                      {food.foodName}
                                    </h4>
                                    {food.brand && (
                                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mt-0.5">
                                        Brand: {food.brand}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EBF1ED] text-[#6B8E7B] shrink-0">
                                    {food.dataType}
                                  </span>
                                </div>

                                {food.isApproximateIndian && (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                                    <span>Closest Indian Dish Match</span>
                                  </div>
                                )}

                                <div className="flex items-center gap-3 text-[11px] text-[#64748B] pt-1">
                                  <span>
                                    <strong className="text-[#1E293B]">
                                      {food.nutrients.calories.isMissing ? '—' : food.nutrients.calories.value}
                                    </strong>{' '}
                                    kcal
                                  </span>
                                  <span>P: {food.nutrients.protein.isMissing ? '—' : `${food.nutrients.protein.value}g`}</span>
                                  <span>C: {food.nutrients.carbs.isMissing ? '—' : `${food.nutrients.carbs.value}g`}</span>
                                  <span>F: {food.nutrients.fats.isMissing ? '—' : `${food.nutrients.fats.value}g`}</span>
                                  <span className="text-[10px] text-gray-400 ml-auto">({food.servingBasis})</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Pagination Stepper */}
                          {searchPagination.totalPages > 1 && (
                            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                              <button
                                type="button"
                                disabled={searchPagination.page <= 1 || searchingNutrition}
                                onClick={() => handleSearchSubmit(null, searchPagination.page - 1)}
                                className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-[#1E293B] hover:bg-[#F8FAF7] disabled:opacity-40 cursor-pointer"
                              >
                                Previous
                              </button>
                              <span className="text-xs text-[#64748B] font-semibold">
                                Page {searchPagination.page} of {searchPagination.totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={searchPagination.page >= searchPagination.totalPages || searchingNutrition}
                                onClick={() => handleSearchSubmit(null, searchPagination.page + 1)}
                                className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-[#1E293B] hover:bg-[#F8FAF7] disabled:opacity-40 cursor-pointer"
                              >
                                Next
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    /* Selected Food Details & Portion Calculator */
                    <form onSubmit={handleSaveUsdaFood} className="space-y-4 animate-fade-slide-up">
                      <button
                        type="button"
                        onClick={() => setSelectedFoodDetail(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B8E7B] hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to search results</span>
                      </button>

                      {/* Food Header Card */}
                      <div className="p-4 bg-[#F8FAF7] rounded-2xl border border-gray-200/80 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-extrabold text-[#1E293B] leading-snug">
                              {selectedFoodDetail.foodName}
                            </h4>
                            {selectedFoodDetail.brand && (
                              <span className="text-[11px] font-bold text-gray-500 block">
                                {selectedFoodDetail.brand}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EBF1ED] text-[#6B8E7B]">
                            {selectedFoodDetail.dataType}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500">
                          Based on standard serving: <strong className="text-[#1E293B]">{selectedFoodDetail.baselineBasis}</strong>
                        </p>
                      </div>

                      {/* Indian Culinary Approximation Notice */}
                      {selectedFoodDetail.isApproximateIndian && (
                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{selectedFoodDetail.indianMatchNotice}</span>
                        </div>
                      )}

                      {/* Portion & Quantity Selector */}
                      <div className="bg-[#F8FAF7] p-4 rounded-2xl border border-[#6B8E7B]/30 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E293B]">
                          <Sliders className="w-4 h-4 text-[#6B8E7B]" />
                          <span>Choose How Much You Ate</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Standard Portions</label>
                            <select
                              value={selectedPortionId}
                              onChange={(e) => handlePortionOptionChange(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                            >
                              {selectedFoodDetail.portionOptions.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                              <option value="custom">Custom weight in grams</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Weight in Grams (g)</label>
                            <input
                              type="number"
                              min="1"
                              max="5000"
                              value={customPortionGrams}
                              onChange={(e) => handleCustomGramsChange(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                            />
                          </div>
                        </div>

                        {/* Proportional Scaled Nutrition Facts */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#64748B] mb-1.5">
                            <span>Nutrition for {customPortionGrams || 0}g:</span>
                            <span className="text-[10px] text-gray-400">Calculated automatically</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                            <div className="p-2.5 bg-white rounded-xl border border-gray-200/80">
                              <span className="text-[10px] text-[#64748B] block font-bold">Calories</span>
                              <span className="text-sm font-extrabold text-[#1E293B]">
                                {scaledNutrients.calories !== null ? `${scaledNutrients.calories} kcal` : 'Not listed'}
                              </span>
                            </div>
                            <div className="p-2.5 bg-white rounded-xl border border-gray-200/80">
                              <span className="text-[10px] text-[#64748B] block font-bold">Protein</span>
                              <span className="text-sm font-extrabold text-[#6B8E7B]">
                                {scaledNutrients.protein !== null ? `${scaledNutrients.protein}g` : 'Not listed'}
                              </span>
                            </div>
                            <div className="p-2.5 bg-white rounded-xl border border-gray-200/80">
                              <span className="text-[10px] text-[#64748B] block font-bold">Carbs</span>
                              <span className="text-sm font-extrabold text-[#1E293B]">
                                {scaledNutrients.carbs !== null ? `${scaledNutrients.carbs}g` : 'Not listed'}
                              </span>
                            </div>
                            <div className="p-2.5 bg-white rounded-xl border border-gray-200/80">
                              <span className="text-[10px] text-[#64748B] block font-bold">Total Fat</span>
                              <span className="text-sm font-extrabold text-[#D9A441]">
                                {scaledNutrients.fats !== null ? `${scaledNutrients.fats}g` : 'Not listed'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Meal Time</label>
                          <select
                            value={usdaMealType}
                            onChange={(e) => setUsdaMealType(e.target.value)}
                            className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                          >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="dinner">Dinner</option>
                            <option value="snack">Snack</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Notes (Optional)</label>
                          <input
                            type="text"
                            placeholder="Add notes about your meal..."
                            value={usdaNotes}
                            onChange={(e) => setUsdaNotes(e.target.value)}
                            className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      {saveSearchError && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span>{saveSearchError}</span>
                        </div>
                      )}

                      {/* Sticky Footer Save Action */}
                      <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-2 pb-1 z-10 border-t border-gray-100">
                        <button
                          type="submit"
                          disabled={savingUsda}
                          className="w-full py-3 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                        >
                          {savingUsda && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                          <span>{savingUsda ? 'Saving...' : 'Save to Food Diary'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* ======================================================= */}
              {/* TAB 2: PACKAGED FOOD BARCODE LOOKUP (OPEN FOOD FACTS)   */}
              {/* ======================================================= */}
              {logMode === 'barcode' && (
                <div className="space-y-4">
                  {!barcodeProduct ? (
                    <>
                      {/* Barcode Camera Launch Trigger Card */}
                      <div className="p-6 border-2 border-dashed border-[#1E293B]/20 rounded-2xl bg-[#F8FAF7] text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#1E293B]/10 text-[#1E293B] flex items-center justify-center mx-auto">
                          <Barcode className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#1E293B]">Scan Barcode with Camera</h4>
                          <p className="text-[11px] text-[#64748B]">Hold any packaged food box, can, or bottle barcode up to your camera</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsBarcodeScannerModalOpen(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0f172a] text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Open Camera to Scan</span>
                        </button>
                      </div>

                      <div className="relative flex items-center justify-center">
                        <div className="border-t border-gray-200 w-full" />
                        <span className="bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 absolute">
                          Or Type Barcode Number
                        </span>
                      </div>

                      {/* Manual Barcode Input Form */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleBarcodeLookup(barcodeInputVal);
                        }}
                        className="space-y-2.5"
                      >
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={barcodeInputVal}
                            onChange={(e) => setBarcodeInputVal(e.target.value)}
                            placeholder="e.g. 3017620422003 or 011110038364..."
                            className="w-full px-4 py-2.5 pl-10 pr-24 bg-[#F8FAF7] border border-gray-200 rounded-2xl text-xs sm:text-sm font-mono tracking-wider focus:ring-2 focus:ring-[#6B8E7B]"
                          />
                          <Barcode className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                          <button
                            type="submit"
                            disabled={lookingUpBarcode || !barcodeInputVal.trim()}
                            className="absolute right-1.5 top-1.5 px-3 py-1.5 bg-[#1E293B] hover:bg-[#0f172a] text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                          >
                            {lookingUpBarcode ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Find Item'}
                          </button>
                        </div>
                      </form>

                      {/* Looking up Spinner */}
                      {lookingUpBarcode && (
                        <div className="p-8 text-center space-y-2 bg-[#F8FAF7] rounded-2xl border border-gray-100">
                          <RefreshCw className="w-6 h-6 text-[#1E293B] animate-spin mx-auto" />
                          <p className="text-xs font-bold text-[#1E293B]">Looking up food package...</p>
                          <p className="text-[10px] text-[#64748B]">Getting product details and nutrition information</p>
                        </div>
                      )}

                      {/* Barcode Not Found or Error Alert */}
                      {barcodeError && (
                        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-3 animate-fade-slide-up">
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold block text-amber-950">Food Item Notice</span>
                              <span className="text-[11px] text-amber-800 leading-relaxed block mt-0.5">{barcodeError}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200/60">
                            <button
                              type="button"
                              onClick={() => {
                                setLogMode('search');
                                setBarcodeError(null);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white text-[11px] font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                            >
                              <Search className="w-3.5 h-3.5" />
                              <span>Search Food Database</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLogMode('manual');
                                setBarcodeError(null);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100/50 text-amber-900 text-[11px] font-bold rounded-xl transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#6B8E7B]" />
                              <span>Type In Details Yourself</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    /* Barcode Product Details Form */
                    <form onSubmit={handleSaveBarcodeProduct} className="space-y-4 animate-fade-slide-up">
                      <button
                        type="button"
                        onClick={() => setBarcodeProduct(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E293B] hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Scan or type another barcode</span>
                      </button>

                      {/* Product Overview Card */}
                      <div className="p-4 bg-[#F8FAF7] rounded-2xl border border-gray-200/80 flex items-start gap-3.5">
                        {barcodeProduct.imageUrl && (
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0">
                            <img src={barcodeProduct.imageUrl} alt={barcodeProduct.productName} className="w-full h-full object-contain" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-extrabold text-[#1E293B] leading-snug truncate">
                            {barcodeProduct.productName}
                          </h4>
                          {barcodeProduct.brand && (
                            <span className="text-[11px] font-bold text-gray-500 block">
                              {barcodeProduct.brand}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-400 font-mono block mt-0.5">
                            Barcode: {barcodeProduct.barcode}
                          </span>
                        </div>
                      </div>

                      {/* Completeness Banner */}
                      <div className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                        barcodeProduct.completeness?.isComplete
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}>
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{barcodeProduct.completeness?.notice}</span>
                      </div>

                      {/* Portion Basis & Multiplier */}
                      <div className="bg-[#F8FAF7] p-4 rounded-2xl border border-gray-200/80 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1E293B]">How Much You Ate</span>
                          {barcodeProduct.servingSize && (
                            <span className="text-[10px] text-[#64748B]">Package serving size: {barcodeProduct.servingSize}</span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setBarcodePortionBasis('perServing');
                              calculateBarcodeNutrients(barcodeProduct, 'perServing', barcodeServingCount, barcodeGrams);
                            }}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                              barcodePortionBasis === 'perServing'
                                ? 'bg-white border-[#1E293B] text-[#1E293B] shadow-2xs'
                                : 'bg-transparent border-gray-200 text-gray-500'
                            }`}
                          >
                            By Serving
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBarcodePortionBasis('per100g');
                              calculateBarcodeNutrients(barcodeProduct, 'per100g', barcodeServingCount, barcodeGrams);
                            }}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                              barcodePortionBasis === 'per100g'
                                ? 'bg-white border-[#1E293B] text-[#1E293B] shadow-2xs'
                                : 'bg-transparent border-gray-200 text-gray-500'
                            }`}
                          >
                            By 100g
                          </button>
                        </div>

                        {barcodePortionBasis === 'perServing' ? (
                          <div>
                            <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Number of Servings</label>
                            <input
                              type="number"
                              min="0.25"
                              max="20"
                              step="0.25"
                              value={barcodeServingCount}
                              onChange={(e) => {
                                setBarcodeServingCount(e.target.value);
                                calculateBarcodeNutrients(barcodeProduct, 'perServing', e.target.value, barcodeGrams);
                              }}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Weight in Grams (g)</label>
                            <input
                              type="number"
                              min="1"
                              max="5000"
                              value={barcodeGrams}
                              onChange={(e) => {
                                setBarcodeGrams(e.target.value);
                                calculateBarcodeNutrients(barcodeProduct, 'per100g', barcodeServingCount, e.target.value);
                              }}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                            />
                          </div>
                        )}

                        {/* Calculated Nutrition Summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center pt-1">
                          <div className="p-2 bg-white rounded-xl border border-gray-200">
                            <span className="text-[10px] text-[#64748B] block font-bold">Calories</span>
                            <span className="text-xs font-extrabold text-[#1E293B]">
                              {scaledBarcodeNutrients.calories !== null ? `${scaledBarcodeNutrients.calories} kcal` : 'Not listed'}
                            </span>
                          </div>
                          <div className="p-2 bg-white rounded-xl border border-gray-200">
                            <span className="text-[10px] text-[#64748B] block font-bold">Protein</span>
                            <span className="text-xs font-extrabold text-[#6B8E7B]">
                              {scaledBarcodeNutrients.protein !== null ? `${scaledBarcodeNutrients.protein}g` : 'Not listed'}
                            </span>
                          </div>
                          <div className="p-2 bg-white rounded-xl border border-gray-200">
                            <span className="text-[10px] text-[#64748B] block font-bold">Carbs</span>
                            <span className="text-xs font-extrabold text-[#1E293B]">
                              {scaledBarcodeNutrients.carbs !== null ? `${scaledBarcodeNutrients.carbs}g` : 'Not listed'}
                            </span>
                          </div>
                          <div className="p-2 bg-white rounded-xl border border-gray-200">
                            <span className="text-[10px] text-[#64748B] block font-bold">Fats</span>
                            <span className="text-xs font-extrabold text-[#D9A441]">
                              {scaledBarcodeNutrients.fats !== null ? `${scaledBarcodeNutrients.fats}g` : 'Not listed'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Meal Time</label>
                          <select
                            value={barcodeMealType}
                            onChange={(e) => setBarcodeMealType(e.target.value)}
                            className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                          >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="dinner">Dinner</option>
                            <option value="snack">Snack</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Notes (Optional)</label>
                          <input
                            type="text"
                            placeholder="Add notes..."
                            value={barcodeNotes}
                            onChange={(e) => setBarcodeNotes(e.target.value)}
                            className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      {saveBarcodeError && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span>{saveBarcodeError}</span>
                        </div>
                      )}

                      {/* Sticky Footer Save Action */}
                      <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-2 pb-1 z-10 border-t border-gray-100">
                        <button
                          type="submit"
                          disabled={savingBarcode}
                          className="w-full py-3 rounded-xl bg-[#1E293B] hover:bg-[#0f172a] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                        >
                          {savingBarcode && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                          <span>{savingBarcode ? 'Saving...' : 'Save to Food Diary'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* ======================================================= */}
              {/* TAB 3: GEMINI AI MULTIMODAL PHOTO VISION (EXISTING)    */}
              {/* ======================================================= */}
              {logMode === 'vision' && (
                <div className="space-y-4">
                  
                  {/* File & Native Camera Upload Inputs */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileUpload}
                  />

                  {/* Upload Dropzone Box */}
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-5 sm:p-6 border-2 border-dashed border-[#6B8E7B]/40 hover:border-[#6B8E7B] rounded-2xl bg-[#F8FAF7] text-center cursor-pointer transition-colors space-y-3 group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#1E293B] block">
                        Take or upload a photo of your food
                      </span>
                      <span className="text-[10px] text-[#64748B]">JPEG, PNG, WebP up to 8MB</span>
                    </div>

                    {/* Dual Action Buttons: Mobile Camera + File Browser */}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          cameraInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Take Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#EBF1ED] text-[#1E293B] border border-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#6B8E7B]" />
                        <span>Choose Photo</span>
                      </button>
                    </div>
                  </div>

                  {/* Uploaded Image Preview */}
                  {uploadedImagePreview && (
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                      <img src={uploadedImagePreview} alt="Uploaded meal" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setUploadedImagePreview(null);
                          setScanResult(null);
                          setVisionError(null);
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-black transition-colors cursor-pointer"
                        title="Remove uploaded image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Vision Error with Actionable Retry and Manual Fallback */}
                  {visionError && !scanResult && (
                    <div className="p-4 bg-amber-50/90 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-3 animate-fade-slide-up">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block text-amber-950">Could Not Read Photo</span>
                          <span className="text-[11px] text-amber-800 leading-relaxed block mt-0.5">{visionError}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200/60">
                        {uploadedImagePreview && (
                          <button
                            type="button"
                            onClick={() => runVisionAnalysis(uploadedImagePreview, uploadedImageMimeType)}
                            disabled={analyzingPhoto}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white text-[11px] font-bold rounded-xl transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${analyzingPhoto ? 'animate-spin' : ''}`} />
                            <span>Try Photo Again</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setLogMode('manual');
                            setVisionError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100/50 text-amber-900 text-[11px] font-bold rounded-xl transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#6B8E7B]" />
                          <span>Type In Details Yourself</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Analyzing Spinner */}
                  {analyzingPhoto && (
                    <div className="p-6 bg-[#F8FAF7] rounded-2xl text-center space-y-2 border border-gray-100">
                      <RefreshCw className="w-6 h-6 text-[#6B8E7B] animate-spin mx-auto" />
                      <p className="text-xs font-bold text-[#1E293B]">Looking at your food photo...</p>
                      <p className="text-[10px] text-[#64748B]">Finding foods and estimating calories and nutrition</p>
                    </div>
                  )}

                  {/* Sample Demonstration Plates (Explicitly labeled) */}
                  {!scanResult && !analyzingPhoto && (
                    <div className="pt-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-[#1E293B]">
                          Or pick an example meal:
                        </span>
                        <span className="text-[10px] text-[#64748B] bg-gray-100 px-2 py-0.5 rounded-md font-semibold">
                          Example Meals
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {SAMPLE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectPreset(preset)}
                            className="p-2.5 rounded-2xl border text-left transition-all cursor-pointer bg-white border-gray-200 text-[#64748B] hover:border-[#6B8E7B] hover:bg-[#F8FAF7]"
                          >
                            <span className="text-base block mb-1">{preset.emoji}</span>
                            <span className="text-xs font-bold block leading-tight text-[#1E293B]">{preset.label}</span>
                            <span className="text-[10px] text-gray-400">{preset.samplePayload.calories} kcal</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Review & Edit AI Scan Result Form */}
                  {scanResult && !analyzingPhoto && (
                    <form onSubmit={handleSaveScanResult} className="bg-[#F8FAF7] p-4 sm:p-5 rounded-2xl border border-[#6B8E7B]/30 space-y-3.5 animate-fade-slide-up">
                      <div className="flex items-center justify-between pb-2 border-b border-gray-200/80">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E293B]">
                          <Sparkles className="w-4 h-4 text-[#D9A441]" />
                          <span>Check and Save Meal Details</span>
                        </div>
                        {scanResult.confidencePercentage && !isSamplePreset && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                            {scanResult.confidencePercentage} Match
                          </span>
                        )}
                      </div>

                      {/* Explicit Demo Pill if Selected from Presets */}
                      {isSamplePreset && (
                        <div className="p-2.5 bg-blue-50/90 rounded-xl border border-blue-200/80 text-[11px] text-blue-900 flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold">Example Meal: {samplePresetLabel}</span>
                            <span className="block text-[10px] text-blue-800 mt-0.5">
                              This is an example meal. You can change any numbers before saving.
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Uncertainty Disclaimer */}
                      <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200/60 text-[10px] text-amber-900 flex items-start gap-2">
                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{scanResult.disclaimer}</span>
                      </div>

                      {/* Save Error Banner if API submission fails */}
                      {saveVisionError && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span>{saveVisionError}</span>
                        </div>
                      )}

                      <div>
                        <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Food Name</label>
                        <input
                          type="text"
                          required
                          value={reviewFoodName}
                          onChange={(e) => setReviewFoodName(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#6B8E7B]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Meal Time</label>
                          <select
                            value={reviewMealType}
                            onChange={(e) => setReviewMealType(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm"
                          >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="dinner">Dinner</option>
                            <option value="snack">Snack</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Portion Size</label>
                          <input
                            type="text"
                            value={reviewServingSize}
                            onChange={(e) => setReviewServingSize(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm"
                          />
                        </div>
                      </div>

                      {/* Responsive Macronutrients Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="text-[10px] font-bold text-[#64748B] block mb-0.5">Calories</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="5000"
                            value={reviewCalories}
                            onChange={(e) => setReviewCalories(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-center"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#64748B] block mb-0.5">Protein (g)</label>
                          <input
                            type="number"
                            min="0"
                            value={reviewProtein}
                            onChange={(e) => setReviewProtein(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-center text-[#6B8E7B]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#64748B] block mb-0.5">Carbs (g)</label>
                          <input
                            type="number"
                            min="0"
                            value={reviewCarbs}
                            onChange={(e) => setReviewCarbs(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-center"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-[#64748B] block mb-0.5">Fats (g)</label>
                          <input
                            type="number"
                            min="0"
                            value={reviewFats}
                            onChange={(e) => setReviewFats(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-center text-[#D9A441]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#1E293B] block mb-1">Notes (Optional)</label>
                        <input
                          type="text"
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          placeholder="Add notes about your meal..."
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm"
                        />
                      </div>

                      {/* Sticky Footer Confirm Action */}
                      <div className="sticky bottom-0 bg-[#F8FAF7]/95 backdrop-blur-xs pt-2 pb-1 z-10 border-t border-gray-200/60">
                        <button
                          type="submit"
                          disabled={savingVision}
                          className="w-full py-3 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                        >
                          {savingVision && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                          <span>{savingVision ? 'Saving...' : 'Save to Food Diary'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* ======================================================= */}
              {/* TAB 4: MANUAL MEAL ENTRY (EXISTING)                    */}
              {/* ======================================================= */}
              {logMode === 'manual' && (
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  {/* Save Error Banner if manual API submission fails */}
                  {saveManualError && (
                    <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{saveManualError}</span>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-[#1E293B] block mb-1">Food or Meal Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rice and Dal with Salad"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#6B8E7B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-[#1E293B] block mb-1">Meal Time</label>
                      <select
                        value={manualType}
                        onChange={(e) => setManualType(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs sm:text-sm"
                      >
                        <option value="breakfast">Breakfast</option>
                        <option value="lunch">Lunch</option>
                        <option value="dinner">Dinner</option>
                        <option value="snack">Snack</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1E293B] block mb-1">Portion Size</label>
                      <input
                        type="text"
                        placeholder="e.g. 1 bowl (~300g)"
                        value={manualServing}
                        onChange={(e) => setManualServing(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-[#64748B] block mb-1">Calories</label>
                      <input
                        type="number"
                        required
                        min="0"
                        max="5000"
                        placeholder="450"
                        value={manualCalories}
                        onChange={(e) => setManualCalories(e.target.value)}
                        className="w-full px-2 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#64748B] block mb-1">Protein (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="25"
                        value={manualProtein}
                        onChange={(e) => setManualProtein(e.target.value)}
                        className="w-full px-2 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#64748B] block mb-1">Carbs (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="40"
                        value={manualCarbs}
                        onChange={(e) => setManualCarbs(e.target.value)}
                        className="w-full px-2 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#64748B] block mb-1">Fats (g)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="15"
                        value={manualFats}
                        onChange={(e) => setManualFats(e.target.value)}
                        className="w-full px-2 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#1E293B] block mb-1">Notes (Optional)</label>
                    <input
                      type="text"
                      placeholder="Optional notes or ingredients..."
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      className="w-full px-3.5 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs sm:text-sm"
                    />
                  </div>

                  {/* Sticky Footer Manual Action */}
                  <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-2 pb-1 z-10 border-t border-gray-100">
                    <button
                      type="submit"
                      disabled={savingManual}
                      className="w-full py-3 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                    >
                      {savingManual && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>{savingManual ? 'Saving...' : 'Save to Food Diary'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Barcode Scanner Native Camera Modal */}
      <BarcodeScannerModal
        isOpen={isBarcodeScannerModalOpen}
        onClose={() => setIsBarcodeScannerModalOpen(false)}
        onDetected={handleBarcodeDetected}
      />

      {/* ============================================================ */}
      {/* 5. EDIT MEAL MODAL                                           */}
      {/* ============================================================ */}
      {isEditModalOpen && editingMeal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-200 animate-fade-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1E293B]">Edit Food Entry</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Food or Meal Name</label>
                <input
                  type="text"
                  required
                  value={editingMeal.foodName}
                  onChange={(e) => setEditingMeal({ ...editingMeal, foodName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Meal Time</label>
                  <select
                    value={editingMeal.mealType}
                    onChange={(e) => setEditingMeal({ ...editingMeal, mealType: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Calories</label>
                  <input
                    type="number"
                    required
                    value={editingMeal.calories}
                    onChange={(e) => setEditingMeal({ ...editingMeal, calories: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs font-bold text-center"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#64748B] block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    value={editingMeal.protein}
                    onChange={(e) => setEditingMeal({ ...editingMeal, protein: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center text-[#6B8E7B] font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#64748B] block mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    value={editingMeal.carbs}
                    onChange={(e) => setEditingMeal({ ...editingMeal, carbs: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#64748B] block mb-1">Fats (g)</label>
                  <input
                    type="number"
                    value={editingMeal.fats}
                    onChange={(e) => setEditingMeal({ ...editingMeal, fats: e.target.value })}
                    className="w-full px-2 py-1.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs text-center text-[#D9A441] font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={editingMeal.notes || ''}
                  onChange={(e) => setEditingMeal({ ...editingMeal, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#1E293B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-xs font-bold text-white"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
