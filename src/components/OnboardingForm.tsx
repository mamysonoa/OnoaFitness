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

export function OnboardingForm({ onComplete, onBackToHome, config }: OnboardingFormProps) {
  const [step, setStep] = useState(1);
  const [showEmail, setShowEmail] = useState(false);
  const [whatsappVerificationStep, setWhatsappVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const [formData, setFormData] = useState<Partial<UserProfile & { email?: string }>>({
    fullName: '',
    whatsapp: '',
    email: '',
    gender: '' as any,
    age: '20/Mai/2000',
    goals: {
      primary: '' as any,
      secondary: '' as any,
      tertiary: '' as any
    },
    role: 'client'
  });

  const nextStep = () => setStep((s) => s + 1);
  const prevStep = () => setStep((s) => s - 1);

  useEffect(() => {
    if (step === 6) {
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
    const code = `ONOA-${Math.floor(1000 + Math.random() * 9000)}`;
    setVerificationCode(code);
    setIsVerifying(true);
    
    try {
      const { error } = await supabase
        .from('whatsapp_verification_codes')
        .insert([{ 
           code, 
           whatsapp_number: normalizeIvoryCoastPhone(formData.whatsapp || '') 
        }]);

      if (error) throw error;
      setWhatsappVerificationStep(true);

      // Écoute en temps réel du changement de statut via Supabase
      const channel = supabase.channel(`code_${code}`)
        .on('postgres_changes', { 
           event: 'UPDATE', 
           schema: 'public', 
           table: 'whatsapp_verification_codes', 
           filter: `code=eq.${code}` 
        }, (payload: any) => {
           if (payload.new.status === 'verified') {
             toast.success("Authentification réussie !");
             nextStep();
             supabase.removeChannel(channel);
           }
        })
        .subscribe();

    } catch (e: any) {
      toast.error("Erreur de connexion. Veuillez réessayer.");
      console.error(e);
    } finally {
      setIsVerifying(false);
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
                {whatsappVerificationStep ? "Vérification WhatsApp" : <Typewriter phrases={TYPEWRITER_PHRASES} />}
              </h2>
            </div>

            {whatsappVerificationStep ? (
              <div className="space-y-5">
                <div className="text-center text-white/70 text-xs mb-2 leading-relaxed">
                  Pour sécuriser votre compte, veuillez envoyer ce code secret à notre assistant virtuel sur WhatsApp.
                </div>

                <div className="bg-black/50 border border-brand-border rounded-xl p-6 text-center space-y-4">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">Votre Code Secret</div>
                  <div className="text-3xl sm:text-4xl tracking-widest text-white font-mono font-black select-all py-2">
                    {verificationCode}
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-4">
                  <a
                    href={`https://wa.me/2250101352836?text=${encodeURIComponent(verificationCode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                  >
                    <Button className="w-full h-16 bg-[#25D366] hover:bg-[#1DA851] text-white font-black rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs shadow-lg flex items-center justify-center gap-2">
                      <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 3.825.001 6.938 3.113 6.939 6.937 0 3.825-3.114 6.938-6.939 6.938z" /></svg>
                      Ouvrir WhatsApp
                    </Button>
                  </a>

                  <Button
                    onClick={() => {
                      toast.info("Mode démo : Code reçu avec succès.");
                      nextStep();
                    }}
                    variant="outline"
                    className="w-full h-14 bg-transparent border-brand-gold/30 text-brand-gold hover:bg-brand-gold hover:text-black font-black uppercase tracking-widest text-xs transition-all"
                  >
                    {isVerifying ? 'Vérification en cours...' : "J'ai envoyé le code"}
                  </Button>

                  <Button variant="ghost" onClick={() => setWhatsappVerificationStep(false)} className="w-full h-12 text-white/40 hover:text-white text-xs uppercase tracking-widest">
                    Modifier le numéro
                  </Button>
                </div>
              </div>
            ) : (
              <>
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
                      <button onClick={() => setShowEmail(!showEmail)} className="p-1.5 rounded-full bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20 transition-colors">
                        {showEmail ? <ChevronLeft className="w-4 h-4 rotate-90" /> : <MoreHorizontal className="w-4 h-4" />}
                      </button>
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

                  <AnimatePresence>
                    {showEmail && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
                        <Label className="text-[10px] uppercase tracking-[0.2em] text-white opacity-50 ml-1">Email (Optionnel)</Label>
                        <Input placeholder="votre@email.com" type="email" className="h-14 bg-black border-brand-border rounded-xl focus:visible:ring-brand-gold text-brand-cream placeholder:opacity-30 text-base px-6" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <Button disabled={!isStep1Valid || isVerifying} onClick={handleStartVerification} className="w-full h-16 bg-brand-gold text-black font-black rounded-xl mt-4 transition-all active:scale-95 uppercase tracking-widest text-xs shadow-[0_10px_30px_rgba(199,162,124,0.3)]">
                  Continuer <ChevronRight className="ml-2 w-5 h-5" />
                </Button>
              </>
            )}
          </motion.div>
        );

      case 2:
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

      case 3:
      case 4:
      case 5:
        const priorityKey = step === 3 ? 'primary' : step === 4 ? 'secondary' : 'tertiary';
        const priorityLabel = step === 3 ? '🏆 Priorité 1' : step === 4 ? '🥈 Priorité 2' : '🥉 Priorité 3';
        const prioritySub = step === 3 ? 'Votre objectif principal' : step === 4 ? 'Un levier complémentaire' : 'Dernier ajustement';

        const currentSelection = formData.goals?.[priorityKey];
        const isChoiceMade = !!currentSelection;

        return (
          <motion.div key={`step${step}`} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-4 sm:space-y-6 bg-brand-dark-gray border border-brand-border p-4 sm:p-8 rounded-[24px] sm:rounded-[32px] flex flex-col relative">
            <div className="space-y-1 flex-shrink-0">
              <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">{priorityLabel}</div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{prioritySub}</h2>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-3 py-2">
              {FITNESS_GOALS
                .filter(g => {
                  if (formData.goals?.[priorityKey] === g.label) return true;
                  const otherSelections = Object.entries(formData.goals!)
                    .filter(([key]) => key !== priorityKey)
                    .map(([, val]) => val);
                  return !otherSelections.includes(g.label);
                })
                .map((goal) => (
                  <button
                    key={goal.label}
                    onClick={() => handleGoalToggle(goal.label, priorityKey)}
                    className={`p-3 sm:p-4 rounded-xl border text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all text-center flex flex-col items-center gap-2 ${formData.goals?.[priorityKey] === goal.label ? 'bg-brand-gold border-brand-gold text-black scale-105 shadow-xl' : 'bg-black/50 border-brand-border text-white/40 hover:border-brand-gold/30'}`}
                  >
                    <span className="text-base sm:text-xl opacity-60">
                      {goal.label === 'musculation' ? '💪' :
                        goal.label === 'perte de poids' ? '⚖️' :
                          goal.label === 'remise en forme' ? '⚡' :
                            goal.label === 'mobilité & pilate' ? '🧘' :
                              goal.label === 'cours collectifs' ? '👥' :
                                goal.label === 'cardio' ? '❤️' :
                                  goal.label === 'récupération' ? '🔋' : '✨'}
                    </span>
                    {goal.label}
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

      case 6:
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

      case 7:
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
        {step < 6 && (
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
