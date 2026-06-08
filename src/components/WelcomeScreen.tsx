import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { ChevronRight, Menu, Share2, Instagram, Globe, MapPin, Camera, Link2, MessageCircle, Facebook, Video, PlayCircle, X, QrCode, Download, Map, ZoomIn, ZoomOut, RotateCcw, User } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { COACHES, DEFAULT_CONFIG } from '@/constants';
import { AppConfig, UserProfile } from '@/types';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';
import { normalizeIvoryCoastPhone } from '@/utils/phone';

const isFacebookUrl = (url: string) => {
  if (!url) return false;
  return url.includes('facebook.com') || url.includes('fb.watch') || url.includes('fb.gg');
};

const getFacebookEmbedUrl = (url: string) => {
  if (!url) return '';
  let cleanUrl = url.trim();
  try {
    const urlObj = new URL(cleanUrl);
    cleanUrl = `${urlObj.protocol}//${urlObj.hostname}${urlObj.pathname}`;
  } catch (e) {
    // Keep raw URL if URL parsing fails
  }
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(cleanUrl)}&show_text=false&t=0&autoplay=1&mute=0&height=100%&width=100%`;
};

interface WelcomeScreenProps {
  onStart: () => void;
  config: AppConfig;
  onQuickLogin?: (profile: UserProfile) => void;
  user?: UserProfile | null;
}

export function WelcomeScreen({ onStart, config, onQuickLogin, user }: WelcomeScreenProps) {
  const [showQRCode, setShowQRCode] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [showScheduleTabs, setShowScheduleTabs] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<any | null>(null);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
  const [showAllCoaches, setShowAllCoaches] = useState(false);
  const [tourType, setTourType] = useState<'fitness' | 'spa'>('fitness');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [mediaType, setMediaType] = useState<'photos' | 'videos'>('videos');
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [showInstallInstructions, setShowInstallInstructions] = useState(false);
  const [showMapOverlay, setShowMapOverlay] = useState(true);

  // Advanced Lightbox Navigation & Zoom state
  const [lightboxArray, setLightboxArray] = useState<any[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [isEditingZoom, setIsEditingZoom] = useState(false);
  const [zoomInputValue, setZoomInputValue] = useState("");
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  
  const ZOOM_STEPS = [1, 1.2, 1.5, 2];
  
  // Custom login state
  const [showLoginSelection, setShowLoginSelection] = useState(false);
  const [loginStep, setLoginStep] = useState<'input' | 'verifying'>('input');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    if (showFullMap) {
      setShowMapOverlay(true);
    }
  }, [showFullMap]);

  const getProgramUrl = () => {
    const url = config.programMediaUrl || DEFAULT_CONFIG.programMediaUrl;
    if (!url || url === 'input_file_0.png' || url.startsWith('input_file_')) {
      return 'https://ihzvgrjqyyufrjtsiprb.supabase.co/storage/v1/object/sign/Medias/images/affiche%201.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV9jNWZiMDlmZS0zYjFiLTQwZTMtYTBhNS00ZjRiYzczOWI0MTgiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJNZWRpYXMvaW1hZ2VzL2FmZmljaGUgMS5wbmciLCJpYXQiOjE3Nzk3MTI1NzYsImV4cCI6MTgxMTI0ODU3Nn0.7NrSFA935IkOxb36RL3ncwWV1TC3cMn_E-vNPhSJqjA';
    }
    return url;
  };

  const getScheduleUrl = () => {
    const url = config.scheduleMediaUrl || DEFAULT_CONFIG.scheduleMediaUrl;
    if (!url || url === 'input_file_1.png' || url.startsWith('input_file_')) {
      return 'https://ihzvgrjqyyufrjtsiprb.supabase.co/storage/v1/object/sign/Medias/images/HORAIRES%20ONOA.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV9jNWZiMDlmZS0zYjFiLTQwZTMtYTBhNS00ZjRiYzczOWI0MTgiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJNZWRpYXMvaW1hZ2VzL0hPUkFJUkVTIE9OT0EucG5nIiwiaWF0IjoxNzc5NzEyNjU5LCJleHAiOjE4MTEyNDg2NTl9.y_HMip6XR8b-g2pQxQBjBIDcxI_5yyOOX33jNFntN9U';
    }
    return url;
  };

  // Helper to open dynamic lightbox
  const openLightbox = (item: any, sourceList?: any[]) => {
    let list: any[] = [];
    if (sourceList && sourceList.length > 0) {
      list = sourceList;
    } else if (item.url === getProgramUrl() || item.url === getScheduleUrl()) {
      list = [
        { type: 'photo', url: getProgramUrl(), title: "Programme" },
        { type: 'photo', url: getScheduleUrl(), title: "Horaires" }
      ];
    } else {
      list = config.mediaItems || DEFAULT_CONFIG.mediaItems || [];
    }
    
    setLightboxArray(list);
    const idx = list.findIndex(i => i.url === item.url);
    const resolvedIndex = idx >= 0 ? idx : 0;
    setLightboxIndex(resolvedIndex);
    setLightboxItem(list[resolvedIndex] || item);
    setLightboxZoom(1);
  };

  const handleNextMedia = () => {
    if (lightboxArray.length <= 1) return;
    const nextIdx = (lightboxIndex + 1) % lightboxArray.length;
    setLightboxIndex(nextIdx);
    setLightboxItem(lightboxArray[nextIdx]);
    setLightboxZoom(1);
  };

  const handlePrevMedia = () => {
    if (lightboxArray.length <= 1) return;
    const prevIdx = (lightboxIndex - 1 + lightboxArray.length) % lightboxArray.length;
    setLightboxIndex(prevIdx);
    setLightboxItem(lightboxArray[prevIdx]);
    setLightboxZoom(1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || touchStartY === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const diffX = touchStartX - touchEndX;
    const diffY = touchStartY - touchEndY;
    
    // Determine the primary swipe gesture dimension
    if (Math.abs(diffY) > Math.abs(diffX)) {
      // Vertical TikTok-style swipe
      if (Math.abs(diffY) > 40) {
        if (diffY > 0) {
          // Swiped up -> next item
          handleNextMedia();
        } else {
          // Swiped down -> previous item
          handlePrevMedia();
        }
      }
    } else {
      // Horizontal swipe
      if (Math.abs(diffX) > 40) {
        if (diffX > 0) {
          // Swiped left -> next item
          handleNextMedia();
        } else {
          // Swiped right -> previous item
          handlePrevMedia();
        }
      }
    }
    setTouchStartX(null);
    setTouchStartY(null);
  };

  const handleStartLogin = async () => {
    if (!loginPhone || loginPhone.length < 8) {
      toast.error("Veuillez entrer un numéro valide");
      return;
    }
    const code = 'ONOA-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    setLoginCode(code);
    setLoginStep('verifying');

    try {
      const normalizedPhone = normalizeIvoryCoastPhone(loginPhone);
      const { error } = await supabase
        .from('whatsapp_verification_codes')
        .insert([{
          code,
          whatsapp_number: normalizedPhone
        }]);
        
      if (error) throw error;

      // Listen for validation
      const channel = supabase.channel(`login_code_${code}`)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'whatsapp_verification_codes',
          filter: `code=eq.${code}`
        }, async (payload: any) => {
          if (payload.new.status === 'verified') {
            supabase.removeChannel(channel);
            toast.success("Authentification réussie !");
            
            // Fetch profile
            const { data: profileData, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('whatsapp', normalizedPhone)
              .single();
              
            if (profileError || !profileData) {
              toast.error("Profil introuvable. Veuillez vous inscrire.");
              setShowLoginSelection(false);
              return;
            }
            
            // Reconstruct UserProfile
            const profile: UserProfile = {
              fullName: profileData.full_name,
              whatsapp: profileData.whatsapp,
              secondaryWhatsapp: profileData.secondary_whatsapp,
              email: profileData.email,
              gender: profileData.gender as any,
              age: profileData.age,
              role: profileData.role as any,
              goals: profileData.goals,
              otherGoal: profileData.other_goal
            };
            
            if (onQuickLogin) {
              onQuickLogin(profile);
            }
            setShowLoginSelection(false);
          }
        })
        .subscribe();

      // Open WhatsApp
      const whatsappUrl = `https://wa.me/2250172501137?text=${code}`;
      window.open(whatsappUrl, '_blank');

    } catch (err: any) {
      toast.error("Erreur lors de la génération du code.");
      setLoginStep('input');
    }
  };

  // Download media files securely with fallback mechanisms
  const handleDownload = async (url: string, filename: string) => {
    try {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) throw new Error('Network response non OK');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      if (outcome === 'accepted') {
        setInstallPromptEvent(null);
      }
    } else {
      setShowInstallInstructions(true);
    }
  };

  const logoAlignmentClass = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
  }[config.logoAlignment];

  const handleNativeShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'ONOA Fitness',
        text: 'Découvrez l\'élite du fitness digital à Abidjan.',
        url: window.location.href,
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          navigator.clipboard.writeText(window.location.href);
          toast.success("Lien copié dans le presse-papier !");
        }
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Lien copié dans le presse-papier !");
    }
  };

  // Scroll handlers and setup 
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxItem) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleNextMedia();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        handlePrevMedia();
      } else if (e.key === 'Escape') {
        setLightboxItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxItem, lightboxIndex, lightboxArray]);

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col items-center justify-start sm:justify-center p-4 sm:p-8 pt-16 sm:pt-20 lg:pt-24 pb-12 sm:pb-16 overflow-x-hidden overflow-y-auto no-scrollbar bg-black landscape:justify-start">
      {/* Top Navigation Sidebars */}
      <div className="fixed top-6 left-6 right-6 sm:fixed sm:top-8 sm:left-8 sm:right-8 z-[60] flex justify-between items-center w-[calc(100%-48px)] sm:w-[calc(100%-64px)] mx-auto">
        {/* Left Sidebar - Services */}
        <Sheet>
          <SheetTrigger render={
            <Button variant="secondary" size="icon" className="rounded-full w-10 h-10 sm:w-12 sm:h-12 glass border-white/10 text-brand-gold shadow-lg hover:bg-white/10 transition-all" />
          }>
            <Menu className="w-5 h-5" />
          </SheetTrigger>
          <SheetContent side="left" className="bg-black border-r-brand-border w-[95vw] sm:w-[450px] p-0 flex flex-col overflow-y-auto">
            <ScrollArea className="flex-1">
              <div className="p-6 pt-12 sm:p-8 sm:pt-12">
                <div className="flex justify-center mb-10">
                  <img src={config.logoUrl || undefined} alt="ONOA Logo" className="w-32 object-contain" />
                </div>
                
                <div className="space-y-10">
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <Button 
                        variant="outline" 
                        onClick={() => setShowScheduleTabs(true)}
                        className="w-full h-14 bg-brand-gold/10 border-brand-gold/30 text-brand-gold hover:bg-brand-gold hover:text-black transition-all flex items-center justify-center gap-2 rounded-xl font-black uppercase tracking-[0.2em] text-[10px]"
                      >
                        <PlayCircle className="w-4 h-4" />
                        Voir Programme
                      </Button>
                    </div>
                    
                    <ScrollArea className="h-[350px] rounded-[16px] border border-brand-border bg-brand-dark-gray/30 w-full">
                      <div className="p-3 sm:p-4 space-y-3">
                        {(config.schedule || []).map((session, idx) => (
                          <div key={idx} className="flex flex-col gap-0 p-3 bg-black/40 border border-brand-border/30 rounded-[12px] hover:border-brand-gold/40 transition-all shadow-lg group">
                            <div className="flex justify-between items-center pb-2">
                              <span className="text-[10px] font-black uppercase text-brand-gold tracking-[0.1em] shrink-0">{session.day}</span>
                              <span className="text-[10px] font-mono font-black text-brand-gold px-2 py-0.5 rounded shrink-0">{session.time}</span>
                            </div>
                            <div className="flex justify-between items-center border-t border-white/5 pt-2">
                              <span className="text-[11px] sm:text-[13px] font-black text-white uppercase tracking-tight truncate mr-2">{session.class}</span>
                              <span className="text-[8px] sm:text-[9px] font-black uppercase text-brand-cream/70 tracking-widest shrink-0 text-right">
                                {session.coach.toLowerCase().startsWith('coach') ? session.coach : `Coach ${session.coach}`}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold opacity-60">Nos Experts</h3>
                    <div className="space-y-3">
                      {(showAllCoaches ? COACHES : COACHES.slice(0, 3)).map(coach => (
                        <button 
                          key={coach.id} 
                          onClick={() => setSelectedCoachId(coach.id)}
                          className="w-full flex items-center gap-4 p-3 rounded-[16px] bg-brand-dark-gray border border-brand-border hover:border-brand-gold transition-colors text-left group"
                        >
                          <img src={coach.avatar} alt={coach.name} className="w-12 h-12 rounded-full border border-brand-gold/20 object-cover shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-white text-sm truncate group-hover:text-brand-gold transition-colors">
                              {coach.name.toLowerCase().startsWith('coach') ? coach.name : `Coach ${coach.name}`}
                            </p>
                            <p className="text-[9px] uppercase tracking-widest text-brand-gold mt-1 truncate">{coach.activities.join(', ')}</p>
                            <p className="text-[9px] uppercase tracking-widest opacity-50 truncate mt-0.5">{coach.schedules.map(s => s.day).join(', ')}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-brand-gold opacity-50 group-hover:opacity-100 transition-opacity shrink-0" />
                        </button>
                      ))}
                      {COACHES.length > 3 && (
                        <Button
                          variant="ghost"
                          onClick={() => setShowAllCoaches(!showAllCoaches)}
                          className="w-full text-brand-gold border border-brand-gold/20 hover:text-black hover:bg-brand-gold uppercase tracking-widest text-[10px] font-bold mt-2 rounded-xl transition-all h-12"
                        >
                          {showAllCoaches ? 'Voir moins' : 'Voir tout'}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4 pb-8">
                     <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold opacity-60">Visite & Médias</h3>
                     <div className="space-y-3">
                       <Button variant="outline" onClick={() => setShowTour(true)} className="w-full h-16 justify-between px-6 bg-brand-dark-gray border border-brand-border hover:border-brand-gold rounded-[8px] group">
                          <div className="flex items-center gap-4">
                            <Camera className="w-5 h-5 text-brand-gold" />
                            <span className="font-bold text-[10px] uppercase tracking-widest text-white">Visite 360°</span>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                        </Button>
                        <Button variant="outline" onClick={() => setShowMedia(true)} className="w-full h-16 justify-between px-6 bg-brand-dark-gray border border-brand-border hover:border-brand-gold rounded-[8px] group">
                          <div className="flex items-center gap-4">
                            <Video className="w-5 h-5 text-brand-gold" />
                            <span className="font-bold text-[10px] uppercase tracking-widest text-white">Vidéos et Médias</span>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                        </Button>
                     </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* Right Sidebar - Social & Contact */}
        <Sheet>
          <SheetTrigger render={
            <Button variant="secondary" size="icon" className="rounded-full w-10 h-10 sm:w-12 sm:h-12 glass border-white/10 text-brand-gold shadow-lg hover:bg-white/10 transition-all" />
          }>
            <Share2 className="w-5 h-5" />
          </SheetTrigger>
          <SheetContent side="right" className="bg-black border-l-brand-border w-[90vw] sm:w-[400px] p-0 flex flex-col overflow-y-auto">
            <ScrollArea className="flex-1">
              <div className="p-6 pt-12 sm:p-8 sm:pt-12 space-y-10">
                <SheetHeader>
                  <SheetTitle className="text-xl sm:text-2xl font-black tracking-tighter text-white whitespace-nowrap overflow-hidden text-clip mt-2">
                    CONTACT <span className="text-brand-gold">& ACCÈS</span>
                  </SheetTitle>
                </SheetHeader>

                {/* Connection Section */}
                {!user && (
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold opacity-60">Déjà membre ?</h3>
                    <Button 
                      onClick={() => setShowLoginSelection(true)}
                      className="w-full py-6 bg-brand-dark-gray/30 hover:bg-brand-gold hover:text-black border border-brand-gold/50 text-brand-gold uppercase tracking-[0.2em] font-black text-[10px] sm:text-xs rounded-xl shadow-lg transition-all duration-300 glass"
                    >
                      Se connecter
                    </Button>
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold opacity-60">Partager ONOA</h3>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-2 px-2">
                    <button onClick={handleInstallClick} className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-brand-gold/10 border border-brand-gold/30 flex flex-col justify-center items-center gap-1 hover:border-brand-gold hover:bg-brand-gold/20 transition-all hover:scale-105 active:scale-95">
                      <Download className="w-5 h-5 text-brand-gold" />
                      <span className="text-[8px] uppercase font-bold text-brand-gold">Installer</span>
                    </button>
                    <button onClick={handleNativeShare} className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-brand-dark-gray border border-brand-border flex flex-col justify-center items-center gap-1 hover:border-brand-gold transition-colors">
                      <Share2 className="w-5 h-5 text-white" />
                      <span className="text-[8px] uppercase font-bold text-white/50">Partage</span>
                    </button>
                    <button onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success("Lien copié !"); }} className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-brand-dark-gray border border-brand-border flex flex-col justify-center items-center gap-1 hover:border-brand-gold transition-colors">
                      <Link2 className="w-5 h-5 text-white" />
                      <span className="text-[8px] uppercase font-bold text-white/50">Copier</span>
                    </button>
                    <a href="https://wa.me/2250172501137" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#25D366]/10 border border-[#25D366]/20 flex flex-col justify-center items-center gap-1 hover:border-[#25D366] transition-colors">
                      <MessageCircle className="w-5 h-5 text-[#25D366]" />
                      <span className="text-[8px] uppercase font-bold text-[#25D366]/80">WhatsApp</span>
                    </a>
                    <a href="https://instagram.com/onoa_fitness" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#E1306C]/10 border border-[#E1306C]/20 flex flex-col justify-center items-center gap-1 hover:border-[#E1306C] transition-colors">
                      <Instagram className="w-5 h-5 text-[#E1306C]" />
                      <span className="text-[8px] uppercase font-bold text-[#E1306C]/80">Instagram</span>
                    </a>
                    <a href="#" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#00f2fe]/10 border border-[#00f2fe]/20 flex flex-col justify-center items-center gap-1 hover:border-[#00f2fe] transition-colors">
                      <Video className="w-5 h-5 text-[#00f2fe]" />
                      <span className="text-[8px] uppercase font-bold text-[#00f2fe]/80">TikTok</span>
                    </a>
                    <a href="#" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#FFFC00]/10 border border-[#FFFC00]/20 flex flex-col justify-center items-center gap-1 hover:border-[#FFFC00] transition-colors">
                      <Camera className="w-5 h-5 text-[#FFFC00]" />
                      <span className="text-[8px] uppercase font-bold text-[#FFFC00]/80">Snapchat</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold opacity-60">Réseaux Sociaux</h3>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-2 px-2">
                    <a href="https://www.facebook.com/onoafitness" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#1877F2]/10 border border-[#1877F2]/20 flex flex-col justify-center items-center gap-1 hover:border-[#1877F2] transition-colors">
                      <Facebook className="w-5 h-5 text-[#1877F2]" />
                      <span className="text-[8px] uppercase font-bold text-[#1877F2]/80">Facebook</span>
                    </a>
                    <a href="https://www.instagram.com/onoa_fitness/" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-[#E1306C]/10 border border-[#E1306C]/20 flex flex-col justify-center items-center gap-1 hover:border-[#E1306C] transition-colors">
                      <Instagram className="w-5 h-5 text-[#E1306C]" />
                      <span className="text-[8px] uppercase font-bold text-[#E1306C]/80">Instagram</span>
                    </a>
                    <a href="https://www.tiktok.com/@onoa_fitness" target="_blank" rel="noreferrer" className="flex-shrink-0 w-16 h-16 rounded-[8px] bg-white/5 border border-white/10 flex flex-col justify-center items-center gap-1 hover:border-white/50 transition-colors">
                      <Video className="w-5 h-5 text-white" />
                      <span className="text-[8px] uppercase font-bold text-white/80">TikTok</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-brand-gold mb-2">
                    <MapPin className="w-4 h-4" />
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">Localisation</span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground opacity-60 leading-relaxed font-bold whitespace-pre-line max-w-[250px]">
                    Abidjan, Côte d'Ivoire Djibi, Angr<br />
                    8ème Tranche, carrefour EL Béthel
                  </p>
                </div>
              </div>
              
              {/* Edge-to-edge layout for the Map */}
              <div 
                className="w-full h-[280px] sm:h-[350px] border-t border-brand-border mt-4 bg-brand-dark-gray relative overflow-hidden group/map"
              >
                <iframe 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3972.404420969358!2d-3.9609456999999995!3d5.355094900000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xfc1934453ed848f%3A0x155537510bf7a818!2sOnoa%20Spa%20et%20Fitness!5e0!3m2!1sfr!2sci!4v1779222950339!5m2!1sfr!2sci" 
                  width="100%" 
                  height="100%" 
                  style={{ border: 0 }} 
                  allowFullScreen 
                  loading="eager"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="filter grayscale contrast-125 opacity-80 absolute inset-0 z-10"
                />
                
                {/* Absolute Golden Notch glued to center-left of the map */}
                <button 
                  onClick={() => setShowFullMap(true)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-30 bg-brand-gold text-black py-4 px-2.5 rounded-r-[12px] shadow-2xl flex flex-col items-center gap-1.5 cursor-pointer hover:bg-white hover:pl-4 transition-all group/notch border-y border-r border-black/10 active:scale-95"
                >
                  <Map className="w-4 h-4 text-black font-black" />
                  <span className="text-[8px] font-black tracking-widest uppercase [writing-mode:vertical-lr] text-black">Agrandir</span>
                </button>

                <div className="absolute inset-0 z-20 bg-black/10 pointer-events-none" />
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>

      {/* Map Pre-loader (Hidden) */}
      <div className="fixed inset-0 w-1 h-1 opacity-0 pointer-events-none -z-50 overflow-hidden">
        <iframe 
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3972.404420969358!2d-3.9609456999999995!3d5.355094900000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xfc1934453ed848f%3A0x155537510bf7a818!2sOnoa%20Spa%20et%20Fitness!5e0!3m2!1sfr!2sci!4v1779222950339!5m2!1sfr!2sci" 
          width="100%" 
          height="100%" 
          style={{ border: 0 }} 
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <div className="z-10 w-full flex flex-col items-center mt-20 sm:mt-24 landscape:mt-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={`flex ${logoAlignmentClass} w-full mb-6 sm:mb-10 px-4 shrink-0 landscape:mb-4`}
        >
          <a href="https://ihzvgrjqyyufrjtsiprb.supabase.co/storage/v1/object/public/Medias/images/" target="_blank" rel="noopener noreferrer">
            <img 
              src={config.logoUrl || undefined} 
              alt="ONOA Logo" 
              style={{ 
                width: Math.max(140, config.logoSize),
                mixBlendMode: 'screen' 
              }}
              className="object-contain max-h-[120px] sm:max-h-none hover:scale-105 transition-transform"
            />
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-center space-y-6 sm:space-y-8 w-full max-w-full px-4"
        >
          <h1 className="text-[clamp(1.8rem,9vw,5rem)] font-extrabold text-white leading-tight tracking-[0.2em] uppercase">
            <span className="whitespace-nowrap">VOTRE ÉLITE</span> <br />
            <span className="text-brand-gold italic whitespace-nowrap">FITNESS</span>
          </h1>
          <div className="h-1.5 w-16 bg-brand-gold mx-auto rounded-full" />
          <p className="text-brand-cream/80 text-[clamp(0.5rem,2.5vw,1rem)] sm:whitespace-nowrap sm:mx-auto max-w-2xl mx-auto uppercase tracking-[0.2em] sm:tracking-[0.3em] font-bold">
            Rejoignez notre club et obtenez des séances offertes
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="z-10 w-full max-w-[280px] sm:max-w-md mt-10 sm:mt-16 landscape:mt-6"
        >
          <Button 
            onClick={onStart}
            className="w-full h-14 sm:h-18 lg:h-20 text-xs sm:text-base font-black rounded-[12px] sm:rounded-3xl glass text-brand-gold border border-brand-gold/30 shadow-[0_0_60px_rgba(199,162,124,0.25)] hover:bg-white/10 hover:border-brand-gold/50 transition-all active:scale-[0.98] uppercase tracking-[0.4em]"
          >
            {user ? "Tableau de Bord" : "Accès Membre"}
            <ChevronRight className="ml-2 sm:ml-4 w-5 h-5 sm:w-6 sm:h-6 text-brand-gold" />
          </Button>

          <p className="text-[0.55rem] sm:text-[0.7rem] text-center text-muted-foreground mt-4 sm:mt-6 uppercase tracking-[0.4em] opacity-40 font-black landscape:mt-3">
            {user ? "Votre espace personnel à un clic" : "Moins de 20 secondes pour commencer"}
          </p>
        </motion.div>
      </div>

      {/* Background Decor */}
      <div className="absolute top-[10%] left-[-15%] w-[400px] h-[400px] bg-brand-gold/10 blur-[150px] rounded-full -z-0 pointer-events-none" />
      <div className="absolute bottom-[10%] right-[-15%] w-[500px] h-[500px] bg-brand-gold/10 blur-[180px] rounded-full -z-0 pointer-events-none" />

      {/* 360 Tour Modal */}
      <Dialog open={showTour} onOpenChange={setShowTour}>
        <DialogContent showCloseButton={false} className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[1200px] md:max-h-[800px] xl:max-w-[1400px] xl:max-h-[850px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black/95 backdrop-blur-xl rounded-none sm:rounded-[32px] overflow-hidden z-[100] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
          <DialogTitle className="sr-only">Visite 360°</DialogTitle>
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[110]">
            <Button variant="secondary" size="icon" onClick={() => setShowTour(false)} className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-12 sm:h-12 shadow-2xl hover:scale-110 active:scale-90 transition-all">
              <X className="w-5 h-5 sm:w-6 sm:h-6"/>
            </Button>
          </div>
          <div className="w-full h-full relative">
            <div className="absolute bottom-6 sm:bottom-auto sm:top-6 left-1/2 -translate-x-1/2 z-[110] bg-black/50 backdrop-blur-md p-1.5 rounded-full flex gap-2 border border-white/10 shadow-2xl">
              <button 
                onClick={() => setTourType('fitness')} 
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all ${tourType === 'fitness' ? 'bg-brand-gold text-black shadow-lg scale-105' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
              >
                Fitness
              </button>
              <button 
                onClick={() => setTourType('spa')} 
                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all ${tourType === 'spa' ? 'bg-brand-gold text-black shadow-lg scale-105' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
              >
                Spa
              </button>
            </div>
            <iframe 
              src={tourType === 'fitness' ? config.virtualTourUrl : config.virtualTourUrlSpa} 
              className="w-full h-full border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Media Modal */}
      <Dialog open={showMedia} onOpenChange={setShowMedia}>
        <DialogContent showCloseButton={false} className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[1250px] md:max-h-[820px] xl:max-w-[1450px] xl:max-h-[880px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black/95 backdrop-blur-xl rounded-none sm:rounded-[32px] overflow-hidden z-[100] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
          <DialogTitle className="sr-only">Vidéos & Médias</DialogTitle>
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[110]">
            <Button variant="secondary" size="icon" onClick={() => setShowMedia(false)} className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-12 sm:h-12 shadow-2xl hover:scale-110 active:scale-90 transition-all">
              <X className="w-5 h-5 sm:w-6 sm:h-6"/>
            </Button>
          </div>
          
          <div className="w-full h-full flex flex-col p-6 sm:p-12 pt-16 sm:pt-20">
            {/* Toggle Photos/Videos */}
            <div className="flex justify-center mb-6 sm:mb-8 shrink-0">
              <div className="flex bg-brand-dark-gray/50 border border-white/5 rounded-full p-1">
                <button 
                  onClick={() => setMediaType('photos')}
                  className={`px-4 sm:px-6 py-2 rounded-full text-[10px] uppercase font-bold tracking-widest transition-all ${mediaType === 'photos' ? 'bg-brand-gold text-black' : 'text-white/60 hover:text-white'}`}
                >
                  Photos
                </button>
                <button 
                  onClick={() => setMediaType('videos')}
                  className={`px-4 sm:px-6 py-2 rounded-full text-[10px] uppercase font-bold tracking-widest transition-all ${mediaType === 'videos' ? 'bg-brand-gold text-black' : 'text-white/60 hover:text-white'}`}
                >
                  Vidéos
                </button>
              </div>
            </div>

            <Tabs defaultValue="16:9" className="flex-1 flex flex-col min-h-0">
              <TabsList className="flex justify-center bg-transparent border-none p-0 rounded-none mb-6 gap-2 sm:gap-4 shrink-0">
                <TabsTrigger value="16:9" className="rounded-[12px] text-[9px] sm:text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-white/10 data-[state=active]:text-brand-gold text-white/50 py-2 sm:py-2.5 px-3 sm:px-4 transition-all">
                  Format 16:9
                </TabsTrigger>
                <TabsTrigger value="1:1" className="rounded-[12px] text-[9px] sm:text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-white/10 data-[state=active]:text-brand-gold text-white/50 py-2 sm:py-2.5 px-3 sm:px-4 transition-all">
                  Format 1:1
                </TabsTrigger>
                <TabsTrigger value="9:16" className="rounded-[12px] text-[9px] sm:text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-white/10 data-[state=active]:text-brand-gold text-white/50 py-2 sm:py-2.5 px-3 sm:px-4 transition-all">
                  Format 9:16
                </TabsTrigger>
              </TabsList>

              {[
                { value: "16:9", aspect: "aspect-video", maxCols: "lg:grid-cols-3" },
                { value: "1:1", aspect: "aspect-square", maxCols: "md:grid-cols-3 lg:grid-cols-4" },
                { value: "9:16", aspect: "aspect-[9/16]", maxCols: "md:grid-cols-3 lg:grid-cols-4 lg:gap-8" }
              ].map((layout) => (
                <TabsContent key={layout.value} value={layout.value} className="flex-1 m-0 mt-0 outline-none min-h-0 flex flex-col">
                  <div className="w-full flex-1 overflow-y-auto pr-1 pb-16 select-none scrollbar-thin scrollbar-thumb-brand-gold/10 overscroll-contain">
                    <div className={`grid grid-cols-2 ${layout.maxCols} gap-4 sm:gap-6 pb-10`}>
                      {(config.mediaItems || DEFAULT_CONFIG.mediaItems || [])
                      .filter(item => item.format === layout.value && (mediaType === 'photos' ? item.type === 'photo' : item.type === 'video'))
                      .map((item, idx, arr) => (
                        <motion.div 
                          key={idx}
                          whileHover={{ y: -5 }}
                          onClick={() => openLightbox(item, arr)}
                          className={`group relative ${layout.aspect} overflow-hidden border border-white/10 bg-brand-dark-gray cursor-pointer`}
                          style={{ borderRadius: '16%' }}
                        >
                          {item.type === 'video' ? (
                            item.url.includes('facebook.com') ? (
                              <div className="w-full h-full bg-brand-dark-gray flex flex-col items-center justify-center gap-3 opacity-80 group-hover:opacity-100 transition-opacity">
                                <Facebook className="w-10 h-10 text-brand-gold" />
                                <div className="px-3 py-1 bg-brand-gold/10 border border-brand-gold/20 rounded-full">
                                  <span className="text-[10px] font-black text-brand-gold uppercase tracking-widest">Regarder</span>
                                </div>
                              </div>
                            ) : (
                              <video 
                                src={item.url} 
                                muted 
                                loop 
                                playsInline 
                                autoPlay
                                className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" 
                                style={{ borderRadius: '16%' }}
                              />
                            )
                          ) : (
                            <img 
                              src={item.url} 
                              alt={item.title} 
                              className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" 
                              style={{ borderRadius: '16%' }}
                            />
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" style={{ borderBottomLeftRadius: '16%', borderBottomRightRadius: '16%' }} />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-brand-gold flex items-center justify-center shadow-2xl scale-75 group-hover:scale-100 transition-transform">
                              {item.type === 'video' ? (
                                <PlayCircle className="w-6 h-6 sm:w-8 sm:h-8 text-black fill-black/20" />
                              ) : (
                                <Camera className="w-6 h-6 sm:w-8 sm:h-8 text-black" />
                              )}
                            </div>
                          </div>
                          <div className="absolute bottom-3 left-4 right-4 pointer-events-none z-10 flex flex-col justify-end">
                            <p className="text-[8px] sm:text-[10px] text-brand-gold font-black uppercase tracking-widest mb-0.5 line-clamp-1">{item.category} • {item.duration}</p>
                            <p className="text-white font-bold text-[10px] sm:text-sm uppercase tracking-tight line-clamp-2 leading-tight">{item.title}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Code Fullscreen Modal */}
      <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
        <DialogContent 
          showCloseButton={false} 
          className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[700px] md:max-h-[700px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black/95 backdrop-blur-2xl rounded-none sm:rounded-[32px] flex flex-col items-center justify-center z-[200] cursor-pointer sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 shadow-2xl"
          onClick={() => setShowQRCode(false)}
        >
           <DialogTitle className="sr-only">QR Code ONOA</DialogTitle>
           <DialogDescription className="sr-only">Scannez ce code pour partager l'application</DialogDescription>
           
           <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[210]" onClick={(e) => e.stopPropagation()}>
            <Button variant="secondary" size="icon" onClick={() => setShowQRCode(false)} className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-12 sm:h-12 shadow-2xl transition-all active:scale-90 flex items-center justify-center">
              <X className="w-5 h-5 sm:w-6 sm:h-6"/>
            </Button>
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="flex flex-col items-center gap-12 p-8 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white p-8 rounded-[32px] shadow-[0_0_80px_rgba(255,255,255,0.1)]">
              <QRCodeCanvas 
                value={window.location.href}
                size={Math.min(window.innerWidth - 100, 300)}
                level="H"
                includeMargin={false}
                imageSettings={{
                  src: config.logoUrl,
                  x: undefined,
                  y: undefined,
                  height: 48,
                  width: 48,
                  excavate: true,
                }}
              />
            </div>
            
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-black text-white italic tracking-widest uppercase">SCANNEZ LE CLUB</h2>
              <p className="text-white/40 text-xs sm:text-sm uppercase tracking-[0.3em] font-bold">Partagez l'élite du fitness à Abidjan</p>
            </div>

            <Button onClick={handleNativeShare} className="h-16 px-10 bg-brand-gold text-black font-black rounded-full uppercase tracking-widest flex items-center gap-3">
              <Share2 className="w-5 h-5"/>
              Partage Externe
            </Button>
          </motion.div>
        </DialogContent>
      </Dialog>

      {/* Schedule Tabs Modal */}
      <Dialog open={showScheduleTabs} onOpenChange={setShowScheduleTabs}>
        <DialogContent showCloseButton={false} className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[1200px] md:max-h-[800px] xl:max-w-[1400px] xl:max-h-[850px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black/95 backdrop-blur-xl rounded-none sm:rounded-[32px] flex flex-col overflow-hidden z-[100] shadow-[0_0_100px_rgba(0,0,0,0.8)] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
           <DialogTitle className="sr-only">Planning Hebdomadaire</DialogTitle>
           <DialogDescription className="sr-only">Programme et Horaires</DialogDescription>
           
           <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[110]">
              <Button variant="secondary" size="icon" onClick={() => setShowScheduleTabs(false)} className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-12 sm:h-12 shadow-2xl hover:scale-110 active:scale-90 transition-all flex items-center justify-center">
                 <X className="w-5 h-5 sm:w-6 sm:h-6"/>
              </Button>
           </div>
           
           <div className="flex-1 flex flex-col p-4 sm:p-6 pt-12 sm:pt-16 overflow-hidden">
             <Tabs defaultValue="programme" className="flex-1 flex flex-col h-full overflow-hidden">
                <TabsList className="grid grid-cols-2 bg-transparent border-none p-0 rounded-[16px] mb-3 sm:mb-4 w-full max-w-sm mx-auto gap-3 shrink-0">
                  <TabsTrigger 
                    value="programme" 
                    className="rounded-[12px] h-10 sm:h-12 text-[10px] sm:text-xs font-black uppercase tracking-widest bg-brand-dark-gray/30 border border-brand-border text-white/50 data-[state=active]:bg-brand-gold data-[state=active]:text-black data-[state=active]:border-transparent transition-all hover:text-white"
                  >
                    {config.programTabTitle || "Programme"}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="horaires" 
                    className="rounded-[12px] h-10 sm:h-12 text-[10px] sm:text-xs font-black uppercase tracking-widest bg-brand-dark-gray/30 border border-brand-border text-white/50 data-[state=active]:bg-brand-gold data-[state=active]:text-black data-[state=active]:border-transparent transition-all hover:text-white"
                  >
                    {config.scheduleTabTitle || "Horaires"}
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="programme" className="flex-1 mt-0 outline-none min-h-0 relative flex flex-col items-center justify-center bg-transparent border-none w-full gap-0 pb-2 sm:pb-4">
                   <div className="flex-1 min-h-0 w-full flex items-center justify-center relative group">
                     <img 
                       src={getProgramUrl()} 
                       alt="Programme visuel" 
                       onClick={() => openLightbox({ type: 'photo', url: getProgramUrl(), title: "Programme", format: '16:9' })}
                       className="w-full h-full max-w-full object-contain cursor-pointer transition-transform duration-300 opacity-95 rounded-[12px] sm:rounded-[16px] md:rounded-[24px]" 
                     />
                     <Button
                       onClick={(e) => {
                         e.stopPropagation();
                         handleDownload(getProgramUrl(), 'ONOA_Fitness_Programme.png');
                       }}
                       className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 bg-black/60 backdrop-blur-md border border-brand-gold/40 text-brand-gold hover:bg-brand-gold hover:text-black uppercase tracking-[0.2em] font-black text-[9px] sm:text-[10px] rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2 shadow-xl transition-all opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 z-20"
                     >
                       <Download className="w-3.5 h-3.5" />
                       Télécharger
                     </Button>
                   </div>
                </TabsContent>
                
                <TabsContent value="horaires" className="flex-1 mt-0 outline-none min-h-0 relative flex flex-col items-center justify-center bg-transparent border-none w-full gap-0 pb-2 sm:pb-4">
                   <div className="flex-1 min-h-0 w-full flex items-center justify-center relative group">
                     <img 
                       src={getScheduleUrl()} 
                       alt="Horaires visuels" 
                       onClick={() => openLightbox({ type: 'photo', url: getScheduleUrl(), title: "Horaires", format: '16:9' })}
                       className="w-full h-full max-w-full object-contain cursor-pointer transition-transform duration-300 opacity-95 rounded-[12px] sm:rounded-[16px] md:rounded-[24px]" 
                     />
                     <Button
                       onClick={(e) => {
                         e.stopPropagation();
                         handleDownload(getScheduleUrl(), 'ONOA_Fitness_Horaires.png');
                       }}
                       className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 bg-black/60 backdrop-blur-md border border-brand-gold/40 text-brand-gold hover:bg-brand-gold hover:text-black uppercase tracking-[0.2em] font-black text-[9px] sm:text-[10px] rounded-full px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2 shadow-xl transition-all opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 z-20"
                     >
                       <Download className="w-3.5 h-3.5" />
                       Télécharger
                     </Button>
                   </div>
                </TabsContent>
             </Tabs>
           </div>
        </DialogContent>
      </Dialog>

      {/* Map Enlargement Modal */}
      <Dialog open={showFullMap} onOpenChange={setShowFullMap}>
        <DialogContent showCloseButton={false} className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[1200px] md:max-h-[800px] xl:max-w-[1400px] xl:max-h-[850px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black rounded-none sm:rounded-[32px] overflow-hidden z-[400] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
           <DialogTitle className="sr-only">Localisation ONOA</DialogTitle>
           <DialogDescription className="sr-only">Carte plein écran</DialogDescription>
           
           <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[410]">
              <Button 
                variant="secondary" 
                size="icon" 
                onClick={() => setShowFullMap(false)} 
                className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-14 sm:h-14 shadow-2xl hover:scale-110 active:scale-95 transition-all flex items-center justify-center animate-pulse"
              >
                 <X className="w-5 h-5 sm:w-7 sm:h-7"/>
              </Button>
           </div>
           
           <div className="relative w-full h-full flex flex-col sm:flex-row overflow-hidden">
              {/* Fullscreen Map background */}
              <div className="absolute inset-0 z-0 w-full h-full">
                 <iframe 
                   src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3972.404420969358!2d-3.9609456999999995!3d5.355094900000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xfc1934453ed848f%3A0x155537510bf7a818!2sOnoa%20Spa%20et%20Fitness!5e0!3m2!1sfr!2sci!4v1779222950339!5m2!1sfr!2sci" 
                   width="100%" 
                   height="100%" 
                   style={{ border: 0 }} 
                   allowFullScreen 
                   referrerPolicy="no-referrer-when-downgrade"
                   className="w-full h-full grayscale-[0.3] contrast-125"
                 />
              </div>

              {/* Dynamic panel drawer */}
              {showMapOverlay ? (
                 <div className="absolute bottom-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:left-8 z-10 w-full sm:w-[350px] max-h-[48vh] sm:max-h-[80vh] flex flex-col bg-black/85 backdrop-blur-2xl border-t sm:border border-white/10 p-5 sm:p-8 rounded-t-[28px] sm:rounded-[28px] shadow-[0_-8px_30px_rgba(0,0,0,0.6)] sm:shadow-[0_20px_50px_rgba(0,0,0,0.8)] shrink-0 overflow-y-auto no-scrollbar transition-all duration-500 font-sans">
                    <div className="absolute top-4 right-4 z-20">
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         onClick={() => setShowMapOverlay(false)} 
                         className="rounded-full w-8 h-8 text-white/40 hover:text-white hover:bg-white/10 flex items-center justify-center border-none"
                       >
                          <X className="w-4 h-4" />
                       </Button>
                    </div>

                    <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 block sm:hidden shrink-0" />

                    <div className="space-y-4 sm:space-y-5">
                       <div>
                          <h2 className="text-lg sm:text-2xl font-black text-brand-gold uppercase tracking-widest mb-1 italic">ONOA <span className="text-white">FITNESS</span></h2>
                          <p className="text-[8px] sm:text-[10px] text-white/50 uppercase tracking-[0.3em] font-black">Abidjan, Côte d'Ivoire</p>
                       </div>
                       
                       <div className="space-y-3 sm:space-y-4 border-t border-white/5 pt-3 sm:pt-4">
                          <div className="flex items-start gap-3 sm:gap-4">
                             <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-brand-gold shrink-0 mt-0.5" />
                             <p className="text-[9px] sm:text-xs text-white/80 leading-relaxed font-bold uppercase tracking-wider">
                                Djibi, Angré 8ème Tranche,<br />Carrefour EL Béthel
                             </p>
                          </div>
                          <div className="flex items-center gap-3 sm:gap-4">
                             <Instagram className="w-4 h-4 sm:w-5 sm:h-5 text-brand-gold shrink-0" />
                             <p className="text-[9px] sm:text-xs text-white/60 font-bold uppercase tracking-widest">@onoa_fitness</p>
                          </div>
                       </div>

                       <Button 
                          onClick={() => window.open('https://maps.app.goo.gl/Yy9P4XvG6XN9U7xT7', '_blank')}
                          className="w-full h-11 sm:h-13 bg-brand-gold text-black font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs rounded-xl hover:scale-102 active:scale-98 transition-all shadow-lg"
                       >
                          Itinéraire GPS
                       </Button>
                    </div>
                 </div>
              ) : (
                 <Button
                   onClick={() => setShowMapOverlay(true)}
                   className="absolute bottom-6 left-6 z-[410] h-11 bg-black/95 backdrop-blur-md border border-brand-gold/30 text-brand-gold font-bold uppercase tracking-widest text-[9px] sm:text-[10px] rounded-full px-5 flex items-center gap-2 hover:bg-brand-gold hover:text-black transition-all shadow-2xl hover:scale-105 active:scale-95 duration-200 font-sans"
                 >
                    <MapPin className="w-3.5 h-3.5 animate-bounce" />
                    Coordonnées ONOA
                 </Button>
              )}
           </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox Modal with Zoom & Navigation & Gestures */}
      <Dialog open={!!lightboxItem} onOpenChange={(open) => !open && setLightboxItem(null)}>
        <DialogContent 
          showCloseButton={false} 
          className={`w-full h-full p-0 m-0 border-none md:border md:border-white/10 bg-black/95 md:bg-black/90 backdrop-blur-3xl rounded-none md:rounded-[48px] flex flex-col z-[500] md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 select-none overflow-hidden transition-all duration-300 ${
            lightboxItem?.format === '1:1' 
              ? 'md:w-[85vh] md:h-[85vh] md:max-w-[1000px] md:max-h-[1000px]' 
              : lightboxItem?.format === '9:16'
              ? 'md:h-[94vh] md:w-[calc(94vh*9/16)] md:max-w-[600px]'
              : 'md:w-[94vw] md:h-[94vh] md:max-w-[1450px] md:max-h-[920px]'
          }`}
        >
           <DialogTitle className="sr-only">Aperçu Complet</DialogTitle>
           
           {/* Top UI Bar */}
           <div className="shrink-0 w-full h-20 flex items-center justify-between px-6 sm:px-8 pt-4 pb-2 z-50 bg-gradient-to-b from-black/85 to-transparent" onClick={(e) => e.stopPropagation()}>
             {/* Title Metadatas */}
             <div className="text-white/80 font-black uppercase tracking-widest text-[9px] sm:text-xs bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/5 font-sans">
               {lightboxItem?.title || "Aperçu"} 
               {lightboxArray.length > 1 && (
                 <span className="text-brand-gold ml-2 font-mono">({lightboxIndex + 1} / {lightboxArray.length})</span>
               )}
             </div>

             {/* Close button */}
             <Button 
               variant="secondary" 
               size="icon" 
               onClick={() => setLightboxItem(null)} 
               className="rounded-full border border-brand-gold/30 hover:border-brand-gold bg-black/40 text-brand-gold hover:text-black hover:bg-brand-gold w-10 h-10 sm:w-11 sm:h-11 shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center shrink-0"
             >
               <X className="w-5 h-5 sm:w-6 sm:h-6"/>
             </Button>
           </div>

           {/* Floating zoom controls */}
           {lightboxItem?.type !== 'video' && (
             <div 
               className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[520] flex items-center gap-2 bg-black/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-full shadow-2xl scale-90 sm:scale-100 font-sans"
               onClick={(e) => e.stopPropagation()}
             >
               <Button 
                 variant="ghost" 
                 size="icon" 
                 onClick={() => {
                   const prevStep = [...ZOOM_STEPS].reverse().find(s => s < lightboxZoom) ?? 1;
                   setLightboxZoom(prevStep);
                 }}
                 disabled={lightboxZoom <= 1}
                 className="w-8 h-8 rounded-full text-white hover:text-black hover:bg-brand-gold disabled:opacity-30"
               >
                 <ZoomOut className="w-4 h-4" />
               </Button>
               {isEditingZoom ? (
                 <input
                   autoFocus
                   type="text"
                   value={zoomInputValue}
                   onChange={(e) => setZoomInputValue(e.target.value.replace(/[^0-9]/g, ''))}
                   onBlur={() => {
                     const val = parseFloat(zoomInputValue);
                     if (!isNaN(val)) {
                       setLightboxZoom(Math.min(2, Math.max(1, val / 100)));
                     }
                     setIsEditingZoom(false);
                   }}
                   onKeyDown={(e) => {
                     if (e.key === 'Enter') {
                       const val = parseFloat(zoomInputValue);
                       if (!isNaN(val)) {
                         setLightboxZoom(Math.min(2, Math.max(1, val / 100)));
                       }
                       setIsEditingZoom(false);
                     }
                   }}
                   className="w-12 bg-transparent border-b border-brand-gold text-brand-gold text-xs font-black text-center focus:outline-none font-mono"
                 />
               ) : (
                 <span 
                   className="text-xs font-black min-w-[50px] text-center text-brand-gold font-mono uppercase cursor-pointer hover:text-white transition-colors"
                   onClick={() => {
                     setZoomInputValue(Math.round(lightboxZoom * 100).toString());
                     setIsEditingZoom(true);
                   }}
                 >
                   {Math.round(lightboxZoom * 100)}%
                 </span>
               )}
               <Button 
                 variant="ghost" 
                 size="icon" 
                 onClick={() => {
                   const nextStep = ZOOM_STEPS.find(s => s > lightboxZoom) ?? 2;
                   setLightboxZoom(nextStep);
                 }}
                 disabled={lightboxZoom >= 2}
                 className="w-8 h-8 rounded-full text-white hover:text-black hover:bg-brand-gold disabled:opacity-30"
               >
                 <ZoomIn className="w-4 h-4" />
               </Button>
               {lightboxZoom > 1 && (
                 <Button 
                   variant="ghost" 
                   size="icon" 
                   onClick={() => setLightboxZoom(1)}
                   className="w-8 h-8 rounded-full text-white hover:text-black hover:bg-brand-gold"
                 >
                   <RotateCcw className="w-3.5 h-3.5" />
                 </Button>
               )}
             </div>
           )}

           {/* Content Swiping Wrapper */}
           <div 
             className="w-full h-full flex items-center justify-center p-4 sm:p-20 relative overflow-hidden"
             onTouchStart={handleTouchStart}
             onTouchEnd={handleTouchEnd}
           >
             {/* Left Arrow */}
             {lightboxArray.length > 1 && (
               <Button 
                 variant="ghost" 
                 size="icon" 
                 className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-brand-gold hover:text-black border border-white/5 text-white shadow-2xl transition-all hidden md:flex items-center justify-center z-[510]"
                 onClick={(e) => {
                   e.stopPropagation();
                   handlePrevMedia();
                 }}
               >
                 <ChevronRight className="w-6 h-6 rotate-180" />
               </Button>
             )}

             {/* Right Arrow */}
             {lightboxArray.length > 1 && (
               <Button 
                 variant="ghost" 
                 size="icon" 
                 className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-brand-gold hover:text-black border border-white/5 text-white shadow-2xl transition-all hidden md:flex items-center justify-center z-[510]"
                 onClick={(e) => {
                   e.stopPropagation();
                   handleNextMedia();
                 }}
               >
                 <ChevronRight className="w-6 h-6" />
               </Button>
             )}

             {/* Center display element (Zoomable / Scrollable Container) */}
             <div 
               className="w-full h-full overflow-auto no-scrollbar cursor-grab active:cursor-grabbing relative"
               onClick={() => setLightboxItem(null)}
             >
               <div className="min-w-full min-h-full flex items-center justify-center p-2 sm:p-4">
                 {lightboxItem?.type === 'video' ? (
                   lightboxItem.url.includes('facebook.com') ? (
                     <div className={`relative bg-black rounded-2xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.85)] border border-white/10 flex items-center justify-center ${lightboxItem.format === '9:16' ? 'h-full aspect-[9/16] max-h-full max-w-full' : lightboxItem.format === '1:1' ? 'h-full aspect-square max-h-full max-w-full' : 'w-full max-w-[900px] aspect-video'}`} onClick={(e) => e.stopPropagation()}>
                       <iframe 
                         src={getFacebookEmbedUrl(lightboxItem.url)}
                         width="100%"
                         height="100%"
                         style={{ border: 'none', overflow: 'hidden' }}
                         allowFullScreen={true}
                         allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                         onClick={(e) => e.stopPropagation()}
                         className="w-full h-full"
                       />
                     </div>
                   ) : (
                     <video 
                       src={lightboxItem.url} 
                       controls 
                       autoPlay 
                       playsInline 
                       loop 
                       className={`max-h-full max-w-full object-contain shadow-[0_25px_60px_rgba(0,0,0,0.85)] border border-white/10 bg-black rounded-2xl select-none ${lightboxItem.format === '9:16' ? 'aspect-[9/16]' : lightboxItem.format === '1:1' ? 'aspect-square' : 'aspect-video'}`}
                       onClick={(e) => e.stopPropagation()}
                     />
                   )
                 ) : (
                   <motion.img
                     key={lightboxItem?.url}
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     transition={{ duration: 0.4, ease: 'easeOut' }}
                     src={lightboxItem?.url || undefined} 
                     alt={lightboxItem?.title || "Aperçu"} 
                     style={{
                       width: lightboxZoom > 1 ? `${lightboxZoom * 100}vw` : 'auto',
                       height: lightboxZoom > 1 ? 'auto' : '100%',
                       maxWidth: lightboxZoom > 1 ? 'none' : '100%',
                       maxHeight: lightboxZoom > 1 ? 'none' : '100%',
                       objectFit: 'contain'
                     }}
                     onClick={(e) => e.stopPropagation()}
                     className="shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-white/10 rounded-lg sm:rounded-2xl transition-all duration-200"
                   />
                 )}
               </div>
             </div>
           </div>
        </DialogContent>
      </Dialog>

      {/* Coach Fullscreen Modal */}
      <Dialog open={selectedCoachId !== null} onOpenChange={(open) => !open && setSelectedCoachId(null)}>
        <DialogContent showCloseButton={false} className="w-full h-full sm:w-[92vw] sm:h-[88vh] md:max-w-[1200px] md:md:max-h-[800px] xl:max-w-[1400px] xl:max-h-[850px] p-0 m-0 border-none sm:border sm:border-white/10 bg-black/90 backdrop-blur-xl rounded-none sm:rounded-[32px] flex flex-col overflow-hidden z-[100] shadow-[0_0_100px_rgba(0,0,0,0.8)] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2">
           <DialogTitle className="sr-only">Détails Coach</DialogTitle>
           <DialogDescription className="sr-only">Informations et planning du coach</DialogDescription>
          
           <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-[110]">
            <Button variant="secondary" size="icon" onClick={() => setSelectedCoachId(null)} className="rounded-full bg-brand-gold text-black border-none hover:bg-white hover:text-black w-10 h-10 sm:w-12 sm:h-12 shadow-2xl hover:scale-110 active:scale-90 transition-all">
              <X className="w-5 h-5 sm:w-6 sm:h-6"/>
            </Button>
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 w-full h-full overflow-hidden"
          >
            {COACHES.filter(c => c.id === selectedCoachId).map(coach => (
              <div key={coach.id} className="w-full h-full flex flex-col md:flex-row relative">
                {/* ONOA Watermark for Branding */}
                <div className="absolute top-8 left-8 z-20 opacity-20 pointer-events-none hidden sm:block">
                  <img src={config.logoUrl || undefined} alt="ONOA" className="w-24 object-contain brightness-0 invert" />
                </div>

                {/* Image Side */}
                <div className="relative w-full h-[35vh] md:w-5/12 md:h-full flex-shrink-0">
                  <img src={coach.avatar} alt={coach.name} className="w-full h-full object-cover filter grayscale contrast-110 opacity-80" />
                  <div className="absolute inset-x-0 bottom-0 h-24 md:h-full md:inset-y-0 md:right-0 md:w-32 bg-gradient-to-t md:bg-gradient-to-r from-black via-black/90 to-transparent" />
                </div>
                
                {/* Content Side */}
                <div className="flex-1 overflow-y-auto no-scrollbar relative w-full h-full z-10 md:w-7/12 bg-black md:bg-transparent">
                  <div className="p-6 pt-4 sm:p-10 md:p-16 lg:p-24 flex flex-col justify-end md:justify-center min-h-max md:min-h-full pb-24 sm:pb-10">
                    <div className="mt-4 md:mt-0 relative z-10 mb-8 md:mb-12">
                      <h2 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-white uppercase tracking-tighter leading-none mb-4 md:mb-6 drop-shadow-lg italic">{coach.name}</h2>
                      <p className="text-brand-gold uppercase tracking-[0.3em] font-black text-xs sm:text-sm lg:text-base border-l-2 border-brand-gold pl-4 ml-1">{coach.specialty}</p>
                    </div>
                    
                    {coach.description && (
                      <p className="text-white/60 text-sm md:text-base lg:text-lg leading-relaxed max-w-2xl font-medium mb-12">
                        {coach.description}
                      </p>
                    )}

                    <div className="space-y-12 max-w-2xl">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
                         {/* Required Activities */}
                         <div>
                           <h4 className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-white/50 mb-4 font-bold flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
                             Expertise
                           </h4>
                           <div className="flex flex-wrap gap-2">
                             {coach.activities.map(act => (
                               <Badge key={act} variant="outline" className="border-brand-gold/30 text-brand-gold bg-brand-gold/5 py-2 px-4 text-[10px] md:text-xs uppercase font-black tracking-widest rounded-xl">
                                 {act}
                               </Badge>
                             ))}
                           </div>
                         </div>

                         {/* Sessions */}
                         <div>
                           <h4 className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-white/50 mb-4 font-bold flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
                             Sessions
                           </h4>
                           <div className="space-y-3">
                             {coach.schedules.map((sch, i) => (
                               <div key={i} className="flex justify-between items-center text-[10px] sm:text-xs bg-white/5 border border-white/10 px-4 py-3 md:py-4 rounded-xl hover:border-brand-gold/30 transition-all">
                                  <div className="flex items-center gap-3 w-full">
                                    <span className="text-white font-black uppercase tracking-widest w-16 shrink-0">{sch.day}</span>
                                    <span className="text-white/20 shrink-0">•</span>
                                    <span className="text-white/80 font-bold uppercase tracking-tight truncate">{sch.class}</span>
                                  </div>
                               </div>
                             ))}
                           </div>
                         </div>
                      </div>

                       {/* Action Buttons - Fixed at bottom on mobile */}
                       <div className="fixed bottom-0 left-0 right-0 p-4 sm:p-0 sm:relative sm:flex sm:flex-row gap-4 pt-8 md:pt-12 border-t border-white/5 sm:mt-12 sm:pb-0 bg-black/80 backdrop-blur-lg sm:bg-transparent sm:backdrop-blur-none z-20">
                        <Button 
                          onClick={() => {
                            setSelectedCoachId(null);
                            onStart();
                          }}
                          className="w-full sm:flex-1 bg-[#F4E7D3] hover:bg-white text-black uppercase tracking-[0.2em] font-black rounded-2xl h-16 sm:h-20 text-xs sm:text-sm border border-transparent shadow-lg transition-all flex items-center justify-center gap-3 group active:scale-95 mb-3 sm:mb-0"
                        >
                           Réserver
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => window.open(`https://wa.me/2250172501137?text=${encodeURIComponent(`Bonjour, je souhaite réserver une séance avec le coach ${coach.name}`)}`, '_blank')}
                          className="w-full sm:flex-1 bg-transparent border border-brand-gold/50 text-brand-gold hover:bg-brand-gold hover:text-black uppercase tracking-[0.2em] font-black rounded-2xl h-16 sm:h-20 text-xs sm:text-sm transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95"
                        >
                           <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current drop-shadow-md">
                             <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                           </svg>
                           <span className="shrink-0">WhatsApp</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </DialogContent>
      </Dialog>

      {/* PWA Installation Instructions Modal */}
      <Dialog open={showInstallInstructions} onOpenChange={setShowInstallInstructions}>
        <DialogContent 
          showCloseButton={false} 
          className="w-full max-w-md p-6 sm:p-8 bg-black/95 backdrop-blur-2xl border border-white/10 rounded-[28px] text-white overflow-hidden z-[500] shadow-[0_0_80px_rgba(199,162,124,0.15)] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2"
          onClick={() => setShowInstallInstructions(false)}
        >
          <DialogTitle className="sr-only">Comment installer la PWA ONOA Fitness</DialogTitle>
          <div className="absolute top-4 right-4 z-[110]" onClick={(e) => e.stopPropagation()}>
            <Button variant="secondary" size="icon" onClick={() => setShowInstallInstructions(false)} className="rounded-full bg-white/10 text-brand-gold border border-white/10 hover:bg-white/20 w-8 h-8 active:scale-90 transition-all">
              <X className="w-4 h-4"/>
            </Button>
          </div>

          <div className="space-y-6 pt-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center">
                <Download className="w-6 h-6 text-brand-gold animate-bounce" />
              </div>
              <h2 className="text-xl font-extrabold uppercase tracking-widest text-white">INSTALLER LA PWA ONOA</h2>
              <p className="text-white/50 text-[10px] sm:text-xs uppercase tracking-[0.2em]">Accédez à l'élite du fitness en un clic</p>
            </div>

            <div className="space-y-4 border-t border-white/5 pt-4">
              {/* iOS Workflow */}
              <div className="space-y-3 bg-white/5 border border-white/5 p-4 rounded-2xl">
                <h3 className="text-xs sm:text-sm font-black text-brand-gold uppercase tracking-wider flex items-center gap-2">
                  <span>📱 Pour iPhone / iPad (Safari)</span>
                </h3>
                <ol className="list-decimal pl-4 space-y-2 text-xs text-white/70">
                  <li>Appuyez sur le bouton de partage <Share2 className="w-3.5 h-3.5 inline mx-1 text-brand-gold text-clip" /> du navigateur Safari.</li>
                  <li>Faites défiler et sélectionnez <strong className="text-white font-bold">Sur l'écran d'accueil</strong>.</li>
                  <li>Appuyez sur <strong className="text-white font-bold">Ajouter</strong> en haut à droite.</li>
                </ol>
              </div>

              {/* Android/Others Workflow */}
              <div className="space-y-3 bg-white/5 border border-white/5 p-4 rounded-2xl">
                <h3 className="text-xs sm:text-sm font-black text-brand-gold uppercase tracking-wider flex items-center gap-2">
                  <span>🤖 Pour Android / Chrome</span>
                </h3>
                <ol className="list-decimal pl-4 space-y-2 text-xs text-white/70">
                  <li>Appuyez sur le bouton de menu du navigateur (les 3 points verticaux).</li>
                  <li>Sélectionnez <strong className="text-white font-bold">Installer l'application</strong> ou <strong className="text-white font-bold">Ajouter à l'écran d'accueil</strong>.</li>
                </ol>
              </div>
            </div>

            <Button 
              onClick={() => setShowInstallInstructions(false)}
              className="w-full h-12 bg-brand-gold text-black font-black uppercase tracking-widest text-[10px] rounded-xl hover:scale-102 active:scale-98 transition-transform"
            >
              Fermer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profil Selection Modal (Luxury Login Suite) */}
      <Dialog open={showLoginSelection} onOpenChange={(open) => { setShowLoginSelection(open); if(!open) setIsDemoMode(false); }}>
        <DialogContent 
          showCloseButton={false} 
          className="w-full max-w-lg p-6 sm:p-8 bg-black/95 backdrop-blur-2xl border border-white/10 rounded-[28px] text-white overflow-hidden z-[500] shadow-[0_0_80px_rgba(199,162,124,0.15)] sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 font-sans"
        >
          <DialogTitle className="sr-only">Sélectionner un profil d'accès</DialogTitle>
          <div className="absolute top-4 right-4 z-[110]" onClick={(e) => e.stopPropagation()}>
            <Button variant="secondary" size="icon" onClick={() => { setShowLoginSelection(false); setIsDemoMode(false); }} className="rounded-full bg-white/10 text-brand-gold border border-white/10 hover:bg-white/20 w-8 h-8 active:scale-90 transition-all flex items-center justify-center">
              <X className="w-4 h-4"/>
            </Button>
          </div>

          <div className="space-y-6 pt-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center">
                <User className="w-5 h-5 text-brand-gold" />
              </div>
              <h2 className="text-xl font-extrabold uppercase tracking-widest text-white">
                {isDemoMode ? "MODE DÉMO" : "CONNEXION ÉLITE"}
              </h2>
              <p className="text-white/50 text-[10px] sm:text-xs uppercase tracking-[0.2em]">
                {isDemoMode 
                  ? "Sélectionnez un profil pour vous connecter" 
                  : (loginStep === 'input' ? 'Entrez votre numéro WhatsApp' : 'Validation en cours')
                }
              </p>
            </div>

            <div className="space-y-4">
              {isDemoMode ? (
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 pb-4 scrollbar-thin scrollbar-thumb-white/10">
                  {[
                    {
                      role: 'client' as const,
                      name: 'Client (Membre Élite)',
                      desc: 'Espace Membre, objectifs, plannings',
                      badge: 'Client',
                      color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    },
                    {
                      role: 'admin' as const,
                      name: 'Directeur ONOA (Admin)',
                      desc: 'Accès complet, configuration, coaches',
                      badge: 'Admin',
                      color: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    },
                    {
                      role: 'manager' as const,
                      name: 'Gestionnaire ONOA',
                      desc: 'Rapports, activités et abonnements',
                      badge: 'Manager',
                      color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                    },
                    {
                      role: 'support' as const,
                      name: 'Support & Assistance ONOA',
                      desc: 'Gestion des messages et du support',
                      badge: 'Assistant',
                      color: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    },
                    {
                      role: 'dev' as const,
                      name: 'Développeur Système',
                      desc: 'Débogage et journal technique',
                      badge: 'Dev',
                      color: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }
                  ].map((mock) => (
                    <button 
                      key={mock.role}
                      onClick={() => {
                        if (onQuickLogin) {
                          onQuickLogin({
                            fullName: mock.name,
                            whatsapp: '0172501137',
                            email: `${mock.role}@onoa.fitness`,
                            gender: 'homme',
                            age: '30/Jan/1995',
                            goals: {
                              primary: 'musculation',
                              secondary: 'cardio',
                              tertiary: 'récupération' as any
                            },
                            role: mock.role
                          });
                          setShowLoginSelection(false);
                          setIsDemoMode(false);
                        }
                      }}
                      className="w-full p-3.5 rounded-xl bg-brand-dark-gray/30 border border-brand-border hover:border-brand-gold hover:bg-brand-dark-gray/60 transition-all flex items-center justify-between text-left group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white group-hover:text-brand-gold transition-colors">{mock.name}</span>
                          <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-black tracking-widest border ${mock.color}`}>
                            {mock.badge}
                          </span>
                        </div>
                        <p className="text-[10px] text-white/50">{mock.desc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-brand-gold opacity-40 group-hover:translate-x-1 group-hover:opacity-100 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              ) : loginStep === 'input' ? (
                <div className="space-y-4">
                  <input
                    type="tel"
                    placeholder="Numéro WhatsApp (ex: 0102030405)"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    className="w-full h-14 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-bold placeholder:text-white/30 focus:border-brand-gold focus:ring-1 focus:ring-brand-gold outline-none transition-all"
                  />
                  <Button 
                    onClick={handleStartLogin}
                    className="w-full h-14 bg-brand-gold text-black font-black uppercase tracking-widest text-xs rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_30px_rgba(199,162,124,0.3)]"
                  >
                    Recevoir mon code
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-6 py-4">
                  <div className="text-center space-y-2">
                    <p className="text-white/70 text-xs uppercase tracking-widest">Votre code de connexion :</p>
                    <div className="bg-white/10 border border-white/20 rounded-xl px-6 py-3">
                      <span className="text-2xl font-black text-brand-gold tracking-[0.2em]">{loginCode}</span>
                    </div>
                  </div>
                  <div className="text-center space-y-4 max-w-xs">
                    <p className="text-white/50 text-xs leading-relaxed">
                      Envoyez ce code à notre Assistante Virtuelle sur WhatsApp pour vous connecter.
                    </p>
                    <div className="w-8 h-8 rounded-full border-2 border-brand-gold/30 border-t-brand-gold animate-spin mx-auto" />
                    <p className="text-[10px] text-brand-gold uppercase tracking-widest animate-pulse">
                      En attente de réception...
                    </p>
                  </div>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      const whatsappUrl = `https://wa.me/2250172501137?text=${loginCode}`;
                      window.open(whatsappUrl, '_blank');
                    }}
                    className="w-full h-12 bg-transparent border-white/20 text-white font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-white/10"
                  >
                    Ouvrir WhatsApp
                  </Button>
                </div>
              )}
            </div>

            <Button 
              onClick={() => {
                setShowLoginSelection(false);
                setLoginStep('input');
                setIsDemoMode(false);
              }}
              className="w-full h-12 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all"
            >
              Annuler
            </Button>

            {/* Demo mode toggle for developers/testers */}
            {(window.location.hostname === 'localhost' || 
              window.location.hostname.includes('vercel') || 
              window.location.hostname.includes('127.0.0.1')) && (
              <button 
                onClick={() => setIsDemoMode(!isDemoMode)}
                className="w-full text-center text-[9px] text-brand-gold/60 hover:text-brand-gold uppercase tracking-[0.2em] font-black py-2 mt-2"
              >
                {isDemoMode ? "← Retour à la connexion WhatsApp" : "🛠️ Activer le Mode Démo (Développement)"}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>

          </div>
  );
}
