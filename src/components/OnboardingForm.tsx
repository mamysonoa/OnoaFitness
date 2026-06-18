import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserProfile, FitnessGoal, UserRole, AppConfig } from '@/types';
import { FITNESS_GOALS } from '@/constants';
import { ChevronLeft, ChevronRight, CheckCircle2, User, Phone, Target, Trophy, ArrowLeft, MoreHorizontal, Download } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { normalizeIvoryCoastPhone } from '@/utils/phone';

interface OnboardingFormProps {
  onComplete: (profile: UserProfile) => void;
  onBackToHome: () => void;
  config: AppConfig;
  siteContent: Record<string, any>;
  language?: 'fr' | 'en';
  initialProfile?: UserProfile;
}

const ROLES: { id: UserRole; label: string; icon: string }[] = [
  { id: 'client', label: 'Client (Membre)', icon: '👤' },
  { id: 'admin', label: 'Administrateur', icon: '🔑' },
  { id: 'manager', label: 'Gestionnaire', icon: '📈' },
  { id: 'dev', label: 'Développeur', icon: '💻' },
  { id: 'support', label: 'Assistance', icon: '🎧' },
];

const TYPEWRITER_PHRASES = ["Commençons l'expérience.", "Prenons contact.", "Rejoignez l'élite ONOA."];

const Typewriter = React.memo(({ phrases }: { phrases: string[] }) => {
  const [text, setText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = phrases[phraseIndex];
    let timeout: any;
    if (isDeleting) {
      if (text.length > 0) {
        timeout = setTimeout(() => setText(current.substring(0, text.length - 1)), 40);
      } else {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
      }
    } else {
      if (text.length < current.length) {
        timeout = setTimeout(() => setText(current.substring(0, text.length + 1)), 80);
      } else {
        timeout = setTimeout(() => setIsDeleting(true), 2500);
      }
    }
    return () => clearTimeout(timeout);
  }, [text, isDeleting, phraseIndex, phrases]);

  return (
    <span className="inline-block relative">
      {text}
      <span className="absolute -right-3 top-0 bottom-0 w-1.5 bg-brand-gold animate-pulse" />
    </span>
  );
});

export function OnboardingForm({ onComplete, onBackToHome, config, siteContent, language, initialProfile }: OnboardingFormProps) {
  const getContent = (key: string, defaultValue: string) => {
    const entry = siteContent && siteContent[key];
    if (entry === undefined || entry === null) return defaultValue;
    if (typeof entry === 'object') {
      if (language && language !== 'fr' && entry[language]) {
        return entry[language];
      }
      return entry.default !== undefined ? entry.default : defaultValue;
    }
    return entry;
  };

  const goalsString = getContent('onboarding.priorities.list', 'perte de poids, remise en forme, mobilité & pilate, musculation, cours collectifs, cardio, récupération, autres');
  const DYNAMIC_GOALS = goalsString.split(',').map((s: string) => s.trim()).filter(Boolean);

  const [step, setStep] = useState(() => {
    if (initialProfile) {
      if (!initialProfile.whatsapp || !initialProfile.fullName) return 1;
      return 4; // Skip auth if already logged in
    }
    return 1;
  });

  const [password, setPassword] = useState('');
  const [isCheckingMail, setIsCheckingMail] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [formData, setFormData] = useState<Partial<UserProfile & { email?: string }>>({
    fullName: initialProfile?.fullName || '',
    whatsapp: initialProfile?.whatsapp || '',
    email: initialProfile?.email || '',
    gender: initialProfile?.gender || '' as any,
    age: initialProfile?.age || '20/Mai/2000',
    goals: initialProfile?.goals || {
      primary: '' as any,
      secondary: '' as any,
      tertiary: '' as any
    },
    role: initialProfile?.role || 'client'
  });

  const nextStep = () => setStep((s) => s + 1);
  const prevStep = () => setStep((s) => s - 1);

  useEffect(() => {
    if (step === 8) {
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
      }, 250);
    }
  }, [step]);

  const handleGoalToggle = (goal: FitnessGoal, priority: 'primary' | 'secondary' | 'tertiary') => {
    setFormData(prev => ({
      ...prev,
      goals: {
        ...prev.goals!,
        [priority]: goal
      }
    }));
  };

  const isStep1Valid =
    (formData.fullName?.trim() || '').length >= 3 &&
    /^\d{10}$/.test(formData.whatsapp || '') &&
    formData.gender !== '';

  const handleStartVerification = async () => {
    if (!formData.email || !password) {
      toast.error("Veuillez remplir l'email et le mot de passe");
      return;
    }
    setIsVerifying(true);

    try {
      const { error } = await supabase.auth.signUp({
        email: formData.email,
        password,
        options: {
          data: {
            full_name: formData.fullName,
            whatsapp: normalizeIvoryCoastPhone(formData.whatsapp || ''),
            gender: formData.gender,
          }
        }
      });

      if (error) throw error;
      setStep(3); // Go to email verification check
    } catch (e: any) {
      toast.error("Erreur d'inscription. " + e.message);
      console.error(e);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCheckVerification = async () => {
    setIsCheckingMail(true);
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (user && user.email_confirmed_at) {
        toast.success("Email vérifié avec succès !");
        setStep(4);
      } else {
        toast.error("Votre email n'est pas encore vérifié. Veuillez rafraîchir la page après avoir cliqué sur le lien.");
      }
    } catch (e) {
      toast.error("Erreur lors de la vérification.");
    } finally {
      setIsCheckingMail(false);
    }
  };

  const handleGoogleSignup = async () => {
    // Save partial data in localStorage to recover after Google redirect
    localStorage.setItem('pending_onboarding_whatsapp', normalizeIvoryCoastPhone(formData.whatsapp || ''));
    localStorage.setItem('pending_onboarding_gender', formData.gender || '');
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      toast.error("Erreur de connexion Google");
    }
  };

  const AgePicker = () => {
    const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 110 }, (_, i) => (currentYear - i).toString());

    const [d, m, y] = (formData.age || '20/Mai/2000').split('/');

    const calculateAge = (day: string, month: string, year: string) => {
      const monthIdx = months.indexOf(month);
      const birthDate = new Date(parseInt(year), monthIdx, parseInt(day));
      const today = new Date(2026, 4, 20); // 20/05/2026
      let age = today.getFullYear() - birthDate.getFullYear();
      const currentMonthValue = today.getMonth() - birthDate.getMonth();
      if (currentMonthValue < 0 || (currentMonthValue === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    };

    const age = calculateAge(d, m, y);
    const isValidAge = age >= 12;

    const updateDate = (newD: string, newM: string, newY: string) => {
      setFormData({ ...formData, age: `${newD}/${newM}/${newY}` });
    };

    const SelectCol = ({ items, current, onSelect, label }: { items: string[], current: string, onSelect: (val: string) => void, label: string }) => (
      <div className="flex-1 flex flex-col gap-1">
        <span className="text-[8px] uppercase tracking-widest text-white/30 text-center font-bold px-1">{label}</span>
        <div className="relative">
          <select
            value={current}
            onChange={(e) => onSelect(e.target.value)}
            className="w-full h-14 sm:h-16 appearance-none bg-black/50 border border-brand-border rounded-xl text-center text-sm sm:text-lg font-black text-white px-4 focus:outline-none focus:border-brand-gold focus:ring-1 focus:ring-brand-gold transition-all"
            style={{ textAlignLast: 'center' }}
          >
            {items.map(item => <option key={item} value={item} className="bg-brand-dark-gray text-white">{item}</option>)}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-brand-gold">
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 sm:w-4 sm:h-4">
              <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    );

    return (
      <div className="space-y-8">
        <div className="flex gap-2 sm:gap-4 p-4 sm:p-6 bg-black/40 rounded-[24px] border border-white/5 shadow-inner">
          <SelectCol items={days} current={d} onSelect={(val) => updateDate(val, m, y)} label="Jour" />
          <SelectCol items={months} current={m} onSelect={(val) => updateDate(d, val, y)} label="Mois" />
          <SelectCol items={years} current={y} onSelect={(val) => updateDate(d, m, val)} label="Année" />
        </div>

        <div className="flex flex-col items-center justify-center space-y-2 py-2">
          <div className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold/60">Âge de l'Athlète</div>
          <motion.div
            key={age}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative"
          >
            <div className={`text-6xl sm:text-7xl font-black italic tracking-tighter ${isValidAge ? 'text-brand-gold' : 'text-red-500'}`}>
              {!isNaN(age) && age > 0 ? age : ''} {(!isNaN(age) && age > 0) && <span className="text-xl sm:text-2xl not-italic uppercase tracking-widest ml-1">Ans</span>}
            </div>
            {isValidAge && (
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute inset-0 bg-brand-gold/20 blur-xl rounded-full -z-10"
              />
            )}
          </motion.div>
          {!isValidAge && (
            <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest">Âge minimum requis : 12 ans</p>
          )}
        </div>
      </div>
    );
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <motion.div key="step1" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-6 sm:space-y-8 bg-brand-dark-gray border border-brand-border p-6 sm:p-10 rounded-[32px] shadow-2xl">
            <div className="space-y-1 text-center min-h-[4rem]">
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                <Typewriter phrases={TYPEWRITER_PHRASES} />
              </h2>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase tracking-[0.2em] text-white opacity-50 ml-1">Nom Complet</Label>
                <div className="relative">
                  <Input placeholder="Alexis Chevalier" className="h-14 bg-black border-brand-border rounded-xl focus:visible:ring-brand-gold text-brand-cream placeholder:opacity-30 text-base px-6" value={formData.fullName} onChange={(e) => {
                    const val = e.target.value.replace(/[^a-zA-ZÀ-ÿ\s-]/g, '');
                    setFormData({ ...formData, fullName: val });
                  }} />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] uppercase tracking-[0.2em] text-white opacity-50 ml-1">Numéro WhatsApp</Label>
                </div>
                <div className="relative flex items-center bg-black border border-brand-border rounded-xl focus-within:ring-1 focus-within:ring-brand-gold overflow-hidden">
                  <div className="px-4 py-4 text-brand-cream opacity-50 bg-white/5 font-mono border-r border-brand-border">
                    +225
                  </div>
                  <Input placeholder="0172501137" className="h-14 bg-transparent border-0 focus-visible:ring-0 text-brand-cream placeholder:opacity-30 text-base px-4 font-mono w-full" value={formData.whatsapp} maxLength={10} onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                    setFormData({ ...formData, whatsapp: val });
                  }} />
                </div>
              </div>

              <div className="pt-2">
                <Label className="text-[10px] uppercase tracking-[0.2em] text-white opacity-50 ml-1 block mb-3">Genre</Label>
                <div className="flex justify-between items-center gap-3">
                  {['femme', 'homme'].map((g) => (
                    <button key={g} onClick={() => setFormData({ ...formData, gender: g as any })} className={`flex-1 h-14 rounded-xl border-2 transition-all flex items-center justify-center gap-2 ${formData.gender === g ? 'bg-brand-gold/70 border-brand-gold/40 text-black font-black shadow-[0_0_20px_rgba(199,162,124,0.1)]' : 'bg-black border-brand-border text-white/40 hover:border-white/20'}`}>
                      <span className="text-xs uppercase tracking-[0.1em] font-black">{g}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <Button disabled={!isStep1Valid} onClick={() => {
              if (initialProfile) setStep(4);
              else setStep(2);
            }} className="w-full h-16 bg-brand-gold text-black font-black rounded-xl mt-4 transition-all active:scale-95 uppercase tracking-widest text-xs shadow-[0_10px_30px_rgba(199,162,124,0.3)]">
              Continuer <ChevronRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>
        );

      case 2:
        return (
          <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-6 sm:space-y-8 bg-brand-dark-gray border border-brand-border p-6 sm:p-10 rounded-[32px] shadow-2xl">
            <div className="space-y-1 text-center min-h-[4rem]">
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                Création de Compte
              </h2>
              <p className="text-white/50 text-xs">Veuillez sécuriser votre accès</p>
            </div>

            <div className="space-y-4">
              <input
                type="email"
                placeholder="Adresse Email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full h-14 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-bold placeholder:text-white/30 focus:border-brand-gold focus:ring-1 focus:ring-brand-gold outline-none transition-all"
              />
              <input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-14 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-bold placeholder:text-white/30 focus:border-brand-gold focus:ring-1 focus:ring-brand-gold outline-none transition-all"
              />
              <Button 
                onClick={handleStartVerification}
                disabled={isVerifying}
                className="w-full h-14 bg-brand-gold text-black font-black uppercase tracking-widest text-xs rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_30px_rgba(199,162,124,0.3)]"
              >
                {isVerifying ? 'Création...' : 'S\'inscrire'}
              </Button>
              
              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink-0 mx-4 text-white/30 text-[10px] uppercase font-bold tracking-widest">Ou continuer avec</span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>

              <Button 
                onClick={handleGoogleSignup}
                variant="outline"
                className="w-full h-14 bg-white text-black hover:bg-gray-100 hover:text-black font-black text-xs rounded-xl flex items-center justify-center gap-3 transition-all"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Google
              </Button>
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button onClick={prevStep} variant="ghost" className="w-full text-white/40 hover:text-white uppercase tracking-widest text-[10px]">Retour</Button>
            </div>
          </motion.div>
        );

      case 3:
        return (
          <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="space-y-6 sm:space-y-8 bg-brand-dark-gray border border-brand-border p-6 sm:p-10 rounded-[32px] shadow-2xl">
            <div className="space-y-4 text-center">
              <h2 className="text-xl sm:text-2xl font-bold text-brand-gold leading-tight">
                Vérifiez votre Email
              </h2>
              <p className="text-white/70 text-xs leading-relaxed">
                Un lien de vérification a été envoyé à <strong>{formData.email}</strong>. 
                Veuillez cliquer sur le lien dans l'email pour confirmer votre compte, puis revenez ici.
              </p>
            </div>

            <Button 
              onClick={handleCheckVerification} 
              disabled={isCheckingMail}
              className="w-full h-16 bg-white text-black font-black rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs shadow-lg flex items-center justify-center gap-2"
            >
              {isCheckingMail ? 'Vérification...' : 'J\'ai vérifié mon email'}
            </Button>
            <div className="flex gap-3 pt-4">
              <Button onClick={() => setStep(2)} variant="ghost" className="w-full text-white/40 hover:text-white uppercase tracking-widest text-[10px]">Modifier l'email</Button>
            </div>
          </motion.div>
        );

      case 4:
        const dobArr = (formData.age || '20/Mai/2000').split('/');
        const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
        const mIdx = months.indexOf(dobArr[1]);
        const birthDate = new Date(parseInt(dobArr[2]), mIdx === -1 ? 4 : mIdx, parseInt(dobArr[0]));
        const today = new Date(2026, 4, 20);
        let calcAge = today.getFullYear() - birthDate.getFullYear();
        const diffM = today.getMonth() - birthDate.getMonth();
        if (diffM < 0 || (diffM === 0 && today.getDate() < birthDate.getDate())) calcAge--;
        const isAgeValid = calcAge >= 12;

        return (
          <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-4 sm:space-y-8 bg-brand-dark-gray border border-brand-border p-5 sm:p-8 rounded-[24px] sm:rounded-[32px]">
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">Profil</div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">Qui êtes-vous ?</h2>
            </div>

            <div className="space-y-6 sm:space-y-10">
              <div className="space-y-3 sm:space-y-4">
                <Label className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-white opacity-50 ml-1">Sélection de l'Âge</Label>
                <AgePicker />
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={prevStep} variant="secondary" className="h-14 sm:h-16 w-16 sm:w-20 rounded-xl bg-black border border-brand-border text-white/30 hover:text-white transition-colors"><ChevronLeft className="w-5 h-5" /></Button>
              <Button disabled={!isAgeValid} onClick={nextStep} className="flex-1 h-14 sm:h-16 bg-brand-gold text-black font-extrabold rounded-xl uppercase tracking-widest text-[10px] sm:text-xs shadow-[0_10px_30px_rgba(199,162,124,0.2)]">Suivant <ChevronRight className="ml-2 w-4 h-4" /></Button>
            </div>
          </motion.div>
        );

      case 5:
      case 6:
      case 7:
        const priorityKey = step === 5 ? 'primary' : step === 6 ? 'secondary' : 'tertiary';
        const priorityLabel = step === 5 ? '🏆 Priorité 1' : step === 6 ? '🥈 Priorité 2' : '🥉 Priorité 3';
        const prioritySub = step === 5 ? 'Votre objectif principal' : step === 6 ? 'Un levier complémentaire' : 'Dernier ajustement';

        const currentSelection = formData.goals?.[priorityKey];
        const isChoiceMade = !!currentSelection;

        return (
          <motion.div key={`step${step}`} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-4 sm:space-y-6 bg-brand-dark-gray border border-brand-border p-4 sm:p-8 rounded-[24px] sm:rounded-[32px] flex flex-col relative">
            <div className="space-y-1 flex-shrink-0">
              <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">{priorityLabel}</div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{prioritySub}</h2>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-3 py-2">
              {DYNAMIC_GOALS
                .filter(g => {
                  if (formData.goals?.[priorityKey] === g) return true;
                  const otherSelections = Object.entries(formData.goals!)
                    .filter(([key]) => key !== priorityKey)
                    .map(([, val]) => val);
                  return !otherSelections.includes(g as any);
                })
                .map((goal) => (
                  <button
                    key={goal}
                    onClick={() => handleGoalToggle(goal as any, priorityKey)}
                    className={`p-3 sm:p-4 rounded-xl border text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all text-center flex flex-col items-center gap-2 ${formData.goals?.[priorityKey] === goal ? 'bg-brand-gold border-brand-gold text-black scale-105 shadow-xl' : 'bg-black/50 border-brand-border text-white/40 hover:border-brand-gold/30'}`}
                  >
                    <span className="text-base sm:text-xl opacity-60">
                      {goal.toLowerCase() === 'musculation' ? '💪' :
                        goal.toLowerCase() === 'perte de poids' ? '⚖️' :
                          goal.toLowerCase() === 'remise en forme' ? '⚡' :
                            goal.toLowerCase() === 'mobilité & pilate' ? '🧘' :
                              goal.toLowerCase() === 'cours collectifs' ? '👥' :
                                goal.toLowerCase() === 'cardio' ? '❤️' :
                                  goal.toLowerCase() === 'récupération' ? '🔋' : '✨'}
                    </span>
                    {goal}
                  </button>
                ))}
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={prevStep} variant="secondary" className="h-14 sm:h-16 w-16 sm:w-20 rounded-xl bg-black border border-brand-border text-white/30 hover:text-white transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <div className="flex-1 flex gap-3">
                <Button onClick={nextStep} variant="ghost" className="flex-1 h-14 sm:h-16 text-white/20 hover:text-white/50 text-[10px] uppercase tracking-widest font-bold">
                  Ignorer
                </Button>
                <Button
                  disabled={!isChoiceMade}
                  onClick={nextStep}
                  className={`group h-14 sm:h-16 rounded-xl transition-all flex items-center justify-center ${isChoiceMade ? 'bg-brand-gold text-black w-20 sm:w-24 opacity-100' : 'bg-white/5 border border-white/10 text-white/10 w-16 sm:w-20 opacity-40 cursor-not-allowed'}`}
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </motion.div>
        );

      case 8:
        return (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 sm:space-y-10 text-center bg-black/80 p-6 sm:p-12 rounded-[40px] sm:rounded-[56px] backdrop-blur-3xl border border-brand-gold/30 shadow-[0_40px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(199,162,124,0.1)] mx-2 relative overflow-hidden"
          >
            {/* Background Branding */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 opacity-10 pointer-events-none">
              <img src={config.logoUrl || undefined} alt="ONOA" className="w-40 sm:w-60 object-contain filter brightness-0 invert" />
            </div>

            <div className="relative z-10">
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
                className="bg-brand-gold p-6 sm:p-10 rounded-full shadow-[0_0_60px_rgba(199,162,124,0.4)]"
              >
                <Trophy className="w-12 h-12 sm:w-20 sm:h-20 text-black fill-black/20" />
              </motion.div>
              <motion.div animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }} transition={{ repeat: Infinity, duration: 2.5 }} className="absolute inset-0 bg-brand-gold/30 rounded-full -z-10 blur-3xl" />
            </div>

            <div className="space-y-4 sm:space-y-6 relative z-10">
              <div className="space-y-1">
                <h2 className="text-4xl sm:text-6xl font-black text-white italic tracking-tighter uppercase leading-none">FÉLICITATIONS !</h2>
                <div className="h-1 w-20 bg-brand-gold mx-auto rounded-full" />
              </div>

              <p className="text-brand-cream/60 text-[10px] sm:text-xs uppercase tracking-[0.4em] font-black max-w-[280px] mx-auto">Bienvenue dans l'élite du wellness à Abidjan</p>

              <div className="bg-brand-dark-gray/50 p-6 sm:p-8 rounded-[28px] sm:rounded-[36px] border border-brand-gold/20 shadow-inner relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-gold/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[28px] sm:rounded-[36px]" />
                <p className="text-brand-gold text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] mb-2">Récompense Membre</p>
                <p className="text-white text-lg sm:text-2xl font-black uppercase italic tracking-tight leading-tight">1 SÉANCE <span className="text-brand-gold">OFFERTE</span></p>
                <p className="text-white/40 text-[9px] uppercase tracking-widest mt-2 font-bold">Valeur : 5,000 F CFA</p>
              </div>
            </div>

            <div className="w-full space-y-4 relative z-10">
              {(config.guideUrl && config.guideUrl.length > 5) && (
                <a href={config.guideUrl} target="_blank" rel="noreferrer" download className="w-full block">
                  <Button variant="outline" className="w-full h-16 sm:h-20 bg-transparent border-brand-gold/40 text-brand-gold hover:bg-brand-gold hover:text-black transition-all flex items-center justify-center gap-3 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs active:scale-[0.98]">
                    <Download className="w-5 h-5" />
                    Télécharger le Guide
                  </Button>
                </a>
              )}

              <Button onClick={() => {
                const normalizedProfile = {
                  ...formData,
                  whatsapp: normalizeIvoryCoastPhone(formData.whatsapp || ''),
                  role: 'client'
                } as UserProfile;
                onComplete(normalizedProfile);
              }} className="w-full h-16 sm:h-20 bg-white text-black font-black text-[11px] sm:text-sm rounded-2xl hover:bg-brand-gold transition-all shadow-[0_20px_40px_rgba(255,255,255,0.1)] uppercase tracking-[0.3em] active:scale-[0.98]">
                Découvrir l'Expérience
              </Button>
            </div>

            {/* Gold Accents */}
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-brand-gold/5 blur-[80px] rounded-full pointer-events-none" />
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 blur-[60px] rounded-full pointer-events-none" />
          </motion.div>
        );

      case 9:
        return (
          <motion.div key="role-picker" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 sm:space-y-8 bg-brand-dark-gray border border-brand-border p-6 sm:p-10 rounded-[36px] sm:rounded-[48px] mx-2">
            <div className="text-center space-y-1 sm:space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Mode de Test</h2>
              <p className="text-[9px] sm:text-xs text-brand-gold uppercase tracking-widest opacity-60">Choisissez votre profil d'accès</p>
            </div>
            <div className="space-y-2 sm:space-y-3">
              {ROLES.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setFormData({ ...formData, role: role.id })}
                  className={`w-full p-4 sm:p-5 rounded-2xl border-2 flex items-center gap-3 sm:gap-4 transition-all ${formData.role === role.id ? 'bg-brand-gold border-brand-gold text-black scale-105 shadow-lg' : 'bg-black border-brand-border text-white/50 hover:border-brand-gold/30'
                    }`}
                >
                  <span className="text-xl sm:text-2xl">{role.icon}</span>
                  <span className="font-bold flex-1 text-left text-xs sm:text-base">{role.label}</span>
                  {formData.role === role.id && <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                </button>
              ))}
            </div>
            <Button onClick={() => {
              const normalizedProfile = {
                ...formData,
                whatsapp: normalizeIvoryCoastPhone(formData.whatsapp || '')
              } as UserProfile;
              onComplete(normalizedProfile);
            }} className="w-full h-14 sm:h-16 bg-brand-gold text-black font-black rounded-2xl text-xs sm:text-lg transition-transform active:scale-95 uppercase">Lancer le Dashboard</Button>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative h-full w-full flex flex-col items-center justify-start py-4 sm:py-6 px-4 sm:p-8 sm:pt-12 overflow-y-auto overflow-x-hidden no-scrollbar bg-black">
      <div className="w-full max-w-sm sm:max-w-xl md:max-w-2xl flex items-center justify-between mb-4 sm:mb-8 mt-1 sm:mt-0 flex-shrink-0">
        <Button onClick={step === 1 ? onBackToHome : prevStep} variant="ghost" className="text-white/40 hover:text-brand-gold group h-8 sm:h-10 px-2 sm:px-4">
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 group-hover:-translate-x-1 transition-transform" />
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">Retour</span>
        </Button>
        {step < 8 && (
          <div className="flex gap-1 sm:gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <div key={s} className={`h-1 sm:h-1.5 w-3 sm:w-6 rounded-full transition-all duration-500 ${s <= step ? 'bg-brand-gold' : 'bg-secondary'}`} />
            ))}
          </div>
        )}
      </div>

      <div className="w-full max-w-md sm:max-w-xl md:max-w-2xl z-10 flex-1 flex flex-col justify-start sm:justify-center py-2">
        <div className="mb-4 sm:mb-8 text-center flex-shrink-0">
          <h1 className="text-[8px] sm:text-[10px] font-bold text-brand-gold uppercase tracking-[0.4em] mb-1">Accès Instantané</h1>
          <p className="text-base sm:text-xl font-extrabold text-white leading-tight">Finalisez votre profil athlète</p>
        </div>
        <div className="w-full">
          <AnimatePresence mode="wait">
            {renderStep()}
          </AnimatePresence>
        </div>
      </div>

      <div className="absolute top-20 right-[-10%] w-[100px] sm:w-[150px] h-[100px] sm:h-[150px] bg-brand-gold/10 blur-3xl rounded-full -z-10 pointer-events-none" />
      <div className="absolute bottom-20 left-[-10%] w-[100px] sm:w-[150px] h-[100px] sm:h-[150px] bg-brand-gold/10 blur-3xl rounded-full -z-10 pointer-events-none" />
    </div>
  );
}
