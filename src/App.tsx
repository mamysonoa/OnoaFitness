import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { OnboardingForm } from './components/OnboardingForm';
import { Dashboard } from './components/Dashboard';
import { UserProfile, AppConfig } from './types';
import { DEFAULT_CONFIG } from './constants';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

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
    setView('onboarding');
  };

  const handleOnboardingComplete = (profile: UserProfile) => {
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
              onUpdateConfig={handleUpdateConfig}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <Analytics />
      <SpeedInsights />
    </div>
  );
}
