import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Utensils, BookOpen, ShoppingCart, Pill, Users, 
  Sparkles, Activity, ArrowRight, ShieldCheck, 
  Sliders, ChevronRight, Leaf, Target, Flame, 
  Plus, Camera, CheckCircle2, Calendar, Image as ImageIcon,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { formatWholeCurrency } from '../../utils/currency';

// High-resolution dashboard photography assets
import foodBowlImg from '../../assets/food-bowl.jpg';
import mealPlannerImg from '../../assets/dashboard/meal-planner.jpg';
import foodDiaryImg from '../../assets/dashboard/food-diary.jpg';
import groceryListImg from '../../assets/dashboard/grocery-list.jpg';
import medicineTrackerImg from '../../assets/dashboard/medicine-tracker.jpg';
import aiCompanionImg from '../../assets/dashboard/ai-companion.jpg';
import wellnessInsightsImg from '../../assets/dashboard/wellness-insights.jpg';

// Inclusive wellness hero photography options
const HERO_VISUAL_OPTIONS = [
  {
    id: 'food-bowl',
    name: 'Wholesome Fresh Bowl',
    desc: 'Mediterranean grain, avocado, chickpeas, and fresh greens',
    src: foodBowlImg,
    alt: 'Nutrient-rich Mediterranean grain and avocado wellness bowl with fresh microgreens and lemon water',
  },
  {
    id: 'couple',
    name: 'Mindful Dining',
    desc: 'Couple enjoying a healthy breakfast together in a sunny kitchen',
    src: '/assets/wellnsync-couple-hero.jpg',
    alt: 'Young couple enjoying healthy wellness bowls with the WellSync nutrition dashboard in a sunlit kitchen',
  },
  {
    id: 'meal-prep',
    name: 'Balanced Kitchen Table',
    desc: 'Pan-seared salmon with roasted sweet potatoes, bok choy, and quinoa',
    src: mealPlannerImg,
    alt: 'Golden pan-seared salmon with roasted sweet potatoes, bok choy, and quinoa on a kitchen table',
  },
];

export default function DashboardHome() {
  const { user } = useAuth();
  const [heroImgError, setHeroImgError] = useState(false);
  const [heroVisualKey, setHeroVisualKey] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('wellsync_hero_visual') || 'food-bowl';
    }
    return 'food-bowl';
  });
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [imgErrors, setImgErrors] = useState({});

  // Real Application Data States
  const [activeMedCount, setActiveMedCount] = useState(null);
  const [todayMeals, setTodayMeals] = useState(null);
  const [todayFoodStats, setTodayFoodStats] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    entryCount: 0,
  });

  // Time-of-day greeting
  const [greetingTime] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  });

  // Formatted current date for live context
  const todayDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // User Profile Metrics backed by real user.preferences
  const weeklyBudget = user?.preferences?.weeklyBudget || 2500;
  const calorieTarget = user?.preferences?.calorieTarget || 2000;
  const dietaryRestrictions = user?.preferences?.dietaryRestrictions || [];
  const allergies = user?.preferences?.allergies || [];
  const wellnessGoals = user?.preferences?.wellnessGoals || [];

  // Formatted join date
  const memberSince = user?.createdAt 
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '2026';

  // Listen to external hero photo preference changes
  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('wellsync_hero_visual');
      if (saved) setHeroVisualKey(saved);
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleSelectHeroVisual = (key) => {
    setHeroVisualKey(key);
    setHeroImgError(false);
    setShowPhotoPicker(false);
    try {
      localStorage.setItem('wellsync_hero_visual', key);
    } catch {
      // local storage fallback
    }
  };

  const currentHeroOption = HERO_VISUAL_OPTIONS.find((opt) => opt.id === heroVisualKey) || HERO_VISUAL_OPTIONS[0];

  // Listen to OS prefers-reduced-motion accessibility preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = (e) => setPrefersReducedMotion(e.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMotionChange);
      return () => mediaQuery.removeEventListener('change', handleMotionChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleMotionChange);
      return () => mediaQuery.removeListener(handleMotionChange);
    }
  }, []);

  // Fetch real application data on mount
  useEffect(() => {
    let isMounted = true;
    const todayStr = new Date().toISOString().split('T')[0];

    // Day of week index for Meal Planner (Monday = 0, Sunday = 6)
    const dayOfWeekIndex = (new Date().getDay() + 6) % 7;

    Promise.allSettled([
      api.medicines.getAll(todayStr),
      api.foodDiary.getByDate(todayStr),
      api.mealPlanner.getCurrentPlan(),
    ]).then(([medsRes, diaryRes, mealsRes]) => {
      if (!isMounted) return;

      // 1. Medicines
      if (medsRes.status === 'fulfilled' && medsRes.value?.medicines) {
        setActiveMedCount(medsRes.value.medicines.length);
      }

      // 2. Food Diary Today
      if (diaryRes.status === 'fulfilled' && diaryRes.value?.entries) {
        const entries = diaryRes.value.entries || [];
        let totalCals = 0;
        let totalP = 0;
        let totalC = 0;
        let totalF = 0;

        entries.forEach((entry) => {
          totalCals += Number(entry.calories) || 0;
          totalP += Number(entry.macros?.protein) || Number(entry.protein) || 0;
          totalC += Number(entry.macros?.carbs) || Number(entry.carbs) || 0;
          totalF += Number(entry.macros?.fats) || Number(entry.fats) || 0;
        });

        setTodayFoodStats({
          calories: totalCals,
          protein: Math.round(totalP),
          carbs: Math.round(totalC),
          fat: Math.round(totalF),
          entryCount: entries.length,
        });
      }

      // 3. Meal Planner Active Day
      if (mealsRes.status === 'fulfilled' && mealsRes.value?.plan?.days) {
        const days = mealsRes.value.plan.days;
        const currentDayPlan = days[dayOfWeekIndex] || days[0];
        if (currentDayPlan?.meals) {
          setTodayMeals(currentDayPlan);
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleImgError = (key) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  // Feature Discovery Modules
  const featureModules = [
    {
      key: 'mealPlanner',
      title: 'Meal Planner',
      subtitle: 'Custom Meals & Recipes',
      description: 'Healthy weekly meals made for your diet, allergies, and grocery budget.',
      to: '/dashboard/meals',
      actionText: 'See Meal Plan',
      image: mealPlannerImg,
      icon: Utensils,
      tag: 'Meals',
      tagColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      meta: dietaryRestrictions.length > 0 
        ? `${dietaryRestrictions.slice(0, 2).join(', ')} configured`
        : 'Fits your diet and budget',
    },
    {
      key: 'foodDiary',
      title: 'Food Diary',
      subtitle: 'Track What You Eat',
      description: 'Take photos of your food or search meals to track calories, protein, carbs, and fat.',
      to: '/dashboard/food-diary',
      actionText: 'Open Food Diary',
      image: foodDiaryImg,
      icon: BookOpen,
      tag: 'Daily Food',
      tagColor: 'bg-[#FAF4E8] text-[#D9A441]',
      meta: `Goal: ${calorieTarget.toLocaleString()} kcal / day`,
    },
    {
      key: 'groceryList',
      title: 'Food Stock & Shopping',
      subtitle: 'Food at Home & Shopping List',
      description: 'Check what food you have at home and see what you need to buy for your meals.',
      to: '/dashboard/groceries',
      actionText: 'See Shopping List',
      image: groceryListImg,
      icon: ShoppingCart,
      tag: 'Shopping',
      tagColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      meta: `Weekly Budget: ${formatWholeCurrency(weeklyBudget)}`,
    },
    {
      key: 'medicineTracker',
      title: 'Medicine Times',
      subtitle: 'Daily Medicine Schedule',
      description: 'Set your daily medicine times and easily mark each morning and evening dose.',
      to: '/dashboard/medicines',
      actionText: 'See Medicine Times',
      image: medicineTrackerImg,
      icon: Pill,
      tag: 'Daily Care',
      tagColor: 'bg-[#FAF4E8] text-[#D9A441]',
      meta:
        activeMedCount !== null
          ? `${activeMedCount} active ${activeMedCount === 1 ? 'dose' : 'doses'} scheduled`
          : 'Daily medicine schedule',
    },
    {
      key: 'aiAssistant',
      title: 'AI Health Assistant',
      subtitle: 'Ask Health & Food Questions',
      description: 'Ask questions about foods, healthy habits, and recipes, explained in simple everyday words.',
      to: '/dashboard/assistant',
      actionText: 'Ask a Question',
      image: aiCompanionImg,
      icon: Sparkles,
      tag: 'Smart Help',
      tagColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      meta: 'Reliable health facts',
    },
    {
      key: 'wellnessInsights',
      title: 'My Health Review',
      subtitle: 'How Your Habits Connect',
      description: 'See how your meals, medicine habits, and grocery spending come together each week.',
      to: '/dashboard/insights',
      actionText: 'See Health Review',
      image: wellnessInsightsImg,
      icon: Activity,
      tag: 'Summary',
      tagColor: 'bg-slate-100 text-[#17201B]',
      meta: 'Weekly summary',
    },
  ];

  // Calculated Calorie Percentage
  const caloriePercentage = Math.min(
    100,
    Math.round((todayFoodStats.calories / (calorieTarget || 2000)) * 100)
  );

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      
      {/* ============================================================ */}
      {/* 1. REFINED EDITORIAL DASHBOARD HERO                          */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-[#FCFDFB] to-[#F3F7F4] border border-[#6B8E7B]/20 shadow-xs p-6 sm:p-8 lg:p-9">
        
        {/* Soft, Warm Ambient Radial Glows */}
        <div className="absolute top-0 right-0 w-[440px] h-[440px] bg-gradient-to-bl from-[#EBF1ED]/70 via-[#FAF4E8]/40 to-transparent rounded-full -mr-20 -mt-20 -z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-gradient-to-tr from-[#6B8E7B]/10 to-transparent rounded-full -mb-16 -z-10 pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Greeting, Philosophy & Primary Action (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            
            {/* Top pill badges: Active Plan + Today's Date */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EBF1ED] border border-[#6B8E7B]/25 text-[#567564] text-xs font-semibold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-[#6B8E7B] animate-pulse" />
                <span>Health Plan Active</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-gray-200/80 text-xs text-[#526056] font-medium shadow-2xs">
                <Calendar className="w-3.5 h-3.5 text-[#6B8E7B]" />
                <span>{todayDateFormatted}</span>
              </div>
            </div>

            {/* Personalized Heading */}
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-black text-[#17201B] tracking-tight leading-[1.15]">
                {greetingTime},{' '}
                <span className="text-[#6B8E7B]">
                  {user?.name ? user.name.split(' ')[0] : 'there'}
                </span>
                .
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#526056] leading-relaxed max-w-xl">
                Here is your summary for today — your meals, daily food log, medicine times, and grocery spending.
              </p>
            </div>

            {/* Clear Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/dashboard/meals"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#6B8E7B] hover:bg-[#567564] active:scale-[0.98] text-white text-sm font-bold shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer"
              >
                <Utensils className="w-4 h-4 text-white" />
                <span>See Meal Plan</span>
                <ArrowRight className="w-4 h-4 ml-0.5 text-white" />
              </Link>

              <Link
                to="/dashboard/food-diary"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-[#F2F6F3] active:scale-[0.98] text-[#17201B] text-sm font-semibold border border-gray-200/90 shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#526056]" />
                <span>Track Today's Food</span>
              </Link>

              <Link
                to="/dashboard/profile"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full text-[#526056] hover:text-[#17201B] hover:bg-black/[0.04] text-sm font-medium transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                <span>My Settings</span>
              </Link>
            </div>

          </div>

          {/* Right Column: Hero Visual Photography (5 cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Image Media Container with Soft Shadow and Rounded Corners */}
              <div className="relative aspect-[16/11] rounded-2xl lg:rounded-3xl overflow-hidden border-2 border-white shadow-md bg-[#EBF1ED] group">
                {!heroImgError ? (
                  <img
                    src={currentHeroOption.src}
                    alt={currentHeroOption.alt}
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-700 ease-out"
                    loading="eager"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-tr from-[#EBF1ED] via-[#F8FAF7] to-white text-center">
                    <Leaf className="w-10 h-10 text-[#6B8E7B] mb-2" />
                    <span className="font-extrabold text-[#17201B] text-base">WellSync Sanctuary</span>
                    <span className="text-xs text-[#526056] mt-1">Nourishing mind & body</span>
                  </div>
                )}

                {/* Subtle Refined Editorial Vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none" />

                {/* Photo Caption & In-Place Selector Pill */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[#17201B] text-xs">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowPhotoPicker((prev) => !prev)}
                      aria-label="Change dashboard photo"
                      className="bg-white/95 hover:bg-white backdrop-blur-md px-3 py-1.5 rounded-full text-[11px] font-bold text-[#17201B] border border-black/10 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#6B8E7B]" />
                      <span>{currentHeroOption.name}</span>
                      <ChevronRight className={`w-3 h-3 text-[#64748B] transition-transform ${showPhotoPicker ? 'rotate-90' : ''}`} />
                    </button>

                    {/* Popover Menu for Changing Hero Image */}
                    {showPhotoPicker && (
                      <div className="absolute bottom-full left-0 mb-2 w-64 bg-white/98 backdrop-blur-xl rounded-2xl p-2 border border-gray-200/90 shadow-xl z-30 animate-fade-slide-up">
                        <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-gray-100">
                          Choose Hero Photo
                        </div>
                        <div className="space-y-1 mt-1">
                          {HERO_VISUAL_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectHeroVisual(opt.id)}
                              className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                opt.id === currentHeroOption.id
                                  ? 'bg-[#EBF1ED] text-[#567564]'
                                  : 'hover:bg-gray-50 text-[#17201B]'
                              }`}
                            >
                              <div>
                                <p className="font-bold">{opt.name}</p>
                                <p className="text-[10px] text-[#64748B] font-normal truncate max-w-[180px]">
                                  {opt.desc}
                                </p>
                              </div>
                              {opt.id === currentHeroOption.id && (
                                <Check className="w-3.5 h-3.5 text-[#6B8E7B] shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <span className="bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-[#6B8E7B] uppercase tracking-wider border border-black/5 shadow-2xs pointer-events-none">
                    Wellness
                  </span>
                </div>
              </div>

            </div>
          </div>

        </div>

      </section>

      {/* ============================================================ */}
      {/* 2. EXECUTIVE DASHBOARD METRICS ROW (ACTUAL APPLICATION DATA) */}
      {/* ============================================================ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        
        {/* Metric 1: Daily Calorie Target */}
        <Link
          to="/dashboard/food-diary"
          className="group p-5 rounded-2xl bg-gradient-to-br from-white via-white to-[#FAF4E8]/50 border border-amber-100/90 hover:border-amber-300 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#8A6A2E] uppercase tracking-wider">
              Daily Calorie Goal
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF4E8] text-[#D9A441] border border-[#D9A441]/25 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-[26px] font-black text-[#1E293B] tracking-tight">
            {calorieTarget.toLocaleString()}{' '}
            <span className="text-xs font-semibold text-[#64748B]">kcal/day</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#6B8E7B] flex items-center gap-1 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {todayFoodStats.calories > 0 
                  ? `${todayFoodStats.calories} kcal logged today` 
                  : 'Track what you eat today'}
              </span>
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#D9A441] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
          </div>
        </Link>

        {/* Metric 2: Weekly Grocery Budget */}
        <Link
          to="/dashboard/groceries"
          className="group p-5 rounded-2xl bg-gradient-to-br from-white via-white to-[#EBF1ED]/60 border border-[#6B8E7B]/25 hover:border-[#6B8E7B]/50 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#567564] uppercase tracking-wider">
              Weekly Grocery Budget
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] border border-[#6B8E7B]/25 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-[26px] font-black text-[#1E293B] tracking-tight">
            {formatWholeCurrency(weeklyBudget)}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#526056] truncate">
              Planned for weekly food & shopping
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#6B8E7B] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
          </div>
        </Link>

        {/* Metric 3: Active Regimen / Prescriptions */}
        <Link
          to="/dashboard/medicines"
          className="group p-5 rounded-2xl bg-gradient-to-br from-white via-white to-sky-50/50 border border-sky-100/90 hover:border-sky-300 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider">
              Medicines Today
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/60 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Pill className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-[26px] font-black text-[#1E293B] tracking-tight">
            {activeMedCount !== null ? activeMedCount : 0}{' '}
            <span className="text-xs font-semibold text-[#64748B]">Scheduled</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#526056] truncate">
              {activeMedCount !== null && activeMedCount > 0
                ? `${activeMedCount} ${activeMedCount === 1 ? 'dose' : 'doses'} set for today`
                : 'No medicines scheduled today'}
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-sky-700 group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
          </div>
        </Link>

        {/* Metric 4: Dietary Shield & Allergies */}
        <Link
          to="/dashboard/profile"
          className="group p-5 rounded-2xl bg-gradient-to-br from-white via-white to-[#FAF8F5] border border-gray-200/90 hover:border-[#6B8E7B]/50 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#567564] uppercase tracking-wider">
              Diet & Allergies
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] border border-[#6B8E7B]/25 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-[26px] font-black text-[#1E293B] tracking-tight truncate">
            {dietaryRestrictions.length > 0 
              ? dietaryRestrictions[0] 
              : 'Whole Food'}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#6B8E7B] truncate">
              {allergies.length > 0 
                ? `${allergies.length} ${allergies.length === 1 ? 'allergen' : 'allergens'} blocked` 
                : 'No food restrictions'}
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#6B8E7B] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
          </div>
          <span className="text-[10px] text-[#64748B] block mt-1 font-medium">
            Joined {memberSince}
          </span>
        </Link>

      </section>

      {/* ============================================================ */}
      {/* 3. DAILY WELLNESS OVERVIEW: OPERATIONAL SNAPSHOT             */}
      {/* ============================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Today's Planned Nutrition (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-[#6B8E7B]/20 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] border border-[#6B8E7B]/25 flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#17201B]">
                  Today's Planned Meals
                </h2>
                <p className="text-xs text-[#526056]">
                  {todayMeals?.dayName || 'Today'} • Safe meals for your diet
                </p>
              </div>
            </div>

            <Link
              to="/dashboard/meals"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#6B8E7B] hover:text-[#567564] transition-colors"
            >
              <span>See Full Week</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Meals List */}
          {todayMeals?.meals ? (
            <div className="space-y-3">
              {/* Breakfast */}
              <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-amber-100/70 flex items-center justify-between gap-3 hover:bg-[#F9F6EE] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md bg-[#FAF4E8] text-[#D9A441] border border-[#D9A441]/25 shrink-0">
                    Breakfast
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#17201B] truncate">
                      {todayMeals.meals.breakfast?.title || 'Wholesome Morning Bowl'}
                    </p>
                    <p className="text-[11px] text-[#526056]">
                      {todayMeals.meals.breakfast?.cuisine || 'Balanced'} • {todayMeals.meals.breakfast?.time || '20 mins'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-[#17201B]">
                    {todayMeals.meals.breakfast?.calories || 450} kcal
                  </span>
                </div>
              </div>

              {/* Lunch */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAF7] border border-[#6B8E7B]/20 flex items-center justify-between gap-3 hover:bg-[#F0F5F2] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md bg-[#EBF1ED] text-[#6B8E7B] border border-[#6B8E7B]/25 shrink-0">
                    Lunch
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#17201B] truncate">
                      {todayMeals.meals.lunch?.title || 'Comforting Dal & Basmati Rice'}
                    </p>
                    <p className="text-[11px] text-[#526056]">
                      {todayMeals.meals.lunch?.cuisine || 'Wholesome'} • {todayMeals.meals.lunch?.time || '35 mins'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-[#17201B]">
                    {todayMeals.meals.lunch?.calories || 650} kcal
                  </span>
                </div>
              </div>

              {/* Dinner */}
              <div className="p-3.5 rounded-2xl bg-[#F9FAFC] border border-slate-200/80 flex items-center justify-between gap-3 hover:bg-[#F1F4F9] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md bg-slate-100 text-[#17201B] border border-slate-200 shrink-0">
                    Dinner
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#17201B] truncate">
                      {todayMeals.meals.dinner?.title || 'Paneer Bhurji & Roti'}
                    </p>
                    <p className="text-[11px] text-[#526056]">
                      {todayMeals.meals.dinner?.cuisine || 'High Protein'} • {todayMeals.meals.dinner?.time || '30 mins'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-[#17201B]">
                    {todayMeals.meals.dinner?.calories || 550} kcal
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center rounded-2xl bg-[#F8FAF7] border border-gray-100">
              <p className="text-xs text-[#526056]">Ready to create your meal plan for this week.</p>
              <Link
                to="/dashboard/meals"
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-xs transition-colors"
              >
                <span>Create Weekly Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between text-xs text-[#526056]">
            <span>Planned protein today: ~{todayMeals?.macros?.protein || 75}g</span>
            <Link to="/dashboard/meals" className="font-semibold text-[#6B8E7B] hover:underline">
              Pick another meal or change servings →
            </Link>
          </div>
        </div>

        {/* Right Column: Today's Logged Nutrition & Daily Progress (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-[#6B8E7B]/20 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#FAF4E8] text-[#D9A441] border border-[#D9A441]/25 flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#17201B]">
                  Today's Food Progress
                </h2>
                <p className="text-xs text-[#526056]">
                  {todayFoodStats.entryCount} {todayFoodStats.entryCount === 1 ? 'meal' : 'meals'} logged today
                </p>
              </div>
            </div>

            <Link
              to="/dashboard/food-diary"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#D9A441] hover:text-[#b0812d] transition-colors"
            >
              <span>Food Diary</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Calorie Progress Bar */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-semibold text-[#526056]">Daily Calorie Goal</span>
              <span className="text-sm font-bold text-[#17201B]">
                {todayFoodStats.calories.toLocaleString()} / {calorieTarget.toLocaleString()} kcal
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#EBF1ED] overflow-hidden p-0.5 border border-[#6B8E7B]/15">
              <div 
                className="h-full rounded-full bg-[#6B8E7B] transition-all duration-500"
                style={{ width: `${caloriePercentage}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[11px] text-[#64748B] mt-1.5 font-medium">
              <span>{caloriePercentage}% eaten</span>
              <span>{Math.max(0, calorieTarget - todayFoodStats.calories).toLocaleString()} kcal left</span>
            </div>
          </div>

          {/* Macros Distribution */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            <div className="p-3 rounded-xl bg-[#F4F8F5] border border-[#6B8E7B]/20 text-center">
              <span className="text-[10px] font-bold text-[#567564] block uppercase tracking-wider">Protein</span>
              <span className="text-sm font-extrabold text-[#17201B]">{todayFoodStats.protein}g</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#D9A441]/25 text-center">
              <span className="text-[10px] font-bold text-[#8A6A2E] block uppercase tracking-wider">Carbs</span>
              <span className="text-sm font-extrabold text-[#17201B]">{todayFoodStats.carbs}g</span>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F8FA] border border-sky-200/60 text-center">
              <span className="text-[10px] font-bold text-sky-800 block uppercase tracking-wider">Fats</span>
              <span className="text-sm font-extrabold text-[#17201B]">{todayFoodStats.fat}g</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="pt-2 flex items-center gap-2.5">
            <Link
              to="/dashboard/food-diary"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#6B8E7B] hover:bg-[#567564] active:scale-[0.98] text-white text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
              <span>Add Food</span>
            </Link>
            <Link
              to="/dashboard/food-diary"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#F8FAF7] hover:bg-[#EBF1ED] active:scale-[0.98] text-[#17201B] text-xs font-bold border border-gray-200/90 transition-all cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#526056]" />
              <span>Scan Photo</span>
            </Link>
          </div>

        </div>

      </section>

      {/* ============================================================ */}
      {/* 4. ACTIVE PROTOCOL SETTINGS SUMMARY                          */}
      {/* ============================================================ */}
      <section className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/80 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#6B8E7B]">Your Settings</span>
            <h2 className="text-lg font-bold text-[#17201B] mt-0.5">Food & Health Preferences</h2>
          </div>
          <Link
            to="/dashboard/profile"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#6B8E7B] hover:text-[#567564] transition-colors"
          >
            <span>Edit Settings & Goals</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
          {/* Dietary Restrictions */}
          <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-100">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#17201B]">
              <Leaf className="w-3.5 h-3.5 text-[#6B8E7B]" />
              <span>Diet Choice</span>
            </div>
            {dietaryRestrictions.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {dietaryRestrictions.map((diet) => (
                  <span key={diet} className="px-2.5 py-1 bg-[#EBF1ED] text-[#6B8E7B] text-[11px] font-semibold rounded-full">
                    {diet}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#526056]">No diet limits set. All recipes can be suggested.</p>
            )}
          </div>

          {/* Allergens Tracked */}
          <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-100">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#17201B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>Foods to Avoid (Allergies)</span>
            </div>
            {allergies.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {allergies.map((allergy) => (
                  <span key={allergy} className="px-2.5 py-1 bg-[#FAF4E8] text-[#D9A441] text-[11px] font-semibold rounded-full">
                    ✕ {allergy}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#526056]">No allergies added. All healthy foods can be suggested.</p>
            )}
          </div>

          {/* Wellness Goals */}
          <div className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-100">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#17201B]">
              <Target className="w-3.5 h-3.5 text-[#17201B]" />
              <span>Main Health Goal</span>
            </div>
            <p className="text-xs font-bold text-[#17201B]">
              {wellnessGoals.length > 0 
                ? wellnessGoals.map((g) => g.replace('_', ' ')).join(' • ')
                : 'Balanced Clean Eating & Energy'}
            </p>
            <span className="text-[10px] text-[#526056] block mt-1 font-medium">Used to pick meals that fit you</span>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. FEATURE DISCOVERY MODULES (6 CORE CAPABILITIES)           */}
      {/* ============================================================ */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#6B8E7B]">
              Features
            </span>
            <h2 className="text-2xl font-black text-[#17201B] tracking-tight mt-1">
              What WellSync Can Do
            </h2>
            <p className="text-xs sm:text-sm text-[#526056] mt-0.5">
              Everything is connected to help you eat well and stay healthy every day.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {featureModules.map((card) => {
            const IconComp = card.icon;
            const hasError = imgErrors[card.key];

            return (
              <div
                key={card.key}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Card Image Container */}
                  <div className="relative mb-4 aspect-[16/10] rounded-2xl overflow-hidden bg-[#FAFBF7] shadow-2xs">
                    {!hasError ? (
                      <img
                        src={card.image}
                        alt={`${card.title} - WellSync Module`}
                        onError={() => handleImgError(card.key)}
                        className="w-full h-full object-cover object-center group-hover:scale-104 transition-transform duration-700 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-tr from-[#EBF1ED] to-white text-center">
                        <IconComp className="w-8 h-8 text-[#6B8E7B] mb-2" />
                        <span className="text-xs font-bold text-[#17201B]">{card.title}</span>
                      </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                    {/* Top Tag Pill */}
                    <div className="absolute top-3 left-3">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs ${card.tagColor}`}>
                        {card.tag}
                      </span>
                    </div>

                    {/* Bottom Metadata Pill */}
                    <div className="absolute bottom-2.5 left-3 right-3">
                      <span className="text-[11px] font-semibold text-white bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full inline-block">
                        {card.meta}
                      </span>
                    </div>
                  </div>

                  {/* Card Title & Icon */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#17201B] tracking-tight group-hover:text-[#6B8E7B] transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-[11px] font-medium text-[#526056]">{card.subtitle}</p>
                    </div>
                  </div>

                  <p className="text-xs text-[#526056] leading-relaxed mb-4">
                    {card.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <Link
                    to={card.to}
                    className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-full bg-[#F8FAF7] hover:bg-[#EBF1ED] text-xs font-bold text-[#17201B] group-hover:text-[#6B8E7B] border border-gray-200/80 hover:border-[#6B8E7B]/30 transition-all duration-200 cursor-pointer"
                  >
                    <span>{card.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. ANCILLARY MODULES: CAREGIVER ACCESS & CONSULTATION HUB    */}
      {/* ============================================================ */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        
        {/* Caregiver Access Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-9 h-9 rounded-full bg-slate-100 text-[#17201B] flex items-center justify-center">
                <Users className="w-4.5 h-4.5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                Safe & Private
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#17201B]">Family Member or Helper Access</h3>
            <p className="text-xs text-[#526056] mt-2 leading-relaxed">
              Let a trusted family member or helper see your meals or medicine times. You can remove their access anytime with one click.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526056]">You choose what they can see</span>
            <Link
              to="/dashboard/caregiver"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17201B] hover:text-[#6B8E7B] transition-colors"
            >
              <span>Helper Settings</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Holistic Insights Teaser Card */}
        <div className="bg-gradient-to-tr from-white via-white to-[#EBF1ED]/40 rounded-3xl p-6 sm:p-7 border border-gray-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-9 h-9 rounded-full bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B8E7B] bg-[#EBF1ED] px-3 py-1 rounded-full">
                Weekly Review
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#17201B]">How Your Week Is Going</h3>
            <p className="text-xs text-[#526056] mt-2 leading-relaxed">
              WellSync looks at your food, medicines, and grocery spending to show you how well your healthy habits are working together.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526056]">Simple weekly summary</span>
            <Link
              to="/dashboard/insights"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B8E7B] hover:text-[#567564] transition-colors"
            >
              <span>See Review</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

      </section>

    </div>
  );
}
