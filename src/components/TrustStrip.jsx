import React from 'react';
import { UserCheck, Cpu, ShieldCheck, BookOpenCheck } from 'lucide-react';

export default function TrustStrip() {
  const benefits = [
    {
      icon: UserCheck,
      title: "Made For You",
      description: "Matches your food likes, allergies, and daily budget."
    },
    {
      icon: Cpu,
      title: "Smart Technology",
      description: "Uses smart AI to make your meal planning and food search quick."
    },
    {
      icon: ShieldCheck,
      title: "Private & Safe",
      description: "Your health information is secure and never sold or shared."
    },
    {
      icon: BookOpenCheck,
      title: "Trusted Health Facts",
      description: "Helpful food facts from trusted public health guides."
    }
  ];

  return (
    <section id="trust" className="py-12 sm:py-16 bg-[#FAFBF7]/60 border-y border-black/[0.04]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {benefits.map((item, index) => {
            const IconComp = item.icon;
            return (
              <div 
                key={index}
                className="flex items-start gap-4 p-4 sm:p-5 rounded-2xl bg-white/80 border border-black/[0.04] shadow-xs hover:shadow-md hover:bg-white transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EBF1ED] flex items-center justify-center shrink-0 text-[#6B8E7B]">
                  <IconComp className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#17201B] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#526056] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
