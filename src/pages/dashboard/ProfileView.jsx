import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, Mail, ShieldCheck, ArrowLeft, CheckCircle2, AlertCircle, 
  Save, X, Sparkles, Target, Edit3, XCircle, 
  Activity, DollarSign, Heart, Lock, Calendar, RefreshCw, Check,
  Globe, Users, Utensils, Minus, Plus, Image as ImageIcon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { formatWholeCurrency } from '../../utils/currency';

// High-resolution photography assets for dashboard hero preference
import foodBowlImg from '../../assets/food-bowl.jpg';
import mealPlannerImg from '../../assets/dashboard/meal-planner.jpg';

const HERO_PHOTO_OPTIONS = [
  {
    id: 'food-bowl',
    name: 'Wholesome Fresh Bowl',
    desc: 'Nutrient-rich Mediterranean grain, avocado, chickpeas, and fresh greens',
    src: foodBowlImg,
  },
  {
    id: 'couple',
    name: 'Mindful Dining',
    desc: 'Couple enjoying a healthy breakfast together in a sunny kitchen',
    src: '/assets/wellnsync-couple-hero.jpg',
  },
  {
    id: 'meal-prep',
    name: 'Balanced Kitchen Table',
    desc: 'Pan-seared salmon with roasted sweet potatoes, bok choy, and quinoa',
    src: mealPlannerImg,
  },
];

// Preset options matching WellSync clinical wellness architecture
const DIETARY_PREFERENCES = [
  { id: 'Vegetarian', label: 'Vegetarian', desc: 'Vegetables, grains, and milk products; no meat or fish' },
  { id: 'Vegan', label: 'Vegan', desc: 'Only plant food; no milk, eggs, or meat' },
  { id: 'Eggetarian', label: 'Eggetarian', desc: 'Vegetarian food plus eggs; no meat or fish' },
  { id: 'Pescatarian', label: 'Pescatarian', desc: 'Vegetables, grains, and fish; no poultry or red meat' },
  { id: 'Non-Vegetarian', label: 'Non-Vegetarian', desc: 'Includes chicken, meat, fish, and vegetables' },
  { id: 'Jain', label: 'Jain Vegetarian', desc: 'Vegetarian food without onions, garlic, or root vegetables' },
];

const PREFERRED_DIET_TYPES = [
  { id: 'Balanced / Whole Food', label: 'Balanced / Whole Food', desc: 'A healthy balance of vegetables, protein, and grains' },
  { id: 'High Protein', label: 'High Protein', desc: 'More protein to keep you full and build strength' },
  { id: 'Keto / Low-Carb', label: 'Keto / Low-Carb', desc: 'Less carbs and more healthy fats like nuts and seeds' },
  { id: 'Mediterranean', label: 'Mediterranean', desc: 'Olive oil, beans, whole grains, nuts, and fresh herbs' },
  { id: 'Plant-Based', label: 'Plant-Based', desc: 'Lots of beans, lentils, seasonal vegetables, and greens' },
  { id: 'Intermittent Fasting', label: 'Intermittent Fasting', desc: 'Eat during set hours of the day (like 8 hours on, 16 hours fast)' },
];

const FOOD_CULTURES = [
  {
    id: 'Indian',
    label: 'Indian',
    tag: 'Regional Indian Cuisines',
    desc: 'Celebrates diverse regional culinary traditions across North, South, Western, and Eastern India with authentic spices and wholesome ingredients.',
  },
  {
    id: 'Western / International',
    label: 'Western / International',
    tag: 'Global International Cuisines',
    desc: 'Italian, Mexican, Mediterranean, East Asian, and Continental recipes prepared with fresh herbs, olive oils, and global aromatics.',
  },
  {
    id: 'Mixed',
    label: 'Mixed',
    tag: 'Indian & Global Harmony',
    desc: 'A vibrant combination rotating regional Indian home-style cooking alongside beloved international and continental dishes throughout the week.',
  },
];

const CUISINE_OPTIONS_BY_CULTURE = {
  Indian: [
    'North Indian',
    'South Indian',
    'Gujarati & Rajasthani',
    'Maharashtrian',
    'Bengali & Eastern Indian',
    'Coastal & Konkani',
  ],
  'Western / International': [
    'Italian',
    'Mexican',
    'Mediterranean',
    'East Asian / Chinese',
    'Japanese & Pan-Asian',
    'Continental',
    'Middle Eastern',
  ],
  Mixed: [
    'North Indian',
    'South Indian',
    'Italian',
    'Mexican',
    'Mediterranean',
    'East Asian / Chinese',
    'Continental',
    'Gujarati & Rajasthani',
  ],
};

const COMMON_DISLIKED_SUGGESTIONS = [
  'Mushrooms',
  'Coriander / Cilantro',
  'Bitter gourd (Karela)',
  'Brinjal (Eggplant)',
  'Bell peppers / Capsicum',
  'Olives',
  'Onions',
  'Garlic',
  'Broccoli',
];

const COMMON_ALLERGIES = [
  'Peanuts',
  'Tree Nuts',
  'Shellfish',
  'Dairy',
  'Eggs',
  'Soy',
  'Wheat / Gluten',
  'Fish',
  'Sesame',
  'Mustard',
  'Corn',
  'Sulfites',
];

const WELLNESS_GOALS = [
  { id: 'clean_eating', label: 'Eat Clean & Fresh', desc: 'Fresh whole foods with fewer processed items' },
  { id: 'sustained_energy', label: 'Steady Energy All Day', desc: 'Meals that keep your energy up and stop afternoon tiredness' },
  { id: 'digestive_health', label: 'Good Digestion & Gut Health', desc: 'High-fiber foods that are gentle on your stomach' },
  { id: 'weight_management', label: 'Healthy Weight', desc: 'Balanced portions to help you reach and keep a healthy weight' },
  { id: 'muscle_recovery', label: 'Fitness & Strength', desc: 'Good protein to support your muscles and daily workouts' },
  { id: 'heart_health', label: 'Heart Health', desc: 'Less salt and healthy fats that are good for your heart' },
];

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Mostly Sitting', desc: 'Desk job, very little walking or moving around' },
  { id: 'lightly_active', label: 'Light Activity', desc: 'Light walking or easy exercise 1 to 3 days a week' },
  { id: 'moderately_active', label: 'Moderate Activity', desc: 'Exercise or active walking 3 to 5 days a week' },
  { id: 'very_active', label: 'Very Active', desc: 'Hard exercise or sports 6 to 7 days a week' },
  { id: 'extremely_active', label: 'Extremely Active', desc: 'Heavy physical work or hard daily athletic training' },
];

const BUDGET_PRESETS = [6000, 10000, 15000, 25000];

export default function ProfileView() {
  const { user, setUser } = useAuth();

  // Workflow state: View Mode vs Edit Mode
  const [isEditing, setIsEditing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  // Saved Profile State (Source of Truth from MongoDB)
  const [savedProfile, setSavedProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    age: '',
    dietaryPreference: 'Vegetarian',
    foodAllergies: [],
    wellnessGoals: ['clean_eating', 'sustained_energy'],
    activityLevel: 'moderately_active',
    preferredDietType: 'Balanced / Whole Food',
    monthlyFoodBudget: 10000,
    calorieTarget: 2000,
    foodCulture: 'Indian',
    preferredCuisines: ['North Indian', 'South Indian'],
    dislikedIngredients: [],
    householdSize: 1,
    memberSince: user?.createdAt || null,
  });

  // Working Form State (Used while in Edit Mode)
  const [formData, setFormData] = useState({ ...savedProfile });
  const [customAllergen, setCustomAllergen] = useState('');
  const [customDisliked, setCustomDisliked] = useState('');

  // Dashboard Hero Photo Preference
  const [selectedHeroVisual, setSelectedHeroVisual] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('wellsync_hero_visual') || 'food-bowl';
    }
    return 'food-bowl';
  });

  const handleHeroVisualChange = (visualId) => {
    setSelectedHeroVisual(visualId);
    try {
      localStorage.setItem('wellsync_hero_visual', visualId);
      window.dispatchEvent(new Event('storage'));
    } catch {
      // ignore
    }
  };

  // 1. Fetch profile from MongoDB on mount
  useEffect(() => {
    let isMounted = true;

    const fetchUserProfile = async () => {
      setLoadingProfile(true);
      setErrorMessage('');
      try {
        const res = await api.profile.getProfile();
        if (isMounted && res.success && res.profile) {
          const p = res.profile;
          const loadedData = {
            name: p.name || user?.name || '',
            email: p.email || user?.email || '',
            age: p.age !== null && p.age !== undefined ? p.age : '',
            dietaryPreference: p.dietaryPreference || 'Vegetarian',
            foodAllergies: Array.isArray(p.foodAllergies) ? p.foodAllergies : (user?.preferences?.allergies || []),
            wellnessGoals: Array.isArray(p.wellnessGoals) && p.wellnessGoals.length > 0 ? p.wellnessGoals : (user?.preferences?.wellnessGoals || ['clean_eating', 'sustained_energy']),
            activityLevel: p.activityLevel || 'moderately_active',
            preferredDietType: p.preferredDietType || 'Balanced / Whole Food',
            monthlyFoodBudget: Number(p.monthlyFoodBudget) || (user?.preferences?.weeklyBudget ? user.preferences.weeklyBudget * 4 : 10000),
            calorieTarget: Number(p.calorieTarget) || user?.preferences?.calorieTarget || 2000,
            foodCulture: p.foodCulture || user?.preferences?.foodCulture || 'Indian',
            preferredCuisines: Array.isArray(p.preferredCuisines) && p.preferredCuisines.length > 0
              ? p.preferredCuisines
              : (user?.preferences?.preferredCuisines || ['North Indian', 'South Indian']),
            dislikedIngredients: Array.isArray(p.dislikedIngredients)
              ? p.dislikedIngredients
              : (user?.preferences?.dislikedIngredients || []),
            householdSize: Math.max(1, Math.min(12, Number(p.householdSize) || Number(user?.preferences?.householdSize) || 1)),
            memberSince: p.memberSince || user?.createdAt || null,
          };

          setSavedProfile(loadedData);
          setFormData(loadedData);
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        if (isMounted) {
          // Fall back gracefully to user context
          const fallback = {
            name: user?.name || '',
            email: user?.email || '',
            age: '',
            dietaryPreference: user?.preferences?.dietaryRestrictions?.[0] || 'Vegetarian',
            foodAllergies: user?.preferences?.allergies || [],
            wellnessGoals: user?.preferences?.wellnessGoals || ['clean_eating', 'sustained_energy'],
            activityLevel: 'moderately_active',
            preferredDietType: 'Balanced / Whole Food',
            monthlyFoodBudget: user?.preferences?.weeklyBudget ? user.preferences.weeklyBudget * 4 : 10000,
            calorieTarget: user?.preferences?.calorieTarget || 2000,
            foodCulture: user?.preferences?.foodCulture || 'Indian',
            preferredCuisines: user?.preferences?.preferredCuisines || ['North Indian', 'South Indian'],
            dislikedIngredients: user?.preferences?.dislikedIngredients || [],
            householdSize: Number(user?.preferences?.householdSize) || 1,
            memberSince: user?.createdAt || null,
          };
          setSavedProfile(fallback);
          setFormData(fallback);
          setErrorMessage('Could not load profile from server. Displaying cached session details.');
        }
      } finally {
        if (isMounted) setLoadingProfile(false);
      }
    };

    fetchUserProfile();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Handle entering Edit Mode
  const handleStartEdit = () => {
    setFormData({ ...savedProfile });
    setValidationErrors({});
    setErrorMessage('');
    setSaveSuccess(false);
    setIsEditing(true);
  };

  // Handle Canceling edits (reverts working state back to savedProfile)
  const handleCancelEdit = () => {
    setFormData({ ...savedProfile });
    setValidationErrors({});
    setErrorMessage('');
    setCustomAllergen('');
    setCustomDisliked('');
    setIsEditing(false);
  };

  // Toggle helpers
  const toggleAllergy = (allergy) => {
    setFormData(prev => {
      const exists = prev.foodAllergies.includes(allergy);
      return {
        ...prev,
        foodAllergies: exists 
          ? prev.foodAllergies.filter(a => a !== allergy)
          : [...prev.foodAllergies, allergy]
      };
    });
  };

  const handleAddCustomAllergen = (e) => {
    e.preventDefault();
    const clean = customAllergen.trim();
    if (!clean) return;
    if (!formData.foodAllergies.includes(clean)) {
      setFormData(prev => ({
        ...prev,
        foodAllergies: [...prev.foodAllergies, clean]
      }));
    }
    setCustomAllergen('');
  };

  const handleRemoveAllergy = (allergyToRemove) => {
    setFormData(prev => ({
      ...prev,
      foodAllergies: prev.foodAllergies.filter(a => a !== allergyToRemove)
    }));
  };

  // Food Culture & Cuisines helpers
  const handleSelectCulture = (cultureId) => {
    const availableCuisines = CUISINE_OPTIONS_BY_CULTURE[cultureId] || [];
    // Retain matching cuisines, or default to first two available
    const retained = formData.preferredCuisines.filter(c => availableCuisines.includes(c));
    const nextCuisines = retained.length > 0 ? retained : availableCuisines.slice(0, 2);

    setFormData(prev => ({
      ...prev,
      foodCulture: cultureId,
      preferredCuisines: nextCuisines,
    }));
  };

  const toggleCuisine = (cuisine) => {
    setFormData(prev => {
      const exists = prev.preferredCuisines.includes(cuisine);
      if (exists && prev.preferredCuisines.length === 1) {
        return prev; // Maintain at least one preferred cuisine
      }
      return {
        ...prev,
        preferredCuisines: exists
          ? prev.preferredCuisines.filter(c => c !== cuisine)
          : [...prev.preferredCuisines, cuisine],
      };
    });
  };

  // Disliked Ingredients helpers (taste preference, distinct from allergies)
  const handleAddDisliked = (e) => {
    if (e) e.preventDefault();
    const clean = customDisliked.trim();
    if (!clean) return;
    if (!formData.dislikedIngredients.some(item => item.toLowerCase() === clean.toLowerCase())) {
      setFormData(prev => ({
        ...prev,
        dislikedIngredients: [...prev.dislikedIngredients, clean],
      }));
    }
    setCustomDisliked('');
  };

  const handleQuickAddDisliked = (suggestion) => {
    if (!formData.dislikedIngredients.some(item => item.toLowerCase() === suggestion.toLowerCase())) {
      setFormData(prev => ({
        ...prev,
        dislikedIngredients: [...prev.dislikedIngredients, suggestion],
      }));
    }
  };

  const handleRemoveDisliked = (itemToRemove) => {
    setFormData(prev => ({
      ...prev,
      dislikedIngredients: prev.dislikedIngredients.filter(i => i !== itemToRemove),
    }));
  };

  // Household size helper (validated between 1 and 12)
  const handleHouseholdSizeChange = (newSize) => {
    const clamped = Math.max(1, Math.min(12, Number(newSize) || 1));
    setFormData(prev => ({ ...prev, householdSize: clamped }));
  };

  const toggleGoal = (goalId) => {
    setFormData(prev => {
      const exists = prev.wellnessGoals.includes(goalId);
      if (exists && prev.wellnessGoals.length === 1) {
        // Prevent deselecting all goals
        return prev;
      }
      return {
        ...prev,
        wellnessGoals: exists 
          ? prev.wellnessGoals.filter(g => g !== goalId)
          : [...prev.wellnessGoals, goalId]
      };
    });
  };

  // Validate form before sending
  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Please provide your full name.';
    } else if (formData.name.trim().length > 100) {
      errors.name = 'Name cannot exceed 100 characters.';
    }

    if (formData.age !== '' && formData.age !== null) {
      const numAge = Number(formData.age);
      if (isNaN(numAge) || !Number.isInteger(numAge) || numAge < 1 || numAge > 120) {
        errors.age = 'Age must be a valid whole number between 1 and 120.';
      }
    }

    if (formData.monthlyFoodBudget !== '' && formData.monthlyFoodBudget !== null) {
      const numBudget = Number(formData.monthlyFoodBudget);
      if (isNaN(numBudget) || numBudget < 0) {
        errors.monthlyFoodBudget = 'Budget must be a positive number in INR (₹).';
      }
    }

    if (formData.calorieTarget !== '' && formData.calorieTarget !== null) {
      const numCal = Number(formData.calorieTarget);
      if (isNaN(numCal) || numCal < 500 || numCal > 10000) {
        errors.calorieTarget = 'Daily calorie target must be between 500 and 10,000 kcal.';
      }
    }

    if (formData.householdSize !== '' && formData.householdSize !== null) {
      const numHousehold = Number(formData.householdSize);
      if (isNaN(numHousehold) || !Number.isInteger(numHousehold) || numHousehold < 1 || numHousehold > 12) {
        errors.householdSize = 'Household size must be a whole number between 1 and 12.';
      }
    }

    if (!formData.preferredCuisines || formData.preferredCuisines.length === 0) {
      errors.preferredCuisines = 'Please select at least one preferred cuisine.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save changes to backend MongoDB
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    setErrorMessage('');
    setSaveSuccess(false);

    try {
      const payload = {
        name: formData.name.trim(),
        age: formData.age !== '' ? Number(formData.age) : null,
        dietaryPreference: formData.dietaryPreference,
        foodAllergies: formData.foodAllergies,
        wellnessGoals: formData.wellnessGoals,
        activityLevel: formData.activityLevel,
        preferredDietType: formData.preferredDietType,
        monthlyFoodBudget: Number(formData.monthlyFoodBudget),
        calorieTarget: Number(formData.calorieTarget),
        foodCulture: formData.foodCulture,
        preferredCuisines: formData.preferredCuisines,
        dislikedIngredients: formData.dislikedIngredients,
        householdSize: Number(formData.householdSize),
      };

      const res = await api.profile.updateProfile(payload);

      if (res.success && res.profile) {
        const p = res.profile;
        const newSaved = {
          name: p.name || formData.name.trim(),
          email: p.email || savedProfile.email,
          age: p.age !== null && p.age !== undefined ? p.age : '',
          dietaryPreference: p.dietaryPreference,
          foodAllergies: p.foodAllergies || [],
          wellnessGoals: p.wellnessGoals || [],
          activityLevel: p.activityLevel,
          preferredDietType: p.preferredDietType,
          monthlyFoodBudget: Number(p.monthlyFoodBudget),
          calorieTarget: Number(p.calorieTarget),
          foodCulture: p.foodCulture || formData.foodCulture,
          preferredCuisines: p.preferredCuisines || formData.preferredCuisines,
          dislikedIngredients: p.dislikedIngredients || formData.dislikedIngredients,
          householdSize: Number(p.householdSize) || formData.householdSize,
          memberSince: p.memberSince || savedProfile.memberSince,
        };

        setSavedProfile(newSaved);
        setFormData(newSaved);
        setIsEditing(false);
        setSaveSuccess(true);

        // Update global auth context user state
        if (res.user) {
          setUser(prev => ({
            ...prev,
            name: res.user.name,
            preferences: res.user.preferences || prev?.preferences,
          }));
        }

        setTimeout(() => setSaveSuccess(false), 5000);
      } else {
        setErrorMessage(res.message || 'Failed to update profile.');
      }
    } catch (err) {
      console.error('Update profile error:', err);
      const backendMsg = err.response?.data?.message || err.message || 'Could not save profile changes.';
      setErrorMessage(backendMsg);
    } finally {
      setSaving(false);
    }
  };

  const memberDateFormatted = savedProfile.memberSince
    ? new Date(savedProfile.memberSince).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '2026';

  // Loading skeleton screen
  if (loadingProfile) {
    return (
      <div className="space-y-6 animate-pulse pb-16">
        <div className="h-6 w-48 bg-gray-200 rounded-lg" />
        <div className="h-44 bg-white rounded-3xl border border-gray-200/80 p-6 flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-gray-200" />
          <div className="space-y-3 flex-1">
            <div className="h-6 w-60 bg-gray-200 rounded-md" />
            <div className="h-4 w-40 bg-gray-200 rounded-md" />
            <div className="h-4 w-32 bg-gray-200 rounded-md" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-white rounded-3xl border border-gray-200/80" />
          <div className="h-64 bg-white rounded-3xl border border-gray-200/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-slide-up pb-20">
      
      {/* Top Breadcrumb & Status Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50 rounded-lg px-1.5 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard Home</span>
        </Link>

        {/* Edit / Save / Cancel Top Actions */}
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button
              onClick={handleStartEdit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white hover:bg-gray-100 text-[#64748B] hover:text-[#1E293B] border border-gray-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Success Notification Banner */}
      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center justify-between text-xs font-bold animate-fade-slide-up shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Your profile and health goals have been saved!</span>
          </div>
          <button 
            onClick={() => setSaveSuccess(false)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Notification Banner */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-center justify-between text-xs font-bold animate-fade-slide-up shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button 
            onClick={() => setErrorMessage('')}
            className="text-red-700 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editing Mode Alert Callout */}
      {isEditing && (
        <div className="bg-[#FAF4E8] border border-[#D9A441]/40 rounded-2xl p-4 flex items-center justify-between text-xs text-[#1E293B]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#D9A441] shrink-0" />
            <span>
              <strong>You are editing your details.</strong> Make your changes below and click <strong>Save Changes</strong> when you are done.
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#D9A441] bg-white px-2.5 py-1 rounded-md border border-[#D9A441]/30">
            Not Saved Yet
          </span>
        </div>
      )}

      {/* ============================================================ */}
      {/* 1. HERO PROFILE OVERVIEW CARD                                 */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          
          <div className="flex items-center gap-5">
            {/* User Avatar Circle */}
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#6B8E7B] to-[#4e6f5c] text-white flex items-center justify-center font-extrabold text-2xl shadow-sm shrink-0">
              {savedProfile.name ? savedProfile.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E293B] tracking-tight">
                  {savedProfile.name || 'WellSync User'}
                </h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#EBF1ED] text-[#6B8E7B] px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Verified Member</span>
                </span>
              </div>

              <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{savedProfile.email}</span>
                <span className="text-gray-300">•</span>
                <Calendar className="w-3.5 h-3.5" />
                <span>Joined {memberDateFormatted}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[11px]">
                <span className="font-bold text-[#1E293B] bg-[#F8FAF7] border border-gray-200 px-2.5 py-0.5 rounded-lg">
                  {savedProfile.dietaryPreference}
                </span>
                <span className="font-semibold text-[#64748B] bg-[#F8FAF7] border border-gray-200 px-2.5 py-0.5 rounded-lg">
                  {savedProfile.preferredDietType}
                </span>
                <span className="font-bold text-[#D9A441] bg-[#FAF4E8] border border-[#D9A441]/30 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                  <Globe className="w-3 h-3 text-[#D9A441]" />
                  <span>{savedProfile.foodCulture} Culture</span>
                </span>
                <span className="font-semibold text-[#1E293B] bg-[#F8FAF7] border border-gray-200 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                  <Users className="w-3 h-3 text-[#6B8E7B]" />
                  <span>Cooking for {savedProfile.householdSize} {savedProfile.householdSize === 1 ? 'person' : 'people'}</span>
                </span>
                <span className="font-bold text-[#6B8E7B] bg-[#EBF1ED] px-2.5 py-0.5 rounded-lg">
                  Budget: {formatWholeCurrency(savedProfile.monthlyFoodBudget)} / mo
                </span>
              </div>
            </div>
          </div>

          {!isEditing && (
            <button
              onClick={handleStartEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#F8FAF7] hover:bg-[#EBF1ED] text-[#1E293B] text-xs font-bold border border-gray-200 transition-all cursor-pointer shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#6B8E7B]" />
              <span>Edit Details</span>
            </button>
          )}

        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. MAIN PROFILE SECTIONS FORM                                 */}
      {/* ============================================================ */}
      <form onSubmit={handleSaveProfile} className="space-y-8">
        
        {/* SECTION A: PERSONAL & ACCOUNT IDENTITY */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Basic Information</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Your name and contact details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            {/* Full Name */}
            <div>
              <label className="block font-bold text-[#1E293B] mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              {isEditing ? (
                <div>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter your full name"
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs bg-[#F8FAF7] focus:ring-2 focus:ring-[#6B8E7B]/50 transition-all ${
                      validationErrors.name ? 'border-red-400 bg-red-50/50' : 'border-gray-200'
                    }`}
                  />
                  {validationErrors.name && (
                    <span className="text-[10px] text-red-600 font-semibold block mt-1">
                      {validationErrors.name}
                    </span>
                  )}
                </div>
              ) : (
                <div className="px-4 py-2.5 rounded-xl bg-[#F8FAF7] border border-gray-200 text-[#1E293B] font-semibold">
                  {savedProfile.name || 'Not provided'}
                </div>
              )}
            </div>

            {/* Email Address (Protected / Read-Only) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-bold text-[#1E293B]">
                  Email Address
                </label>
                <span className="text-[10px] font-bold text-[#64748B] flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5 text-gray-400" />
                  <span>Account Login</span>
                </span>
              </div>
              <input
                type="email"
                disabled
                value={savedProfile.email}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-100/80 text-gray-500 text-xs cursor-not-allowed select-none"
                title="Your login email cannot be changed"
              />
              <span className="text-[10px] text-gray-400 block mt-1">
                Your login email (cannot be changed)
              </span>
            </div>

            {/* Age */}
            <div>
              <label className="block font-bold text-[#1E293B] mb-1.5">
                Age (Years)
              </label>
              {isEditing ? (
                <div>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    placeholder="e.g. 26"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs bg-[#F8FAF7] focus:ring-2 focus:ring-[#6B8E7B]/50 transition-all ${
                      validationErrors.age ? 'border-red-400 bg-red-50/50' : 'border-gray-200'
                    }`}
                  />
                  {validationErrors.age ? (
                    <span className="text-[10px] text-red-600 font-semibold block mt-1">
                      {validationErrors.age}
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-400 block mt-1">
                      Helps calculate your daily calorie needs
                    </span>
                  )}
                </div>
              ) : (
                <div className="px-4 py-2.5 rounded-xl bg-[#F8FAF7] border border-gray-200 text-[#1E293B] font-semibold">
                  {savedProfile.age ? `${savedProfile.age} years old` : 'Not specified'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION B: DIETARY PREFERENCE & DIET TYPE */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Food Choices & Diet Type</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">How you like to eat</span>
          </div>

          <div className="space-y-6 text-xs">
            {/* Dietary Preference Selector */}
            <div>
              <label className="block font-bold text-[#1E293B] mb-2">
                Main Diet Choice
              </label>
              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {DIETARY_PREFERENCES.map(diet => {
                    const active = formData.dietaryPreference === diet.id;
                    return (
                      <button
                        type="button"
                        key={diet.id}
                        onClick={() => setFormData({ ...formData, dietaryPreference: diet.id })}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          active
                            ? 'bg-[#EBF1ED] border-[#6B8E7B] text-[#1E293B] ring-1 ring-[#6B8E7B]'
                            : 'bg-[#F8FAF7] border-gray-200/90 text-[#64748B] hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-bold ${active ? 'text-[#6B8E7B]' : 'text-[#1E293B]'}`}>
                            {diet.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[#6B8E7B] stroke-[3]" />}
                        </div>
                        <p className="text-[10px] text-[#64748B] leading-normal">{diet.desc}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-200 flex items-center justify-between max-w-md">
                  <div>
                    <span className="text-xs font-bold text-[#1E293B] block">
                      {savedProfile.dietaryPreference}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {DIETARY_PREFERENCES.find(d => d.id === savedProfile.dietaryPreference)?.desc}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[#6B8E7B] bg-[#EBF1ED] px-2.5 py-1 rounded-lg">
                    Selected
                  </span>
                </div>
              )}
            </div>

            {/* Preferred Diet Type */}
            <div>
              <label className="block font-bold text-[#1E293B] mb-2">
                Diet Style
              </label>
              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PREFERRED_DIET_TYPES.map(type => {
                    const active = formData.preferredDietType === type.id;
                    return (
                      <button
                        type="button"
                        key={type.id}
                        onClick={() => setFormData({ ...formData, preferredDietType: type.id })}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          active
                            ? 'bg-[#FAF4E8] border-[#D9A441] text-[#1E293B] ring-1 ring-[#D9A441]'
                            : 'bg-[#F8FAF7] border-gray-200/90 text-[#64748B] hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-bold ${active ? 'text-[#D9A441]' : 'text-[#1E293B]'}`}>
                            {type.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[#D9A441] stroke-[3]" />}
                        </div>
                        <p className="text-[10px] text-[#64748B] leading-normal">{type.desc}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-200 flex items-center justify-between max-w-md">
                  <div>
                    <span className="text-xs font-bold text-[#1E293B] block">
                      {savedProfile.preferredDietType}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {PREFERRED_DIET_TYPES.find(t => t.id === savedProfile.preferredDietType)?.desc}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[#D9A441] bg-[#FAF4E8] px-2.5 py-1 rounded-lg">
                    Selected
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION B1: FOOD CULTURE, PREFERRED CUISINES & HOUSEHOLD SIZE */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Food Culture & How Many People You Cook For</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Your favorite cooking styles and family size</span>
          </div>

          <div className="space-y-6 text-xs">
            {/* 1. Food Culture Preference */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block font-bold text-[#1E293B]">
                  Food Culture <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-[#64748B]">Pick your cooking tradition</span>
              </div>

              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {FOOD_CULTURES.map(culture => {
                    const active = formData.foodCulture === culture.id;
                    return (
                      <button
                        type="button"
                        key={culture.id}
                        onClick={() => handleSelectCulture(culture.id)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          active
                            ? 'bg-[#EBF1ED] border-[#6B8E7B] text-[#1E293B] ring-1 ring-[#6B8E7B]'
                            : 'bg-[#F8FAF7] border-gray-200/90 text-[#64748B] hover:border-gray-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className={`font-bold text-xs ${active ? 'text-[#6B8E7B]' : 'text-[#1E293B]'}`}>
                              {culture.label}
                            </span>
                            {active && <Check className="w-4 h-4 text-[#6B8E7B] stroke-[3]" />}
                          </div>
                          <span className="inline-block text-[10px] font-semibold text-[#6B8E7B] bg-white px-2 py-0.5 rounded-md border border-[#6B8E7B]/30 mb-2">
                            {culture.tag}
                          </span>
                          <p className="text-[11px] text-[#64748B] leading-relaxed">{culture.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1E293B]">
                        {savedProfile.foodCulture} Culture
                      </span>
                      <span className="text-[10px] font-bold text-[#6B8E7B] bg-[#EBF1ED] px-2.5 py-0.5 rounded-lg">
                        {FOOD_CULTURES.find(c => c.id === savedProfile.foodCulture)?.tag || 'Culinary Preference'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] leading-relaxed max-w-xl">
                      {FOOD_CULTURES.find(c => c.id === savedProfile.foodCulture)?.desc}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Preferred Cuisines */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block font-bold text-[#1E293B]">
                  Favorite Cuisines {isEditing && <span className="text-[#64748B] font-normal">(Select multiple)</span>}
                </label>
                <span className="text-[11px] font-semibold text-[#6B8E7B]">
                  {(isEditing ? formData.preferredCuisines : savedProfile.preferredCuisines).length} Selected
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {(CUISINE_OPTIONS_BY_CULTURE[formData.foodCulture] || []).map(cuisine => {
                      const selected = formData.preferredCuisines.includes(cuisine);
                      return (
                        <button
                          type="button"
                          key={cuisine}
                          onClick={() => toggleCuisine(cuisine)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            selected
                              ? 'bg-[#6B8E7B] text-white shadow-xs'
                              : 'bg-[#F8FAF7] text-[#64748B] hover:text-[#1E293B] border border-gray-200'
                          }`}
                        >
                          <span>{selected ? '✓' : '+'}</span>
                          <span>{cuisine}</span>
                        </button>
                      );
                    })}
                  </div>
                  {validationErrors.preferredCuisines && (
                    <span className="text-[10px] text-red-600 font-semibold block mt-1">
                      {validationErrors.preferredCuisines}
                    </span>
                  )}
                  <span className="text-[10px] text-[#64748B] block">
                    Cuisines update when you change your Food Culture, but you can pick any you like.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {savedProfile.preferredCuisines.map(c => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1 bg-[#EBF1ED] text-[#6B8E7B] border border-[#6B8E7B]/30 px-3 py-1 rounded-xl text-xs font-bold"
                    >
                      <Utensils className="w-3 h-3" />
                      <span>{c}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Household Size (Cooking For) */}
            <div className="pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <label className="block font-bold text-[#1E293B] text-xs">
                    Number of People You Cook For
                  </label>
                  <span className="text-[11px] text-[#64748B]">
                    How many people eat each meal (1 to 12). Recipe amounts and grocery lists will adjust for this number.
                  </span>
                </div>
                <span className="text-sm font-extrabold text-[#6B8E7B] bg-[#EBF1ED] px-3 py-1 rounded-xl">
                  {isEditing ? formData.householdSize : savedProfile.householdSize} {(isEditing ? formData.householdSize : savedProfile.householdSize) === 1 ? 'person' : 'people'}
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleHouseholdSizeChange(formData.householdSize - 1)}
                      disabled={formData.householdSize <= 1}
                      className="w-9 h-9 rounded-xl border border-gray-200 bg-[#F8FAF7] hover:bg-gray-200 flex items-center justify-center font-bold text-base transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Minus className="w-4 h-4 text-[#1E293B]" />
                    </button>

                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={formData.householdSize}
                      onChange={(e) => handleHouseholdSizeChange(e.target.value)}
                      className={`w-20 text-center py-2 rounded-xl border text-sm font-bold bg-[#F8FAF7] focus:ring-2 focus:ring-[#6B8E7B]/50 ${
                        validationErrors.householdSize ? 'border-red-400 bg-red-50/50' : 'border-gray-200'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => handleHouseholdSizeChange(formData.householdSize + 1)}
                      disabled={formData.householdSize >= 12}
                      className="w-9 h-9 rounded-xl border border-gray-200 bg-[#F8FAF7] hover:bg-gray-200 flex items-center justify-center font-bold text-base transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-4 h-4 text-[#1E293B]" />
                    </button>

                    <span className="text-xs text-[#64748B] ml-2 font-medium">
                      {formData.householdSize === 1 && 'Cooking for 1 (Single portions)'}
                      {formData.householdSize === 2 && 'Cooking for 2 (Two portions)'}
                      {formData.householdSize >= 3 && formData.householdSize <= 4 && 'Cooking for 3–4 (Family portions)'}
                      {formData.householdSize > 4 && 'Cooking for 5+ (Big family / batch cooking)'}
                    </span>
                  </div>

                  {validationErrors.householdSize && (
                    <span className="text-[10px] text-red-600 font-semibold block mt-1">
                      {validationErrors.householdSize}
                    </span>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-gray-200 text-xs text-[#1E293B] font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#6B8E7B]" />
                  <span>
                    Currently set for <strong>{savedProfile.householdSize} {savedProfile.householdSize === 1 ? 'person' : 'people'}</strong>.
                  </span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* SECTION C: FOOD ALLERGIES & SENSITIVITIES */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D9A441]" />
              <h2 className="text-base font-bold text-[#1E293B]">Food Allergies & Foods to Avoid</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Ingredients that will never be added to your meals</span>
          </div>

          {isEditing ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGIES.map(allergy => {
                  const active = formData.foodAllergies.includes(allergy);
                  return (
                    <button
                      type="button"
                      key={allergy}
                      onClick={() => toggleAllergy(allergy)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1E293B] text-white shadow-xs'
                          : 'bg-[#F8FAF7] text-[#64748B] hover:text-[#1E293B] border border-gray-200'
                      }`}
                    >
                      {active ? `✓ ${allergy}` : `+ ${allergy}`}
                    </button>
                  );
                })}
              </div>

              {/* Custom Allergy Entry */}
              <div className="pt-2">
                <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                  Add an Allergy or Food to Avoid
                </label>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    placeholder="e.g. Peanuts, Milk"
                    value={customAllergen}
                    onChange={(e) => setCustomAllergen(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 bg-[#F8FAF7] text-xs focus:ring-2 focus:ring-[#6B8E7B]/50"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAllergen}
                    className="px-4 py-2 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Current Active List */}
              {formData.foodAllergies.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider mb-2">
                    Foods We Will Never Include ({formData.foodAllergies.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.foodAllergies.map(item => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-xl text-xs font-bold"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAllergy(item)}
                          className="hover:text-red-900 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              {savedProfile.foodAllergies.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {savedProfile.foodAllergies.map(item => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 bg-[#FAF4E8] text-[#D9A441] border border-[#D9A441]/30 px-3.5 py-1.5 rounded-xl text-xs font-bold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-200 text-xs text-[#64748B]">
                  No allergies added. All healthy ingredients can be used in your meals.
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION C1: DISLIKED INGREDIENTS (TASTE PREFERENCES) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#D9A441]" />
              <h2 className="text-base font-bold text-[#1E293B]">Foods You Dislike (Taste Preferences)</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Foods you simply do not like to eat</span>
          </div>

          <div className="bg-[#FAF4E8] border border-[#D9A441]/30 rounded-2xl p-3.5 text-xs text-[#1E293B] flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#D9A441] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-[#64748B]">
              <strong className="text-[#1E293B]">Taste Preferences:</strong> Add foods you do not enjoy (like mushrooms or coriander). WellSync will leave them out of your meal plans.
            </p>
          </div>

          {isEditing ? (
            <div className="space-y-4 text-xs">
              {/* Quick Add Suggestions */}
              <div>
                <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider mb-2">
                  Common Dislikes (Click to add):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_DISLIKED_SUGGESTIONS.map(suggestion => {
                    const alreadyAdded = formData.dislikedIngredients.some(item => item.toLowerCase() === suggestion.toLowerCase());
                    return (
                      <button
                        type="button"
                        key={suggestion}
                        onClick={() => handleQuickAddDisliked(suggestion)}
                        disabled={alreadyAdded}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          alreadyAdded
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                            : 'bg-[#F8FAF7] text-[#64748B] hover:text-[#1E293B] border border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {alreadyAdded ? `✓ ${suggestion}` : `+ ${suggestion}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Disliked Entry Input */}
              <div>
                <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                  Add a Food You Dislike
                </label>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    placeholder="e.g. Coriander, Bitter gourd, Olives"
                    value={customDisliked}
                    onChange={(e) => setCustomDisliked(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDisliked(e);
                      }
                    }}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 bg-[#F8FAF7] text-xs focus:ring-2 focus:ring-[#6B8E7B]/50"
                  />
                  <button
                    type="button"
                    onClick={handleAddDisliked}
                    className="px-4 py-2 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Active Disliked List */}
              {formData.dislikedIngredients.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider mb-2">
                    Foods You Dislike ({formData.dislikedIngredients.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.dislikedIngredients.map(item => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-xl text-xs font-bold"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDisliked(item)}
                          className="hover:text-amber-950 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              {savedProfile.dislikedIngredients.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {savedProfile.dislikedIngredients.map(item => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200/60 px-3.5 py-1.5 rounded-xl text-xs font-bold"
                    >
                      <Utensils className="w-3.5 h-3.5 text-amber-600" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-200 text-xs text-[#64748B]">
                  No disliked foods added. All foods matching your diet can be suggested.
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION D: HEALTH & WELLNESS GOALS */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Your Health Goals</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">What you want to achieve</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            {WELLNESS_GOALS.map(goal => {
              const active = isEditing 
                ? formData.wellnessGoals.includes(goal.id)
                : savedProfile.wellnessGoals.includes(goal.id);

              return (
                <div
                  key={goal.id}
                  onClick={() => isEditing && toggleGoal(goal.id)}
                  className={`p-4 rounded-2xl border transition-all ${
                    isEditing ? 'cursor-pointer hover:shadow-xs' : 'cursor-default'
                  } ${
                    active
                      ? 'bg-[#EBF1ED] border-[#6B8E7B] text-[#1E293B]'
                      : 'bg-[#F8FAF7] border-gray-200/80 text-[#64748B] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-[#1E293B]">{goal.label}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-[#6B8E7B] shrink-0" />}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#64748B]">{goal.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION E: DAILY ACTIVITY LEVEL */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Daily Physical Activity</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">How much you move each day</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            {ACTIVITY_LEVELS.map(level => {
              const active = isEditing
                ? formData.activityLevel === level.id
                : savedProfile.activityLevel === level.id;

              return (
                <div
                  key={level.id}
                  onClick={() => isEditing && setFormData({ ...formData, activityLevel: level.id })}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    isEditing ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    active
                      ? 'bg-[#1E293B] border-[#1E293B] text-white shadow-xs'
                      : 'bg-[#F8FAF7] border-gray-200 text-[#64748B]'
                  }`}
                >
                  <span className={`font-bold block text-xs mb-1 ${active ? 'text-white' : 'text-[#1E293B]'}`}>
                    {level.label}
                  </span>
                  <p className={`text-[10px] leading-tight ${active ? 'text-slate-300' : 'text-[#64748B]'}`}>
                    {level.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION F: MONTHLY FOOD BUDGET (INR) & CALORIC TARGET */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Monthly Food Budget & Daily Calories</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Your monthly spending limit and calorie target</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            {/* Monthly Food Budget in INR */}
            <div className="p-5 rounded-2xl bg-[#F8FAF7] border border-gray-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-extrabold text-sm text-[#1E293B] block">
                    Monthly Food Budget
                  </span>
                  <span className="text-[10px] text-[#64748B]">
                    Money planned for monthly groceries and meals
                  </span>
                </div>
                <span className="text-base font-extrabold text-[#6B8E7B]">
                  {formatWholeCurrency(isEditing ? formData.monthlyFoodBudget : savedProfile.monthlyFoodBudget)} / mo
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-3">
                  <input
                    type="range"
                    min="2000"
                    max="60000"
                    step="500"
                    value={formData.monthlyFoodBudget}
                    onChange={(e) => setFormData({ ...formData, monthlyFoodBudget: Number(e.target.value) })}
                    className="w-full accent-[#6B8E7B] cursor-pointer"
                  />

                  <div className="flex justify-between items-center text-[10px] text-[#64748B] font-semibold">
                    <span>Min: ₹2,000</span>
                    <span className="font-bold text-[#1E293B]">
                      About {formatWholeCurrency(Math.round(formData.monthlyFoodBudget / 4))} / week
                    </span>
                    <span>Max: ₹60,000</span>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[10px] text-[#64748B] font-bold">Presets:</span>
                    {BUDGET_PRESETS.map(preset => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setFormData({ ...formData, monthlyFoodBudget: preset })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                          formData.monthlyFoodBudget === preset
                            ? 'bg-[#6B8E7B] text-white'
                            : 'bg-white text-[#64748B] hover:text-[#1E293B] border border-gray-200'
                        }`}
                      >
                        {formatWholeCurrency(preset)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-[#6B8E7B] h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.round((savedProfile.monthlyFoodBudget / 30000) * 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Target: {formatWholeCurrency(savedProfile.monthlyFoodBudget)} monthly</span>
                    <span className="font-semibold text-[#1E293B]">
                      About {formatWholeCurrency(Math.round(savedProfile.monthlyFoodBudget / 4))} per week
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Daily Caloric Target */}
            <div className="p-5 rounded-2xl bg-[#F8FAF7] border border-gray-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-extrabold text-sm text-[#1E293B] block">
                    Daily Calorie Goal
                  </span>
                  <span className="text-[10px] text-[#64748B]">
                    Target calories per day for your meals
                  </span>
                </div>
                <span className="text-base font-extrabold text-[#D9A441]">
                  {isEditing ? formData.calorieTarget : savedProfile.calorieTarget} kcal
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-3">
                  <input
                    type="range"
                    min="1200"
                    max="4500"
                    step="50"
                    value={formData.calorieTarget}
                    onChange={(e) => setFormData({ ...formData, calorieTarget: Number(e.target.value) })}
                    className="w-full accent-[#D9A441] cursor-pointer"
                  />

                  <div className="flex justify-between items-center text-[10px] text-[#64748B] font-semibold">
                    <span>1,200 kcal</span>
                    <span className="font-bold text-[#1E293B]">{formData.calorieTarget} kcal / day</span>
                    <span>4,500 kcal</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-[#D9A441] h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.round((savedProfile.calorieTarget / 3500) * 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Daily Goal</span>
                    <span className="font-semibold text-[#1E293B]">{savedProfile.calorieTarget} kcal / day</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION G: DASHBOARD HERO PHOTO PREFERENCE */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#6B8E7B]" />
              <h2 className="text-base font-bold text-[#1E293B]">Dashboard Welcome Photo</h2>
            </div>
            <span className="text-[11px] text-[#64748B]">Choose the hero photo shown on your dashboard</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {HERO_PHOTO_OPTIONS.map((opt) => {
              const isSelected = selectedHeroVisual === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleHeroVisualChange(opt.id)}
                  className={`relative p-3.5 rounded-2xl border text-left transition-all cursor-pointer group flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#6B8E7B] bg-[#F4F8F5] shadow-sm ring-2 ring-[#6B8E7B]/20'
                      : 'border-gray-200/90 bg-white hover:border-[#6B8E7B]/40 hover:bg-[#FBFDFB]'
                  }`}
                >
                  <div>
                    <div className="aspect-[16/10] rounded-xl overflow-hidden mb-3 border border-gray-200/70 bg-[#EBF1ED]">
                      <img
                        src={opt.src}
                        alt={opt.name}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#1E293B] block">
                        {opt.name}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#6B8E7B] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* BOTTOM ACTION BAR FOR EDIT MODE */}
        {isEditing && (
          <div className="p-4 sm:p-6 bg-white rounded-3xl border border-gray-200/90 shadow-sm flex items-center justify-between gap-4">
            <span className="text-xs text-[#64748B]">
              Your changes will immediately update your meal plans and grocery lists.
            </span>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 text-[#64748B] hover:text-[#1E293B] border border-gray-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </form>

    </div>
  );
}
