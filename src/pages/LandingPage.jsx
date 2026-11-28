import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import TrustStrip from '../components/TrustStrip';
import Features from '../components/Features';
import FinalCTA from '../components/FinalCTA';
import Footer from '../components/Footer';
import FoodAnalysisModal from '../components/FoodAnalysisModal';
import AiAssistantModal from '../components/AiAssistantModal';
import AuthModal from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signup'); // 'signup' or 'login'

  const handleOpenSignup = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      setAuthMode('signup');
      setAuthModalOpen(true);
    }
  };

  const handleOpenLogin = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      setAuthMode('login');
      setAuthModalOpen(true);
    }
  };

  const handleAuthSuccess = () => {
    setAuthModalOpen(false);
    navigate('/dashboard');
  };

  const handleGoToDashboard = () => {
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen bg-[#F8FAF7] text-[#17201B] font-sans antialiased selection:bg-[#6B8E7B]/20 selection:text-[#1E293B] relative overflow-x-hidden p-2 sm:p-4 md:p-6 lg:p-8">
      
      {/* Ambient background pastel gradient accents matching refined sage & warm cream identity */}
      <div 
        className="fixed top-0 left-0 w-[55vw] h-[55vw] max-w-[700px] max-h-[700px] rounded-full pointer-events-none -z-10 blur-[110px] opacity-60"
        style={{
          background: 'radial-gradient(circle, rgba(107, 142, 123, 0.16) 0%, rgba(235, 241, 237, 0.3) 50%, transparent 80%)'
        }}
      />
      <div 
        className="fixed top-8 right-0 w-[50vw] h-[50vw] max-w-[650px] max-h-[650px] rounded-full pointer-events-none -z-10 blur-[120px] opacity-50"
        style={{
          background: 'radial-gradient(circle, rgba(217, 164, 65, 0.12) 0%, rgba(250, 244, 232, 0.35) 50%, transparent 80%)'
        }}
      />
      <div 
        className="fixed -bottom-20 left-1/4 w-[45vw] h-[45vw] max-w-[600px] max-h-[600px] rounded-full pointer-events-none -z-10 blur-[130px] opacity-40"
        style={{
          background: 'radial-gradient(circle, rgba(252, 231, 243, 0.45) 0%, rgba(254, 215, 226, 0.2) 50%, transparent 80%)'
        }}
      />
      <div 
        className="fixed bottom-0 -right-20 w-[40vw] h-[40vw] max-w-[550px] max-h-[550px] rounded-full pointer-events-none -z-10 blur-[110px] opacity-45"
        style={{
          background: 'radial-gradient(circle, rgba(107, 142, 123, 0.12) 0%, rgba(235, 241, 237, 0.25) 60%, transparent 80%)'
        }}
      />

      {/* Main Elevated Card Canvas - Crisp warm off-white surface with soft rounded corners */}
      <div className="max-w-[1440px] mx-auto bg-[#FDFBF7] rounded-[28px] sm:rounded-[36px] lg:rounded-[44px] shadow-[0_20px_70px_-15px_rgba(20,35,25,0.06)] border border-black/[0.04] overflow-hidden transition-all duration-300">
        
        {/* Navbar with Auth awareness */}
        <Navbar 
          user={user}
          onOpenLogin={handleOpenLogin}
          onOpenSignup={handleOpenSignup}
          onGoToDashboard={handleGoToDashboard}
          onLogout={handleLogout}
        />

        {/* Main Landing Page Content */}
        <main>
          {/* 1. Hero with Organic Visual Showcase */}
          <Hero onOpenSignup={handleOpenSignup} />

          {/* 2. Trust Strip */}
          <TrustStrip />

          {/* 3. Core Features with Live Modals */}
          <Features 
            onOpenFoodDemo={() => setFoodModalOpen(true)}
            onOpenAiDemo={() => setAiModalOpen(true)}
          />

          {/* 4. Final CTA */}
          <FinalCTA onOpenSignup={handleOpenSignup} />
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Interactive Modals */}
      <FoodAnalysisModal 
        isOpen={foodModalOpen}
        onClose={() => setFoodModalOpen(false)}
      />

      <AiAssistantModal 
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
      />

      <AuthModal 
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
