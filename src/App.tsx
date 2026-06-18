import { useState, useEffect, useRef } from 'react';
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
  const userRef = useRef<UserProfile | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [siteContent, setSiteContent] = useState<Record<string, any>>({});
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [isInitializing, setIsInitializing] = useState(true);

  const handleUpdateLanguage = (lang: 'fr' | 'en') => {
    setLanguage(lang);
    localStorage.setItem('onoa_lang', lang);
  };

  // Load site content from Supabase
  useEffect(() => {
    const fetchSiteContent = async () => {
      const { data } = await supabase.from('site_content').select('*');
      if (data) {
        const contentMap: Record<string, any> = {};
        data.forEach((item: any) => {
          contentMap[item.key] = item.value;
        });
        setSiteContent(contentMap);
      }
    };

    fetchSiteContent();

    const channel = supabase
      .channel('public:site_content')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_content' }, () => {
        fetchSiteContent();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Load auth state
  useEffect(() => {
    // Check for OAuth errors in URL
    if (window.location.hash && window.location.hash.includes('error_description')) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const errorDesc = hashParams.get('error_description');
      if (errorDesc?.includes('already registered')) {
        toast.error("Cet email est déjà utilisé avec un mot de passe. Veuillez vous connecter avec votre mot de passe.");
      } else if (errorDesc) {
        toast.error(`Erreur d'authentification : ${errorDesc}`);
      }
      // Clean up hash
      window.history.replaceState(null, '', window.location.pathname);
    }

    let mounted = true;

    const initSession = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) throw sessionError;

        if (!session) {
          if (mounted) {
            setView('welcome');
            setUser(null);
            setIsInitializing(false);
          }
          return;
        }

        // L'utilisateur a une session Auth, on vérifie la base de données
        let { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profileError) throw profileError;

        // Récupération des données temporaires de l'onboarding (avant redirection Google)
        const pendingWhatsapp = localStorage.getItem('pending_onboarding_whatsapp');
        const pendingGender = localStorage.getItem('pending_onboarding_gender');
        
        if (!profile.whatsapp && pendingWhatsapp) {
          const { data: updatedProfile, error: updateError } = await supabase
            .from('profiles')
            .update({
              whatsapp: pendingWhatsapp,
              gender: pendingGender || ''
            })
            .eq('id', session.user.id)
            .select()
            .single();
            
          if (updateError) throw updateError;
          if (updatedProfile) profile = updatedProfile;
          
          localStorage.removeItem('pending_onboarding_whatsapp');
          localStorage.removeItem('pending_onboarding_gender');
        }

        if (mounted) {
          const userProfile: UserProfile = {
            fullName: profile.full_name,
            whatsapp: profile.whatsapp,
            secondaryWhatsapp: profile.secondary_whatsapp,
            email: profile.email,
            gender: profile.gender,
            age: profile.age,
            role: profile.role,
            goals: profile.goals,
            otherGoal: profile.other_goal
          };
          setUser(userProfile);
          
          // ROUTEUR IMPLACABLE
          // VERROUILLAGE 1 : Bypass Google OAuth détecté (pas de WhatsApp)
          if (!profile.whatsapp) {
            setView('onboarding'); // OnboardingForm détectera l'absence de WhatsApp et s'ouvrira à l'étape 1
          } 
          // VERROUILLAGE 2 : Onboarding inachevé (pas de goals)
          else if (!profile.goals || typeof profile.goals !== 'object' || !profile.goals.primary || profile.goals.primary === '') {
            setView('onboarding'); // OnboardingForm détectera WhatsApp et s'ouvrira à l'étape 4 (Âge/Goals)
          } 
          // SUCCÈS : Données parfaites
          else {
            setView('dashboard');
          }
        }
      } catch (error) {
        console.error("Erreur d'initialisation :", error);
        // ANTIDOTE LOADER INFINI : En cas d'erreur réseau, on coupe le loader et on déconnecte
        if (mounted) {
           await supabase.auth.signOut();
           setUser(null);
           setView('welcome');
           toast.error("Erreur de synchronisation du profil. Veuillez vous reconnecter.");
        }
      } finally {
        if (mounted) setIsInitializing(false); // Le loader s'enlève TOUJOURS
      }
    };

    initSession();

    // Écouteur de Session Zombie & Changements de compte
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, _session) => {
      // Ignorer les changements de session réels de Supabase si une session démo est en cours
      if (userRef.current?.isDemo) {
        return;
      }

      if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED_FAILED') {
        setUser(null);
        setView('welcome');
      } else if (event === 'SIGNED_IN') {
        // Optionnel : ne pas réafficher le loader si c'est juste un rafraîchissement silencieux
        // Mais par sécurité, on revérifie l'intégrité de la session
        initSession(); 
      }
    });

    const savedConfig = localStorage.getItem('onoa_config');
    const savedLanguage = localStorage.getItem('onoa_lang');
    if (savedConfig) setConfig(JSON.parse(savedConfig));
    if (savedLanguage === 'en' || savedLanguage === 'fr') setLanguage(savedLanguage);

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleStart = () => {
    if (user) {
      setView('dashboard');
    } else {
      setView('onboarding');
    }
  };

  const handleOnboardingComplete = async (profile: UserProfile) => {
    if (profile.isDemo) {
      setUser(profile);
      setView('dashboard');
      toast.success(`Mode Démo activé : Connecté en tant que ${profile.fullName}`);
      return;
    }

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) {
      toast.error('Session expirée. Veuillez vous reconnecter.');
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        whatsapp: profile.whatsapp,
        full_name: profile.fullName,
        secondary_whatsapp: profile.secondaryWhatsapp,
        email: profile.email,
        gender: profile.gender,
        age: profile.age,
        role: profile.role || 'client',
        goals: profile.goals,
        other_goal: profile.otherGoal
      })
      .eq('id', authUser.id);

    if (error) {
      console.error('Erreur lors de la sauvegarde du profil:', error);
      toast.error('Erreur lors de la sauvegarde de votre profil.');
      return;
    }

    setUser(profile);
    setView('dashboard');
  };

  const handleUpdateConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    localStorage.setItem('onoa_config', JSON.stringify(newConfig));
  };

  const handleUpdateUser = async (updatedProfile: UserProfile) => {
    setUser(updatedProfile);
    if (updatedProfile.isDemo) {
      toast.success('Profil démo mis à jour localement');
      return;
    }

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;
    
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: updatedProfile.fullName,
        secondary_whatsapp: updatedProfile.secondaryWhatsapp,
        email: updatedProfile.email,
        gender: updatedProfile.gender,
        age: updatedProfile.age,
        goals: updatedProfile.goals,
        other_goal: updatedProfile.otherGoal
      })
      .eq('id', authUser.id);
      
    if (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      toast.error('Erreur lors de la mise à jour de votre profil.');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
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

  if (isInitializing) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-gold"></div>
      </div>
    );
  }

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
            <WelcomeScreen 
              onStart={handleStart} 
              config={config} 
              onQuickLogin={handleOnboardingComplete} 
              user={user} 
              siteContent={siteContent} 
              language={language}
              onUpdateLanguage={handleUpdateLanguage}
            />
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
            <OnboardingForm 
              config={config} 
              onComplete={handleOnboardingComplete} 
              onBackToHome={() => setView('welcome')} 
              siteContent={siteContent} 
              language={language}
              initialProfile={user || undefined}
            />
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
              onUpdateUser={handleUpdateUser}
              siteContent={siteContent}
              language={language}
              onUpdateLanguage={handleUpdateLanguage}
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
