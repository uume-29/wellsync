import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Activity, ArrowLeft, ChevronRight, Sparkles, RefreshCw, AlertCircle,
  Calendar, BookOpen, Pill, ShoppingCart
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { formatWholeCurrency } from '../../utils/currency';
import insightsHeaderImg from '../../assets/dashboard/wellness-insights.jpg';

export default function InsightsView() {
  const { user } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [insightsData, setInsightsData] = useState(null);

  const fetchInsights = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.insights.getWeekly();
      if (res?.success) {
        setInsightsData(res);
      } else {
        setError(res?.message || 'Failed to load weekly insights');
      }
    } catch (err) {
      console.error('[Insights View Error]:', err);
      setError(err.response?.data?.message || 'Could not load your live wellness insights.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const weeklyBudget = user?.preferences?.weeklyBudget || insightsData?.weeklyBudget || 2500;
  const calorieTarget = user?.preferences?.calorieTarget || insightsData?.calorieTarget || 2000;
  const dietaryRestrictions = user?.preferences?.dietaryRestrictions || [];

  const habitData = insightsData?.dailyHabits || [];
  const averageWeeklyScore = insightsData?.averageWeeklyScore || 0;
  const totalMealsLogged = insightsData?.totalMealsLogged || 0;
  const totalDosesTaken = insightsData?.totalDosesTaken || 0;
  const totalDosesScheduled = insightsData?.totalDosesScheduled || 0;
  const medAdherenceRate = insightsData?.medAdherenceRate || 0;
  const grocerySpent = insightsData?.grocerySpent || 0;
  const hasLoggedActivity = Boolean(insightsData?.hasLoggedActivity);
  const reflections = insightsData?.reflections || [];

  return (
    <div className="space-y-8 animate-fade-slide-up pb-16">
      
      {/* Top Breadcrumb */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50 rounded-lg px-1.5 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard Home</span>
        </Link>
      </div>

      {/* ============================================================ */}
      {/* 1. VISUAL HEADER WITH DEDICATED AI INSIGHTS VISUAL           */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-[#1E293B]">
              <Activity className="w-3.5 h-3.5 text-[#6B8E7B]" />
              <span>Weekly Review</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E293B] tracking-tight">
              My Weekly Health Review
            </h1>
            
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-xl">
              See how your food diary entries, medicine times, and shopping budget came together this week.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="bg-[#EBF1ED] text-[#6B8E7B] font-bold px-3 py-1 rounded-lg">
                Score: {averageWeeklyScore}/100
              </span>
              <span className="bg-[#F8FAF7] border border-gray-200 text-[#1E293B] font-semibold px-3 py-1 rounded-lg">
                Calorie Goal: {calorieTarget} kcal/day
              </span>
              <span className="bg-[#FAF4E8] text-[#D9A441] font-semibold px-3 py-1 rounded-lg">
                Weekly Food Budget: {formatWholeCurrency(weeklyBudget)}
              </span>
              {dietaryRestrictions.length > 0 && (
                <span className="bg-[#EBF1ED] text-[#6B8E7B] font-semibold px-3 py-1 rounded-lg">
                  Focus: {dietaryRestrictions.slice(0, 2).join(', ')}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-[#EBF1ED] group">
              {!imgError ? (
                <img
                  src={insightsHeaderImg}
                  alt="Sleek modern tablet computer resting flat on white oak desk displaying circular habit rings and health charts with linen journal"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-tr from-[#EBF1ED] to-white text-center">
                  <Activity className="w-8 h-8 text-[#6B8E7B] mb-2" />
                  <span className="text-xs font-bold text-[#1E293B]">Weekly Habits</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs">
                <span className="font-bold bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-md text-[11px]">
                  Weekly Review
                </span>
                <span className="text-[10px] text-[#FAF4E8] font-semibold">
                  Updated Automatically
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="flex-1 font-medium">{error}</span>
          <button
            onClick={fetchInsights}
            className="text-amber-700 hover:text-amber-900 font-bold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-gray-200/90 shadow-2xs flex flex-col items-center justify-center gap-3 text-gray-500 text-xs">
          <RefreshCw className="w-6 h-6 animate-spin text-[#6B8E7B]" />
          <span className="font-medium">Loading your weekly summary...</span>
        </div>
      ) : (
        <>
          {/* ============================================================ */}
          {/* 2. THREE CORE SUMMARY METRICS CARDS                          */}
          {/* ============================================================ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-3xl border border-gray-200/90 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B8E7B]">
                  Habits Kept
                </span>
                <span className="text-xs font-bold text-[#6B8E7B] bg-[#EBF1ED] px-2 py-0.5 rounded-md">
                  {hasLoggedActivity ? 'Active' : 'No Data'}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#1E293B]">{averageWeeklyScore}%</p>
              <p className="text-xs text-[#64748B] mt-1">
                {hasLoggedActivity ? 'Based on your past 7 days' : 'Start tracking to build your routine'}
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-200/90 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D9A441]">
                  Medicines Taken
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                  {medAdherenceRate}%
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#1E293B]">
                {totalDosesTaken} / {Math.max(totalDosesTaken, totalDosesScheduled)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">Doses taken as scheduled</p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-200/90 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E293B]">
                  Grocery Spending
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                  grocerySpent <= weeklyBudget
                    ? 'text-[#6B8E7B] bg-[#EBF1ED]'
                    : 'text-amber-700 bg-amber-50'
                }`}>
                  {grocerySpent <= weeklyBudget ? 'Within Budget' : 'Over Budget'}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#1E293B]">
                {formatWholeCurrency(grocerySpent)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                From {formatWholeCurrency(weeklyBudget)} weekly budget
              </p>
            </div>
          </div>

          {/* ============================================================ */}
          {/* 3. 7-DAY HABIT ADHERENCE VISUAL CHART                        */}
          {/* ============================================================ */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B8E7B]">
                  7-Day Summary
                </span>
                <h2 className="text-lg font-extrabold text-[#1E293B]">
                  How Consistently You Tracked Food and Medicines
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold text-[#64748B]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6B8E7B]" />
                  <span>Daily Habits</span>
                </div>
              </div>
            </div>

            {/* Bar Chart Container */}
            <div className="grid grid-cols-7 gap-3 pt-4 items-end h-48 border-b border-gray-100 pb-2">
              {habitData.map((d) => (
                <div key={d.date} className="flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-bold text-[#1E293B] opacity-0 group-hover:opacity-100 transition-opacity">
                    {d.score}%
                  </span>
                  <div 
                    className={`w-full max-w-[40px] rounded-xl transition-all duration-500 shadow-2xs cursor-pointer ${
                      d.score > 0
                        ? 'bg-gradient-to-t from-[#6B8E7B] to-[#88ac97] hover:brightness-110'
                        : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                    style={{ height: `${Math.max(8, d.score)}%` }}
                    title={`${d.day}: ${d.mealsLogged} meals logged, ${d.medsTaken} doses taken`}
                  />
                  <span className="text-xs font-bold text-[#64748B] group-hover:text-[#1E293B] transition-colors">
                    {d.day}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                Total Meals Saved: <strong className="text-[#1E293B]">{totalMealsLogged}</strong>
              </span>
              <span>
                {hasLoggedActivity
                  ? `Tracked on ${habitData.filter((d) => d.score > 0).length} of 7 days`
                  : 'No entries recorded in the past 7 days'}
              </span>
            </div>
          </div>

          {/* ============================================================ */}
          {/* 4. AI ACTIONABLE WEEKLY SYNTHESIS                            */}
          {/* ============================================================ */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#6B8E7B]" />
              <h2 className="text-lg font-extrabold text-[#1E293B]">
                Helpful Tips for You
              </h2>
            </div>

            <div className="space-y-3">
              {reflections.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F8FAF7] border border-gray-100 flex items-start gap-3">
                  <span className="text-base">{item.icon}</span>
                  <div>
                    <h4 className="text-xs font-bold text-[#1E293B]">{item.title}</h4>
                    <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard/food-diary"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B8E7B] hover:text-[#567564] bg-[#EBF1ED] px-3 py-1.5 rounded-xl transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Add Food</span>
                </Link>
                <Link
                  to="/dashboard/medicines"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D9A441] hover:text-[#b8852e] bg-[#FAF4E8] px-3 py-1.5 rounded-xl transition-colors"
                >
                  <Pill className="w-3.5 h-3.5" />
                  <span>View Medicines</span>
                </Link>
              </div>

              <Link
                to="/dashboard/meals"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B8E7B] hover:text-[#567564] transition-colors"
              >
                <span>View Weekly Meal Plan</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
