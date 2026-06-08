import { useState, useEffect } from 'react';
import { supabase } from './utils/supabase/client';
import { motion, AnimatePresence } from 'motion/react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { OnboardingForm } from './components/OnboardingForm';
import { Dashboard } from './components/Dashboard';
import { UserProfile, AppConfig } from './types';
import { DEFAULT_CONFIG } from './constants';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

import { Toaster, toast } from 'sonner';

export default function App() {
  const [view, setView] = useState<'welcome' | 'onboarding' | 'dashboard'>('welcome');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);

  // Load from local storage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('onoa_user');
    const savedConfig = localStorage.getItem('onoa_config');
    
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setView('dashboard');
    }
    if (savedConfig) {
      setConfig(JSON.parse(savedConfig));
    }
  }, []);

  const handleStart = () => {
    if (user) {
      setView('dashboard');
    } else {
      setView('onboarding');
    }
  };

  const handleOnboardingComplete = async (profile: UserProfile) => {
    // Sauvegarder le profil dans Supabase en utilisant le flux inversé (upsert via whatsapp)
    const { error } = await supabase
      .from('profiles')
      .upsert({
        whatsapp: profile.whatsapp,
        full_name: profile.fullName,
        secondary_whatsapp: profile.secondaryWhatsapp,
        email: profile.email,
        gender: profile.gender,
        age: profile.age,
        role: profile.role || 'client',
        goals: profile.goals,
        other_goal: profile.otherGoal
      }, { onConflict: 'whatsapp' });

    if (error) {
      console.error('Erreur lors de la sauvegarde du profil:', error);
      toast.error('Erreur lors de la sauvegarde de votre profil.');
    }

    setUser(profile);
    localStorage.setItem('onoa_user', JSON.stringify(profile));
    setView('dashboard');
  };

  const handleUpdateConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    localStorage.setItem('onoa_config', JSON.stringify(newConfig));
  };

  const handleLogout = () => {
    localStorage.removeItem('onoa_user');
    setUser(null);
    setView('welcome');
  };

  const handleHome = () => {
    setView('welcome');
  };

  useEffect(() => {
    const styleId = 'cxgenie-visibility-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    
    // Hide CXGenie on onboarding and dashboard
    if (view === 'onboarding' || view === 'dashboard') {
      styleEl.innerHTML = `
        #cxgenie-widget, iframe[src*="cxgenie"], .cg-widget-wrapper, div[data-aid="9fe5b3a7-9221-4259-a42c-c28a3e351951"] {
          display: none !important;
        }
      `;
    } else {
      styleEl.innerHTML = '';
    }
  }, [view]);

  // Load and configure CXGenie widget dynamically based on user session
  useEffect(() => {
    // 1. Remove any existing CXGenie script to allow clean reloading
    const existingScript = document.querySelector('script[src*="cxgenie.ai/widget.js"]');
    if (existingScript) {
      existingScript.remove();
    }
    
    // Also remove the widget container and iframe to force a complete reload
    const widgetContainers = document.querySelectorAll('#cxgenie-widget, .cg-widget-wrapper, iframe[src*="cxgenie"]');
    widgetContainers.forEach(el => el.remove());

    // 2. Create and append the new script element
    const script = document.createElement('script');
    script.src = "https://widget.cxgenie.ai/widget.js";
    script.setAttribute('data-aid', '9fe5b3a7-9221-4259-a42c-c28a3e351951');
    script.setAttribute('data-lang', 'fr');

    if (user) {
      // Custom Auth credentials to skip info capture form inside chatbot
      script.setAttribute('data-token', user.whatsapp); 
      script.setAttribute('data-user-id', user.whatsapp);
      script.setAttribute('data-name', user.fullName);
      script.setAttribute('data-phone', user.whatsapp);
      if (user.email) {
        script.setAttribute('data-email', user.email);
      }
    }

    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-black text-foreground selection:bg-brand-gold/30 flex flex-col items-center justify-center overflow-hidden">
      <AnimatePresence mode="wait">
        {view === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full min-h-[100dvh] flex flex-col"
          >
            <WelcomeScreen onStart={handleStart} config={config} onQuickLogin={handleOnboardingComplete} user={user} />
          </motion.div>
        )}

        {view === 'onboarding' && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full h-screen"
          >
            <OnboardingForm config={config} onComplete={handleOnboardingComplete} onBackToHome={() => setView('welcome')} />
          </motion.div>
        )}

        {view === 'dashboard' && user && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full h-screen"
          >
            <Dashboard 
              user={user} 
              config={config} 
              onLogout={handleLogout} 
              onHome={handleHome}
              onUpdateConfig={handleUpdateConfig}
              onUpdateUser={setUser}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: '#111', color: '#fff', border: '1px solid #333' } }} />
      <Analytics />
      <SpeedInsights />
    </div>
  );
}
