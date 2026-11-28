import React, { useState } from 'react';
import { Leaf, RefreshCw, Menu, X, ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';

export default function Navbar({ user, onOpenLogin, onOpenSignup, onGoToDashboard, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-black/[0.04] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-20 sm:h-22">
          
          {/* Logo with clean editorial brand styling matching reference ("fitprep." style) */}
          <a href="#" className="flex items-center gap-2 group">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-full bg-[#EBF1ED] text-[#6B8E7B] group-hover:bg-[#EBF1ED]/80 transition-colors">
              <Leaf className="w-4.5 h-4.5 text-[#6B8E7B] transform -translate-x-0.5 -translate-y-0.5" />
              <RefreshCw className="w-3.5 h-3.5 text-[#D9A441] absolute transform translate-x-1 translate-y-1 stroke-[2.5]" />
            </div>
            <span className="text-xl sm:text-2xl font-black tracking-tight text-[#17201B]">
              wellsync<span className="text-[#6B8E7B]">.</span>
            </span>
          </a>

          {/* Desktop Navigation Links - Centered, quiet, understated */}
          <nav className="hidden md:flex items-center gap-9">
            <a href="#home" className="text-sm font-semibold text-[#17201B] hover:text-[#6B8E7B] transition-colors">
              About
            </a>
            <a href="#features" className="text-sm font-medium text-[#526056] hover:text-[#17201B] transition-colors">
              Features
            </a>
            <a href="#trust" className="text-sm font-medium text-[#526056] hover:text-[#17201B] transition-colors">
              Why WellSync
            </a>
            <a href="/dashboard" className="text-sm font-medium text-[#526056] hover:text-[#17201B] transition-colors">
              Dashboard
            </a>
          </nav>

          {/* Desktop Action Buttons - Refined pills matching reference */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={onGoToDashboard}
                  className="inline-flex items-center gap-2 bg-[#6B8E7B] hover:bg-[#567564] text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-xs hover:shadow transition-all cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>My Dashboard</span>
                </button>
                <button
                  onClick={onLogout}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#17201B] p-2 transition-colors cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <button 
                  onClick={onOpenLogin}
                  className="text-sm font-semibold text-[#17201B] hover:text-[#6B8E7B] px-4 py-2 transition-colors cursor-pointer"
                >
                  Log in
                </button>
                <button 
                  onClick={onOpenSignup}
                  className="inline-flex items-center gap-1.5 border border-black/15 hover:border-black/30 hover:bg-black/[0.03] text-[#17201B] text-sm font-semibold px-5 py-2 rounded-full transition-all cursor-pointer"
                >
                  <span>Get app</span>
                </button>
                <button 
                  onClick={onOpenSignup}
                  className="inline-flex items-center gap-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white text-sm font-semibold px-5 py-2 rounded-full shadow-xs hover:shadow transition-all cursor-pointer"
                >
                  <span>Start free</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-[#17201B] p-2 rounded-full hover:bg-black/5 cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FDFBF7] border-b border-black/[0.06] px-6 py-6 shadow-xl animate-in slide-in-from-top-2">
          <div className="flex flex-col gap-4">
            <a 
              href="#home" 
              onClick={() => setMobileMenuOpen(false)} 
              className="text-base font-semibold text-[#17201B] py-1"
            >
              About
            </a>
            <a 
              href="#features" 
              onClick={() => setMobileMenuOpen(false)} 
              className="text-base font-medium text-[#526056] py-1"
            >
              Features
            </a>
            <a 
              href="#trust" 
              onClick={() => setMobileMenuOpen(false)} 
              className="text-base font-medium text-[#526056] py-1"
            >
              Why WellSync
            </a>
            <a 
              href="/dashboard" 
              onClick={() => setMobileMenuOpen(false)} 
              className="text-base font-medium text-[#526056] py-1"
            >
              Dashboard
            </a>

            <div className="pt-4 border-t border-black/10 flex flex-col gap-3">
              {user ? (
                <>
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onGoToDashboard(); }}
                    className="w-full flex items-center justify-center gap-2 bg-[#6B8E7B] hover:bg-[#567564] text-white py-3 rounded-full font-semibold shadow-xs transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" /> My Dashboard
                  </button>
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onLogout(); }}
                    className="w-full text-center py-2.5 text-sm font-semibold text-red-600 border border-gray-200 rounded-full"
                  >
                    Logout ({user.email})
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onOpenLogin(); }}
                    className="w-full text-center py-2.5 text-base font-semibold text-[#17201B] border border-black/15 rounded-full"
                  >
                    Log in
                  </button>
                  <button 
                    onClick={() => { setMobileMenuOpen(false); onOpenSignup(); }}
                    className="w-full flex items-center justify-center gap-2 bg-[#6B8E7B] hover:bg-[#567564] text-white py-3 rounded-full font-semibold shadow-xs transition-colors"
                  >
                    Start free
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
