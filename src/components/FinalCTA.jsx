import React from 'react';
import { ArrowRight, Leaf, ShieldCheck, Sparkles } from 'lucide-react';

export default function FinalCTA({ onOpenSignup }) {
  return (
    <section className="py-12 sm:py-20 px-4 sm:px-8 lg:px-12 bg-transparent">
      <div className="max-w-6xl mx-auto rounded-[32px] sm:rounded-[44px] bg-gradient-to-br from-[#FAFBF9] via-[#FAF4E8]/40 to-[#F2F6F3]/60 border border-gray-200/80 p-8 sm:p-14 lg:p-20 text-center relative overflow-hidden shadow-xs">
        
        {/* Background Soft Glows */}
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#6B8E7B]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-[#FCE7F3]/30 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto">
          {/* Subtle leaf icon header */}
          <div className="w-12 h-12 rounded-full bg-white/90 border border-black/5 mx-auto flex items-center justify-center mb-6 shadow-xs">
            <Leaf className="w-6 h-6 text-[#6B8E7B]" />
          </div>

          {/* Heading */}
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[#17201B] mb-5 leading-tight">
            Start building healthier <br className="hidden sm:inline" />
            everyday habits today.
          </h2>

          <p className="text-base sm:text-lg text-[#526056] max-w-xl mx-auto mb-9 leading-relaxed">
            Start eating better, tracking your daily food and medicines, and feeling good every day.
          </p>

          {/* Soft-green CTA button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onOpenSignup}
              className="inline-flex items-center justify-center gap-2.5 bg-[#6B8E7B] hover:bg-[#567564] active:scale-[0.98] text-white font-bold text-base px-9 py-4 rounded-full shadow-[0_4px_18px_rgba(107,142,123,0.35)] hover:shadow-[0_6px_24px_rgba(107,142,123,0.45)] transition-all cursor-pointer group"
            >
              <span>Get started free</span>
              <ArrowRight className="w-4.5 h-4.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Trust Badges */}
          <div className="mt-10 pt-7 border-t border-black/10 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs font-semibold text-[#526056]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#6B8E7B]" /> Free 14-day trial
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#6B8E7B]" /> Cancel anytime
            </span>
            <span className="flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-[#6B8E7B]" /> No credit card required
            </span>
          </div>

        </div>
      </div>
    </section>
  );
}
