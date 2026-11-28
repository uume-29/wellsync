import React from 'react';
import { Leaf, RefreshCw, Heart, Shield, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#FAFBF7] text-[#526056] pt-14 pb-10 border-t border-black/[0.05]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
        
        {/* Top Footer Row */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 sm:gap-10 pb-10 border-b border-black/[0.05]">
          
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-3.5">
            <div className="flex items-center gap-2 group">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-[#EBF1ED] text-[#6B8E7B]">
                <Leaf className="w-4 h-4 text-[#6B8E7B] transform -translate-x-0.5 -translate-y-0.5" />
                <RefreshCw className="w-3 h-3 text-[#D9A441] absolute transform translate-x-1 translate-y-1 stroke-[2.5]" />
              </div>
              <span className="text-xl font-black tracking-tight text-[#17201B]">
                wellsync<span className="text-[#6B8E7B]">.</span>
              </span>
            </div>

            <p className="text-xs text-[#526056] max-w-sm leading-relaxed">
              Your helpful health companion. Made to help you choose healthy food, manage medicines, and live well every day.
            </p>

            <div className="flex items-center gap-3 text-xs text-[#526056] pt-1">
              <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5 text-[#6B8E7B]" /> Safe & Encrypted</span>
              <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-[#D9A441]" /> Privacy First</span>
            </div>
          </div>

          {/* Nav Col 1: Product */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17201B] mb-3.5">Features</h4>
            <ul className="space-y-2.5 text-xs text-[#526056]">
              <li><a href="#features" className="hover:text-[#17201B] transition-colors">Meal Planner</a></li>
              <li><a href="#features" className="hover:text-[#17201B] transition-colors">Food Diary & Nutrition</a></li>
              <li><a href="#features" className="hover:text-[#17201B] transition-colors">Medicine Times</a></li>
              <li><a href="#features" className="hover:text-[#17201B] transition-colors">AI Health Assistant</a></li>
              <li><a href="/dashboard" className="hover:text-[#17201B] transition-colors">Member Dashboard</a></li>
            </ul>
          </div>

          {/* Nav Col 2: Company */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17201B] mb-3.5">Company</h4>
            <ul className="space-y-2.5 text-xs text-[#526056]">
              <li><a href="#features" className="hover:text-[#17201B] transition-colors">Features</a></li>
              <li><a href="#about" className="hover:text-[#17201B] transition-colors">About Us</a></li>
              <li><a href="#careers" className="hover:text-[#17201B] transition-colors">Careers</a></li>
              <li><a href="#contact" className="hover:text-[#17201B] transition-colors">Contact Support</a></li>
              <li><a href="#press" className="hover:text-[#17201B] transition-colors">Press & Editorial</a></li>
            </ul>
          </div>

          {/* Nav Col 3: Legal & Trust */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17201B] mb-3.5">Legal & Privacy</h4>
            <ul className="space-y-2.5 text-xs text-[#526056]">
              <li><a href="#privacy" className="hover:text-[#17201B] transition-colors">Privacy Policy</a></li>
              <li><a href="#terms" className="hover:text-[#17201B] transition-colors">Terms of Service</a></li>
              <li><a href="#security" className="hover:text-[#17201B] transition-colors">Data Security</a></li>
              <li><a href="#medical-disclaimer" className="hover:text-[#17201B] transition-colors">Medical Disclaimer</a></li>
              <li><a href="#cookie-settings" className="hover:text-[#17201B] transition-colors">Cookie Preferences</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#6B7280] gap-3">
          <p>© 2026 WellSync Inc. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Crafted with care for human wellness <Heart className="w-3.5 h-3.5 text-[#6B8E7B] fill-[#6B8E7B]" />
          </p>
        </div>

      </div>
    </footer>
  );
}
