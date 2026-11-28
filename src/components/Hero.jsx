import React, { useState } from 'react';
import { ArrowRight, ChevronRight, Check, Camera, Utensils, Activity, Users } from 'lucide-react';

// Authentic WellSync Photography Assets
import foodBowlImg from '../assets/food-bowl.jpg';
import heroCoupleImg from '../../public/assets/wellnsync-couple-hero.jpg';
import mealPlannerImg from '../assets/generated/meal-planner.jpg';
import foodDiaryImg from '../assets/generated/food-diary.jpg';
import wellnessInsightsImg from '../assets/generated/wellness-insights.jpg';

export default function Hero({ onOpenSignup }) {
  const [hoveredCard, setHoveredCard] = useState(null);
  const [activeCard, setActiveCard] = useState(2); // Center card active by default

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // 5 Curated Gallery items with calibrated proportions and optical framing
  const galleryItems = [
    {
      id: 'food-bowl',
      title: 'Mediterranean Bowl',
      badge: 'Mediterranean Bowl',
      icon: Utensils,
      src: foodBowlImg,
      alt: 'Nutrient-dense Mediterranean grain and avocado wellness bowl',
      objectPosition: 'center 28%',
      // Symmetrical desktop sizing: Outer left wing
      desktopClass: 'w-[155px] md:w-[170px] lg:w-[185px] xl:w-[200px] h-[215px] md:h-[235px] lg:h-[255px] xl:h-[275px] rounded-[22px]',
    },
    {
      id: 'hero-couple',
      title: 'Mindful Habits',
      badge: 'Mindful Habits',
      icon: Users,
      src: heroCoupleImg,
      alt: 'Young couple enjoying healthy breakfast bowls and WellSync wellness app together',
      objectPosition: '50% 18%', // Perfectly frames faces at eye level and the table tablet
      // Symmetrical desktop sizing: Mid left wing
      desktopClass: 'w-[180px] md:w-[195px] lg:w-[215px] xl:w-[235px] h-[255px] md:h-[275px] lg:h-[305px] xl:h-[325px] rounded-[26px]',
    },
    {
      id: 'meal-planner',
      title: 'AI Meal Plan',
      badge: 'AI Meal Plan',
      metric: '98% Match',
      isHero: true,
      icon: Utensils,
      src: mealPlannerImg,
      alt: 'Golden pan-seared salmon with roasted sweet potatoes, bok choy and tricolor quinoa',
      objectPosition: 'center 42%', // Focuses on the lemon-herb salmon fillet and roasted vegetables
      // Symmetrical desktop sizing: Center Anchor Hero (Prominent but balanced, ~395px max)
      desktopClass: 'w-[230px] md:w-[260px] lg:w-[290px] xl:w-[320px] h-[300px] md:h-[335px] lg:h-[365px] xl:h-[395px] rounded-[30px] z-20',
    },
    {
      id: 'food-diary',
      title: 'Food Vision Scan',
      badge: 'Food Vision Scan',
      icon: Camera,
      src: foodDiaryImg,
      alt: 'Smartphone camera scanning avocado poached egg toast for instant nutritional macro breakdown',
      objectPosition: 'center 35%', // Smartphone screen and poached egg toast in crisp focus
      // Symmetrical desktop sizing: Mid right wing
      desktopClass: 'w-[180px] md:w-[195px] lg:w-[215px] xl:w-[235px] h-[255px] md:h-[275px] lg:h-[305px] xl:h-[325px] rounded-[26px]',
    },
    {
      id: 'wellness-insights',
      title: 'Wellness Trends',
      badge: 'Wellness Trends',
      icon: Activity,
      src: wellnessInsightsImg,
      alt: 'WellSync dashboard displayed on tablet propped on sunlit natural wooden desk',
      objectPosition: 'center 30%', // Captures tablet screen analytics dials and coffee cup
      // Symmetrical desktop sizing: Outer right wing
      desktopClass: 'w-[155px] md:w-[170px] lg:w-[185px] xl:w-[200px] h-[215px] md:h-[235px] lg:h-[255px] xl:h-[275px] rounded-[22px]',
    },
  ];

  const handleCardInteraction = (index) => {
    setActiveCard(index);
  };

  return (
    <section id="home" className="relative pt-8 sm:pt-12 lg:pt-16 pb-12 sm:pb-16 lg:pb-20 overflow-hidden bg-transparent">
      
      {/* Soft ambient stage glow centered behind the composition */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/4 w-[70vw] max-w-[850px] h-[380px] rounded-full pointer-events-none -z-10 blur-[120px] opacity-40"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(107, 142, 123, 0.18) 0%, rgba(235, 241, 237, 0.35) 45%, rgba(250, 244, 232, 0.2) 70%, transparent 85%)'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        
        {/* Top Pill Tag - Clean, spacious, perfectly positioned */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF1ED] border border-[#6B8E7B]/20 text-xs font-semibold text-[#6B8E7B] mb-5 sm:mb-6 shadow-2xs animate-fade-slide-up">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6B8E7B] animate-pulse" />
          <span>Easy Healthy Food & Daily Habits</span>
        </div>

        {/* 1. Large Bold Centered Headline with Refined Editorial Oval */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[66px] font-black tracking-tight text-[#17201B] leading-[1.14] sm:leading-[1.1] max-w-4xl mx-auto mb-4 sm:mb-5">
          Fresh and healthy habits for your{' '}
          <span className="relative inline-block whitespace-nowrap ml-1 sm:ml-1.5">
            <span className="relative z-10 px-3 sm:px-4 py-0.5 text-[#17201B]">lifestyle</span>
            
            {/* Elegant, perfectly proportioned hand-drawn green oval outline */}
            <svg
              className="absolute -inset-x-2 sm:-inset-x-3 -inset-y-1 sm:-inset-y-1.5 w-[calc(100%+16px)] sm:w-[calc(100%+24px)] h-[calc(100%+8px)] sm:h-[calc(100%+12px)] pointer-events-none text-[#6B8E7B] z-0 overflow-visible"
              viewBox="0 0 240 76"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="none"
            >
              <path
                d="M 14,38 C 14,16 66,7 122,6 C 182,5 228,14 230,36 C 232,58 186,70 122,71 C 58,72 12,60 14,38 Z"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-90 drop-shadow-2xs"
              />
            </svg>
          </span>
        </h1>

        {/* 2. Short, well-spaced description */}
        <p className="text-base sm:text-lg lg:text-[19px] text-[#526056] font-normal leading-relaxed max-w-2xl mx-auto mb-7 sm:mb-8">
          Easy meal plans, photo food scanning, and simple health answers — made to help you eat well and live healthy every day.
        </p>

        {/* 3. Two Elegant CTA Buttons: Soft-green primary + minimal secondary */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-8 sm:mb-10 lg:mb-12">
          <button
            onClick={onOpenSignup}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#6B8E7B] hover:bg-[#567564] active:scale-[0.98] text-white font-bold text-base px-8 py-3.5 rounded-full shadow-[0_4px_18px_rgba(107,142,123,0.35)] hover:shadow-[0_6px_24px_rgba(107,142,123,0.45)] transition-all cursor-pointer group"
          >
            <span>Get Started Free</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            onClick={() => scrollToSection('features')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-transparent hover:bg-black/[0.04] text-[#17201B] hover:text-[#6B8E7B] font-semibold text-base px-6 py-3.5 rounded-full transition-all cursor-pointer"
          >
            <span>See how it works</span>
            <ChevronRight className="w-4 h-4 text-[#526056]" />
          </button>
        </div>

        {/* 4. REFINED HERO IMAGE GALLERY: Harmonious Symmetrical Composition */}
        <div className="relative w-full max-w-7xl mx-auto">
          
          {/* DESKTOP & TABLET VIEW: Symmetrical 5-Card Arch with Balanced Heights */}
          <div className="hidden md:flex items-end justify-center gap-3 lg:gap-4 xl:gap-5 pt-2 pb-3 px-2">
            {galleryItems.map((item, index) => {
              const isHovered = hoveredCard === index;
              const isActive = activeCard === index;
              const isCenterHero = item.isHero;

              return (
                <div
                  key={item.id}
                  className="relative shrink-0 flex flex-col items-center justify-end"
                >
                  {/* Card Container with GPU-accelerated lift & scale */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`View ${item.title}`}
                    onClick={() => handleCardInteraction(index)}
                    onMouseEnter={() => setHoveredCard(index)}
                    onMouseLeave={() => setHoveredCard(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardInteraction(index);
                      }
                    }}
                    className={`
                      relative overflow-hidden cursor-pointer select-none
                      border-2 bg-[#FAFBF7]
                      transition-all duration-300 ease-out will-change-transform
                      focus:outline-none focus-visible:ring-4 focus-visible:ring-[#6B8E7B]/50
                      motion-reduce:transition-none motion-reduce:transform-none
                      ${item.desktopClass}
                      ${
                        isCenterHero
                          ? 'border-white ring-1 ring-black/[0.06] shadow-[0_20px_45px_-10px_rgba(20,40,25,0.14)]'
                          : 'border-white/95 ring-1 ring-black/[0.04] shadow-[0_10px_28px_-6px_rgba(20,35,25,0.07)]'
                      }
                      ${
                        isHovered
                          ? 'scale-[1.025] -translate-y-2 z-40 shadow-[0_24px_50px_-12px_rgba(20,40,25,0.20)] border-white ring-2 ring-[#6B8E7B]/50'
                          : isActive && !isCenterHero
                          ? 'scale-[1.015] -translate-y-1.5 z-30 shadow-[0_16px_36px_-8px_rgba(20,40,25,0.12)] ring-1 ring-[#6B8E7B]/30'
                          : 'scale-100 translate-y-0 z-10'
                      }
                    `}
                  >
                    {/* The Full Photo with Calibrated Object-Position */}
                    <img
                      src={item.src}
                      alt={item.alt}
                      className="w-full h-full object-cover pointer-events-none transition-transform duration-700 ease-out"
                      style={{ objectPosition: item.objectPosition }}
                      loading="eager"
                    />

                    {/* Subtle Warm Vignette Overlay */}
                    <div 
                      className={`
                        absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent
                        pointer-events-none transition-opacity duration-300
                        ${isCenterHero ? 'opacity-60' : isHovered ? 'opacity-70' : 'opacity-30'}
                      `}
                    />

                    {/* Consistent, Small, Elegant Floating Glass Pill Label */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-start pointer-events-none">
                      <div 
                        className={`
                          inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                          bg-white/95 backdrop-blur-md border border-black/[0.06] shadow-xs
                          text-[11px] font-semibold text-[#17201B] transition-all duration-300
                          ${isHovered ? 'bg-white shadow-sm ring-1 ring-[#6B8E7B]/30' : ''}
                        `}
                      >
                        {isCenterHero ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#6B8E7B] animate-pulse" />
                            <span>{item.title}</span>
                            <span className="text-[10px] font-bold text-[#6B8E7B] bg-[#EBF1ED] px-1.5 py-0.5 rounded-full">
                              98% Match
                            </span>
                          </>
                        ) : (
                          <>
                            <item.icon className="w-3 h-3 text-[#6B8E7B]" />
                            <span>{item.title}</span>
                          </>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

          {/* MOBILE VIEW: Intentional Editorial Composition (Zero Horizontal Scrollbar) */}
          <div className="md:hidden flex flex-col gap-3 px-1 sm:px-2">
            
            {/* Mobile Hero Centerpiece (Salmon Meal Plan) */}
            <div 
              role="button"
              tabIndex={0}
              onClick={() => setActiveCard(2)}
              className="w-full aspect-[16/10] rounded-2xl overflow-hidden relative shadow-sm border-2 border-white bg-[#FAFBF7]"
            >
              <img
                src={galleryItems[2].src}
                alt={galleryItems[2].alt}
                className="w-full h-full object-cover"
                style={{ objectPosition: galleryItems[2].objectPosition }}
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
              
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 pointer-events-none">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md border border-black/5 shadow-xs text-xs font-semibold text-[#17201B]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B8E7B]" />
                  <span>AI Meal Plan</span>
                  <span className="text-[10px] font-bold text-[#6B8E7B] bg-[#EBF1ED] px-1.5 py-0.5 rounded-full">98% Match</span>
                </div>
              </div>
            </div>

            {/* Mobile 2x2 Editorial Grid for the Remaining 4 Supporting Images */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {[galleryItems[0], galleryItems[1], galleryItems[3], galleryItems[4]].map((item) => (
                <div
                  key={item.id}
                  className="w-full aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden relative shadow-2xs border border-white bg-[#FAFBF7]"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="w-full h-full object-cover"
                    style={{ objectPosition: item.objectPosition }}
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-2 left-2 right-2 text-left pointer-events-none">
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-md border border-black/5 shadow-2xs text-[10px] font-semibold text-[#17201B]">
                      <item.icon className="w-2.5 h-2.5 text-[#6B8E7B]" />
                      <span className="truncate">{item.badge}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* Understated Editorial Trust Strip beneath gallery */}
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 pt-5 sm:pt-6 text-xs font-semibold text-[#526056]">
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#6B8E7B]" />
              <span>Healthy, Science-Backed Food</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#6B8E7B]" />
              <span>Scan Meals from Photos</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#6B8E7B]" />
              <span>Fits Your Daily Life</span>
            </span>
          </div>

        </div>

      </div>
    </section>
  );
}
