import React, { useState } from 'react';
import { 
  ArrowRight, Camera, Sparkles, Calendar, 
  ShoppingCart, Activity, Pill 
} from 'lucide-react';

import mealPlannerImg from '../assets/generated/meal-planner.jpg';
import foodDiaryImg from '../assets/generated/food-diary.jpg';
import groceryListImg from '../assets/generated/grocery-list.jpg';
import medicineTrackerImg from '../assets/generated/medicine-tracker.jpg';
import aiAssistantImg from '../assets/generated/ai-assistant.jpg';
import wellnessInsightsImg from '../assets/generated/wellness-insights.jpg';

export default function Features({ onOpenFoodDemo, onOpenAiDemo }) {
  const [imgErrors, setImgErrors] = useState({});

  const handleImgError = (key) => {
    setImgErrors(prev => ({ ...prev, [key]: true }));
  };

  const featureCards = [
    {
      key: 'mealPlanner',
      image: mealPlannerImg,
      badge: 'Weekly Meals',
      badgeColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      icon: Calendar,
      title: 'Meal Planner',
      description: 'Get healthy, tasty meals planned for your week. Easily pick foods you like, avoid allergies, and stay inside your budget.',
      actionType: 'link',
      actionText: 'See Meal Plans',
      actionHref: '/dashboard',
    },
    {
      key: 'foodDiary',
      image: foodDiaryImg,
      badge: 'Photo Food Scanner',
      badgeColor: 'bg-[#FAF4E8] text-[#D9A441]',
      icon: Camera,
      title: 'Food Diary & Photo Scan',
      description: 'Take a photo of your meal. The app finds the ingredients, estimates nutrition, and saves it to your daily food log.',
      actionType: 'button',
      actionText: 'Try Photo Demo',
      onAction: onOpenFoodDemo,
      isPrimaryAction: true,
    },
    {
      key: 'groceryList',
      image: groceryListImg,
      badge: 'Food Stock & Shopping',
      badgeColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      icon: ShoppingCart,
      title: 'Food Stock & Shopping List',
      description: 'See the food you have at home. The app makes a shopping list from your weekly meals so you buy only what you need.',
      actionType: 'link',
      actionText: 'See Shopping List',
      actionHref: '/dashboard',
    },
    {
      key: 'medicineTracker',
      image: medicineTrackerImg,
      badge: 'Medicine Times',
      badgeColor: 'bg-[#FAF4E8] text-[#D9A441]',
      icon: Pill,
      title: 'Medicine & Habit Times',
      description: 'Set times for your morning and evening medicines. Tap to mark each dose taken and keep family helpers updated.',
      actionType: 'link',
      actionText: 'See Medicine Times',
      actionHref: '/dashboard',
    },
    {
      key: 'aiAssistant',
      image: aiAssistantImg,
      badge: 'Simple Health Answers',
      badgeColor: 'bg-[#EBF1ED] text-[#6B8E7B]',
      icon: Sparkles,
      title: 'AI Health Assistant',
      description: 'Ask any question about food, vitamins, or cooking. Get clear answers in simple English with verified sources.',
      actionType: 'button',
      actionText: 'Ask a Question',
      onAction: onOpenAiDemo,
      isPrimaryAction: true,
    },
    {
      key: 'wellnessInsights',
      image: wellnessInsightsImg,
      badge: 'Health Review',
      badgeColor: 'bg-slate-100 text-[#17201B]',
      icon: Activity,
      title: 'My Health Review',
      description: 'See how your meals, medicine times, and spending connect in easy-to-understand weekly summaries.',
      actionType: 'link',
      actionText: 'See Health Trends',
      actionHref: '/dashboard',
    },
  ];

  return (
    <section id="features" className="py-20 lg:py-28 bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6B8E7B] bg-[#EBF1ED] px-4 py-1.5 rounded-full border border-[#6B8E7B]/20">
            Everything In One Place
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-[#17201B] tracking-tight mt-4 mb-4 leading-tight">
            Everything you need to eat well and live healthy.
          </h2>
          <p className="text-base sm:text-lg text-[#526056] leading-relaxed">
            Six simple tools that work together to make your food, medicines, and daily health easy to manage.
          </p>
        </div>

        {/* 6 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {featureCards.map((card) => {
            const IconComp = card.icon;
            const hasError = imgErrors[card.key];

            return (
              <div
                key={card.key}
                className="bg-white/90 rounded-[28px] sm:rounded-[32px] p-6 sm:p-7 border border-black/[0.05] shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Image Container with Hover Micro-Zoom */}
                  <div className="relative mb-5 aspect-[16/10] rounded-[22px] overflow-hidden bg-[#FAFBF7] shadow-xs">
                    {!hasError ? (
                      <img
                        src={card.image}
                        alt={`${card.title} - WellSync AI Wellness Companion`}
                        onError={() => handleImgError(card.key)}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-tr from-[#EBF1ED] to-white text-center">
                        <IconComp className="w-8 h-8 text-[#6B8E7B] mb-1" />
                        <span className="text-xs font-bold text-[#17201B]">{card.title}</span>
                      </div>
                    )}

                    {/* Gradient Overlay for Tag Readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                    {/* Category Floating Pill Badge */}
                    <div className="absolute bottom-3 left-3">
                      <span className="text-[10px] font-bold text-white bg-black/45 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/20">
                        {card.badge}
                      </span>
                    </div>
                  </div>

                  {/* Title & Icon Header */}
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <span className="w-8 h-8 rounded-full bg-[#EBF1ED] flex items-center justify-center text-[#6B8E7B] shrink-0 group-hover:scale-105 transition-transform">
                      <IconComp className="w-4 h-4" />
                    </span>
                    <h3 className="text-xl font-bold text-[#17201B] group-hover:text-[#6B8E7B] transition-colors">
                      {card.title}
                    </h3>
                  </div>

                  {/* Description */}
                  <p className="text-[#526056] text-xs sm:text-sm leading-relaxed mb-6">
                    {card.description}
                  </p>
                </div>

                {/* Footer Action Strip */}
                <div className="pt-4 border-t border-black/[0.04] flex items-center justify-between">
                  {card.actionType === 'button' ? (
                    <button
                      onClick={card.onAction}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#6B8E7B] hover:bg-[#567564] px-4 py-2 rounded-full transition-all cursor-pointer shadow-xs hover:shadow"
                    >
                      <IconComp className="w-3.5 h-3.5 text-white" />
                      <span>{card.actionText}</span>
                    </button>
                  ) : (
                    <a
                      href={card.actionHref}
                      className="text-xs font-bold text-[#1E293B] group-hover:text-[#6B8E7B] inline-flex items-center gap-1 transition-colors"
                    >
                      <span>{card.actionText}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </a>
                  )}

                  <span className="text-[11px] text-[#64748B] font-semibold">
                    WellSync Core
                  </span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
