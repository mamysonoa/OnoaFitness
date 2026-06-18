import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { UserProfile, AppConfig, AppNotification } from '@/types';
import { 
  Calendar, 
  ClipboardList, 
  Tag, 
  PartyPopper, 
  Instagram, 
  MessageCircle, 
  Globe, 
  Camera, 
  LogOut, 
  Bell, 
  ChevronRight, 
  TrendingUp, 
  User, 
  Target,
  ShieldCheck,
  Zap,
  Users,
  Settings,
  Database,
  Trophy,
  QrCode,
  RefreshCw,
  CheckCircle2,
  X,
  Trash2,
  GripVertical,
  Layout,
  LayoutDashboard,
  Loader2,
  Info,
  MessageSquare
 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { DASHBOARD_ITEMS, MOCK_PROMOTIONS, COACHES } from '@/constants';
import { supabase } from '@/utils/supabase/client';
import { AdminPanel } from './AdminPanel';
import { WhatsAppTerminal } from './WhatsAppTerminal';
import { ClientsManager } from './ClientsManager';
import { SiteCustomizer } from './SiteCustomizer';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';
import { isPushSupported, getPushPermission, isSubscribed, subscribeToPush, unsubscribeFromPush } from '@/utils/pushNotifications';

interface ClientCard {
  id: string;
  clientName: string;
  whatsapp: string;
  email?: string;
  cardName: string; // "1 Séance Offerte"
  amount: number; // 5000
  registeredDate: string; // e.g. "04/06/2026"
  expiryDate: string; // e.g. "04/07/2026"
  status: 'active' | 'consumed';
  consumedAt?: string;
  goals?: string[];
}

interface DashboardProps {
  user: UserProfile;
  config: AppConfig;
  onLogout: () => void;
  onHome?: () => void;
  onUpdateConfig: (config: AppConfig) => void;
  onUpdateUser?: (user: UserProfile) => void;
  siteContent: Record<string, any>;
  language?: 'fr' | 'en';
  onUpdateLanguage?: (lang: 'fr' | 'en') => void;
}



const ICON_MAP: Record<string, any> = {
  Calendar,
  ClipboardList,
  Tag,
  PartyPopper,
  Instagram,
  MessageCircle,
  Globe,
  Camera,
  TrendingUp,
  Target,
};

const getRoleLabel = (role: string) => {
  switch (role) {
    case 'admin': return 'Premium Administrateur';
    case 'support': return 'Assistant Support';
    case 'manager': return 'Gestionnaire Club';
    case 'dev': return 'Développeur';
    case 'client': return 'Membre Athlète Élite';
    default: return role;
  }
};

export function Dashboard({ user, config, onLogout, onHome, onUpdateConfig, onUpdateUser, siteContent, language, onUpdateLanguage }: DashboardProps) {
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

  const isStaffInitial = user.role === 'admin' || user.role === 'manager' || user.role === 'support' || user.role === 'dev';
  const [activeTab, setActiveTab] = useState(isStaffInitial ? 'scanner' : 'home');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedEmail, setEditedEmail] = useState(user.email || '');
  const [editedSecondaryWhatsapp, setEditedSecondaryWhatsapp] = useState(user.secondaryWhatsapp || user.whatsapp || '');
  const [editedGender, setEditedGender] = useState(user.gender || 'homme');
  const [editedAge, setEditedAge] = useState(user.age || '18-24');
  
  // Goals Edit State
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [editedGoals, setEditedGoals] = useState({
    primary: user.goals.primary,
    secondary: user.goals.secondary,
    tertiary: user.goals.tertiary
  });
  const [goalOrder, setGoalOrder] = useState<string[]>([
    'primary',
    'secondary',
    'tertiary'
  ]);

  useEffect(() => {
    if (isEditingGoals) {
      setGoalOrder(['primary', 'secondary', 'tertiary']);
    }
  }, [isEditingGoals]);

  // 3D Card Tilt State
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  // Notifications State
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Push Notifications State
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [needsPwaInstall, setNeedsPwaInstall] = useState(false);

  useEffect(() => {
    // Check for iOS PWA requirement (Web Push on iOS only works in standalone mode)
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    
    if (isIos && !isStandalone) {
      setNeedsPwaInstall(true);
      setPushSupported(false); // Hide the standard button to force PWA install first
    } else {
      const supported = isPushSupported();
      setPushSupported(supported);
      if (supported) {
        isSubscribed().then(setPushEnabled);
      }
    }
  }, []);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (user && user.isDemo) {
        const mockNotifs: AppNotification[] = [
          {
            id: 'demo-notif-1',
            user_id: 'demo',
            title: 'Bienvenue au Club ONOA',
            message: 'Votre profil Elite est désormais actif. Profitez de nos espaces exclusifs.',
            type: 'success',
            is_read: false,
            created_at: new Date().toISOString()
          },
          {
            id: 'demo-notif-2',
            user_id: 'demo',
            title: 'Séance d\'évaluation planifiée',
            message: 'Votre première séance d\'évaluation physique est programmée avec le coach principal.',
            type: 'info',
            is_read: false,
            created_at: new Date(Date.now() - 3600000).toISOString()
          }
        ];
        setNotifications(mockNotifs);
        setUnreadCount(2);
        return;
      }

      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (!error && data) {
        setNotifications(data as AppNotification[]);
        setUnreadCount(data.filter(n => !n.is_read).length);
      }
    };
    fetchNotifications();

    if (user && user.isDemo) {
      return;
    }

    const subscription = supabase
      .channel('public:notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, payload => {
        fetchNotifications();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [user]);

  const handleOpenNotifications = async (open: boolean) => {
    setShowNotifications(open);
    if (open && unreadCount > 0) {
      if (user && user.isDemo) {
        setUnreadCount(0);
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        return;
      }
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        await supabase.from('notifications').update({ is_read: true }).eq('user_id', authUser.id).eq('is_read', false);
        setUnreadCount(0);
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      }
    }
  };

  // Experience & Modals State
  const [showAllExperiences, setShowAllExperiences] = useState(false);
  const [showSocialModal, setShowSocialModal] = useState(false);
  const [showTourModal, setShowTourModal] = useState(false);

  // QR Code states
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [scannedCardId, setScannedCardId] = useState<string>('');
  const [simulatedScannerActive, setSimulatedScannerActive] = useState(false);
  const [allCards, setAllCards] = useState<ClientCard[]>([]);
  const [selectedScannerCardId, setSelectedScannerCardId] = useState<string>('');
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error' | '', text: string }>({ type: '', text: '' });
  
  const [activeScannerTab, setActiveScannerTab] = useState<'camera' | 'manual'>('manual');
  const [activeScannerView, setActiveScannerView] = useState<'terminal' | 'scanner'>('terminal');
  const [scannedPassInfo, setScannedPassInfo] = useState<any | null>(null);
  const [consumeLoading, setConsumeLoading] = useState(false);
  const [manualCardId, setManualCardId] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [showFAQModal, setShowFAQModal] = useState(false);

  // CRM Metrics
  const [leadsCount, setLeadsCount] = useState(0);
  const [sessionsCount, setSessionsCount] = useState(0);

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'manager')) {
      const fetchMetrics = async () => {
        if (user.isDemo) {
          setLeadsCount(12);
          setSessionsCount(45);
          return;
        }
        const today = new Date().toISOString().split('T')[0];
        // Count leads today
        const { count: leads } = await supabase
          .from('cxgenie_leads')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today);
        if (leads !== null) setLeadsCount(leads);

        // Count sessions
        const { count: sessions } = await supabase
          .from('cxgenie_sessions')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today);
        if (sessions !== null) setSessionsCount(sessions);
      };
      
      fetchMetrics();
    }
  }, [user]);

  // Gallery
  const [selectedGoalGallery, setSelectedGoalGallery] = useState<string | null>(null);
  const [albumIndex, setAlbumIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState<string | null>(null);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);

  useEffect(() => {
    setAlbumIndex(0);
  }, [selectedGoalGallery]);

  // Handle auto-generation of the current client's card upon component render
  useEffect(() => {
    const fetchCards = async () => {
      if (user && user.isDemo) {
        const currentList: ClientCard[] = [
          {
            id: `ONOA-CARD-0172501137`,
            clientName: user.fullName,
            whatsapp: '0172501137',
            email: user.email,
            cardName: "1 Séance Offerte - Black Card",
            amount: 5000,
            registeredDate: new Date().toLocaleDateString('fr-FR'),
            expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('fr-FR'),
            status: 'active'
          },
          {
            id: `ONOA-CARD-DEMO-2`,
            clientName: "Jean Dupont",
            whatsapp: '22507070707',
            email: "jean.dupont@gmail.com",
            cardName: "Pass Découverte 3 Séances",
            amount: 15000,
            registeredDate: "10/06/2026",
            expiryDate: "10/07/2026",
            status: 'active'
          },
          {
            id: `ONOA-CARD-DEMO-3`,
            clientName: "Marie Koné",
            whatsapp: '22508080808',
            email: "marie.kone@yahoo.fr",
            cardName: "Pass Premium ONOA",
            amount: 25000,
            registeredDate: "01/06/2026",
            expiryDate: "01/07/2026",
            status: 'consumed',
            consumedAt: "05/06/2026 14:30:15"
          }
        ];
        setAllCards(currentList);
        return;
      }

      const { data, error } = await supabase.from('client_passes').select('*');
      
      let currentList: ClientCard[] = data ? data.map((pass: any) => ({
        id: pass.id,
        clientName: pass.client_name,
        whatsapp: pass.whatsapp,
        cardName: pass.card_name,
        amount: pass.amount,
        registeredDate: pass.registered_date,
        expiryDate: pass.expiry_date,
        status: pass.status,
        consumedAt: pass.consumed_at
      })) : [];

      if (user && user.role === 'client') {
        const cardId = `ONOA-CARD-${user.whatsapp || 'MEMBER'}`;
        const exists = currentList.some((c: any) => c.id === cardId);
        
        if (!exists) {
          const newCard = {
            id: cardId,
            client_name: user.fullName,
            whatsapp: user.whatsapp,
            card_name: "1 Séance Offerte - Black Card",
            amount: 5000,
            registered_date: new Date().toLocaleDateString('fr-FR'),
            expiry_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('fr-FR'),
            status: 'active'
          };
          
          await supabase.from('client_passes').insert(newCard);
          currentList.push({
            id: newCard.id,
            clientName: newCard.client_name,
            whatsapp: newCard.whatsapp,
            cardName: newCard.card_name,
            amount: newCard.amount,
            registeredDate: newCard.registered_date,
            expiryDate: newCard.expiry_date,
            status: newCard.status as 'active'
          });
        }
      }
      setAllCards(currentList);
    };

    fetchCards();

    if (user && user.isDemo) {
      return;
    }

    // Subscribe to realtime changes
    const channel = supabase
      .channel('public:client_passes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client_passes' }, () => {
        fetchCards();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const refreshCards = async () => {
    if (user && user.isDemo) {
      return;
    }
    const { data } = await supabase.from('client_passes').select('*');
    if (data) {
      setAllCards(data.map((pass: any) => ({
        id: pass.id,
        clientName: pass.client_name,
        whatsapp: pass.whatsapp,
        cardName: pass.card_name,
        amount: pass.amount,
        registeredDate: pass.registered_date,
        expiryDate: pass.expiry_date,
        status: pass.status,
        consumedAt: pass.consumed_at
      })));
    }
  };

  const startCamera = async () => {
    setCameraActive(true);
    setScanMessage({ type: '', text: '' });
    setScannedPassInfo(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (e) {
      toast.error("Impossible d'accéder à la caméra. Vérifiez vos permissions.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const handleScanCard = async (cardId: string) => {
    if (!cardId) return;
    const cleanId = cardId.trim();
    setScannedCardId(cleanId);
    setScanMessage({ type: '', text: '' });
    setScannedPassInfo(null);
    
    if (user && user.isDemo) {
      const pass = allCards.find(c => c.id === cleanId);
      if (!pass) {
        setScanMessage({ type: 'error', text: 'Pass introuvable ou code invalide.' });
        return;
      }
      
      const mappedPass = {
        id: pass.id,
        client_name: pass.clientName,
        whatsapp: pass.whatsapp,
        card_name: pass.cardName,
        amount: pass.amount,
        registered_date: pass.registeredDate,
        expiry_date: pass.expiryDate,
        status: pass.status,
        consumed_at: pass.consumedAt
      };
      setScannedPassInfo(mappedPass);
      if (pass.status === 'consumed') {
        setScanMessage({ 
          type: 'error', 
          text: `Ce pass a déjà été consommé le ${pass.consumedAt || 'date inconnue'}.` 
        });
      } else if (pass.status === 'active') {
        setScanMessage({ 
          type: 'success', 
          text: 'Pass valide ! Prêt à être consommé.' 
        });
      }
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('client_passes')
        .select('*')
        .eq('id', cleanId)
        .single();
        
      if (error || !data) {
        setScanMessage({ type: 'error', text: 'Pass introuvable ou code invalide.' });
        return;
      }
      
      setScannedPassInfo(data);
      if (data.status === 'consumed') {
        setScanMessage({ 
          type: 'error', 
          text: `Ce pass a déjà été consommé le ${data.consumed_at || 'date inconnue'}.` 
        });
      } else if (data.status === 'active') {
        setScanMessage({ 
          type: 'success', 
          text: 'Pass valide ! Prêt à être consommé.' 
        });
      }
    } catch (e) {
      setScanMessage({ type: 'error', text: 'Erreur lors de la vérification du pass.' });
    }
  };

  const handleConsumePass = async (cardId: string) => {
    if (!cardId) return;
    setConsumeLoading(true);
    try {
      const consumedAtStr = new Date().toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      
      if (user && user.isDemo) {
        setAllCards(prev => prev.map(c => {
          if (c.id === cardId) {
            return {
              ...c,
              status: 'consumed',
              consumedAt: consumedAtStr
            };
          }
          return c;
        }));
        
        toast.success("Séance déduite avec succès (Démo) !");
        setScanMessage({ 
          type: 'success', 
          text: `Pass consommé avec succès le ${consumedAtStr}.` 
        });
        
        if (scannedPassInfo) {
          setScannedPassInfo({
            ...scannedPassInfo,
            status: 'consumed',
            consumed_at: consumedAtStr
          });
        }
        setConsumeLoading(false);
        return;
      }
      
      const { error } = await supabase
        .from('client_passes')
        .update({
          status: 'consumed',
          consumed_at: consumedAtStr
        })
        .eq('id', cardId);
        
      if (error) throw error;
      
      toast.success("Séance déduite avec succès !");
      setScanMessage({ 
        type: 'success', 
        text: `Pass consommé avec succès le ${consumedAtStr}.` 
      });
      
      if (scannedPassInfo) {
        setScannedPassInfo({
          ...scannedPassInfo,
          status: 'consumed',
          consumed_at: consumedAtStr
        });
      }
      
      await refreshCards();
      
    } catch (e: any) {
      toast.error(`Erreur: ${e.message}`);
    } finally {
      setConsumeLoading(false);
    }
  };

  const getMyCard = () => {
    if (user.role !== 'client') return null;
    const cardId = `ONOA-CARD-${user.whatsapp || 'MEMBER'}`;
    const card = allCards.find(c => c.id === cardId);
    if (card) return card;
    return {
      id: cardId,
      clientName: user.fullName,
      whatsapp: user.whatsapp,
      email: user.email || '',
      cardName: "1 Séance Offerte - Black Card",
      amount: 5000,
      registeredDate: new Date().toLocaleDateString('fr-FR'),
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('fr-FR'),
      status: 'active' as const,
      goals: [user.goals.primary, user.goals.secondary, user.goals.tertiary].filter(Boolean) as any[]
    };
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const isAdmin = user.role === 'admin';
  const isStaff = user.role === 'admin' || user.role === 'manager' || user.role === 'support' || user.role === 'dev';

  const scrollToTop = () => {
    const viewport = document.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport) viewport.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="h-full w-full bg-black flex flex-col overflow-hidden text-foreground">
      {/* Header */}
      <header className="px-4 py-3 sm:px-8 sm:py-4 flex items-center justify-between z-20 bg-black/60 backdrop-blur-md border-b border-white/5 sticky top-0">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onHome?.()}>
          <img src={config.logoUrl || undefined} alt="ONOA Logo" className="w-12 sm:w-16 object-contain mix-blend-screen transition-transform group-hover:scale-105" />
          <div className="flex flex-col hidden sm:flex">
            <div className="text-[10px] sm:text-xs font-black tracking-[0.3em] text-white">ONOA FITNESS</div>
            <div className="text-[8px] uppercase tracking-[0.2em] text-brand-gold opacity-80">Oasis de bien-être</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Translation toggles removed for phase 1 */}

          <Sheet open={showNotifications} onOpenChange={handleOpenNotifications}>
            <SheetTrigger className="relative w-10 h-10 flex items-center justify-center text-white/40 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <div className="absolute top-2 right-2 min-w-[16px] h-4 bg-red-500 rounded-full border-2 border-black flex items-center justify-center text-[8px] font-bold text-white px-1">
                  {unreadCount}
                </div>
              )}
            </SheetTrigger>
            <SheetContent side="right" className="bg-[#0A0A0A] border-l border-white/10 backdrop-blur-xl z-[200] max-w-sm w-full p-0 shadow-[-10px_0_40px_rgba(0,0,0,0.8)] flex flex-col">
              <SheetHeader className="p-6 border-b border-white/5">
                <SheetTitle className="text-brand-gold text-left font-black uppercase tracking-widest text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  Centre de Notifications
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
                {notifications.length === 0 ? (
                  <p className="text-center text-white/30 text-xs py-10 font-bold uppercase tracking-widest">Aucune notification pour le moment.</p>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className={`border border-white/10 p-4 rounded-[4px] flex gap-3 transition-opacity ${notif.is_read ? 'bg-white/5 opacity-70' : 'bg-brand-gold/5 opacity-100'}`}>
                      <div className="w-8 h-8 rounded-[4px] bg-brand-gold/20 flex flex-shrink-0 items-center justify-center">
                        {notif.type === 'alert' ? <Zap className="w-4 h-4 text-brand-gold" /> : <Bell className="w-4 h-4 text-brand-gold text-opacity-50" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">{notif.title}</h4>
                        <p className="text-[10px] text-white/50 leading-relaxed">{notif.message}</p>
                        <span className="text-[8px] text-brand-gold uppercase tracking-widest mt-2 block font-bold">
                          {new Date(notif.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                <div className="text-center p-6 mt-4 border border-dashed border-white/10 rounded-[4px] mx-2">
                  <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-2">Push Notifications</p>
                  
                  {needsPwaInstall ? (
                    <div className="bg-brand-gold/10 border border-brand-gold/30 p-3 rounded-lg text-left">
                      <p className="text-[10px] text-brand-gold font-bold mb-2 uppercase tracking-widest">⚠️ Action Requise (iOS)</p>
                      <p className="text-[9px] text-white/70 leading-relaxed mb-2">Pour recevoir les alertes sur votre iPhone, vous devez d'abord installer l'application.</p>
                      <ol className="text-[9px] text-white/50 list-decimal pl-4 space-y-1">
                        <li>Appuyez sur l'icône de partage en bas (carré avec la flèche)</li>
                        <li>Faites défiler et choisissez "Sur l'écran d'accueil"</li>
                        <li>Ouvrez l'application depuis votre écran d'accueil</li>
                      </ol>
                    </div>
                  ) : !pushSupported ? (
                    <p className="text-[8px] text-white/20 uppercase tracking-widest">Non supporté sur ce navigateur</p>
                  ) : pushEnabled ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 text-green-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-[9px] font-bold uppercase tracking-widest">Alertes activées</span>
                      </div>
                      <Button
                        variant="outline"
                        disabled={pushLoading}
                        onClick={async () => {
                          setPushLoading(true);
                          const ok = await unsubscribeFromPush();
                          if (ok) {
                            setPushEnabled(false);
                            toast.success("Notifications push désactivées.");
                          } else {
                            toast.error("Impossible de désactiver les notifications.");
                          }
                          setPushLoading(false);
                        }}
                        className="text-[8px] h-8 bg-transparent border-white/10 text-white/50 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 uppercase tracking-widest"
                      >
                        {pushLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                        Désactiver
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      disabled={pushLoading}
                      onClick={async () => {
                        setPushLoading(true);
                        const ok = await subscribeToPush();
                        if (ok) {
                          setPushEnabled(true);
                          toast.success("Notifications push activées ! 🔔");
                        } else {
                          if (getPushPermission() === 'denied') {
                            toast.error("Vous avez bloqué les notifications. Autorisez-les dans les paramètres de votre navigateur.");
                          } else {
                            toast.error("Impossible d'activer les notifications push.");
                          }
                        }
                        setPushLoading(false);
                      }}
                      className="text-[8px] h-8 bg-transparent border-brand-gold/30 text-brand-gold hover:bg-brand-gold hover:text-black uppercase tracking-widest"
                    >
                      {pushLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Bell className="w-3 h-3 mr-1" />}
                      Activer les alertes
                    </Button>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
          
          <Sheet>
            <SheetTrigger className="rounded-full w-10 h-10 bg-brand-dark-gray border border-brand-border flex items-center justify-center hover:bg-white/5 transition-all text-brand-gold overflow-hidden">
              <User className="w-5 h-5" />
            </SheetTrigger>
            <SheetContent className="bg-[#0A0A0A] border-l border-white/10 backdrop-blur-xl z-[200] max-w-xs p-6 shadow-[-10px_0_40px_rgba(0,0,0,0.8)]">
              <SheetHeader className="mb-6">
                <SheetTitle className="text-white text-left font-black uppercase tracking-widest text-sm flex justify-between items-center">
                  <span>Menu Profil</span>
                  <img src={config.logoUrl || undefined} alt="ONOA Logo" className="w-12 object-contain mix-blend-screen opacity-80" />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-3">
                <div className="p-3 rounded-[16px] bg-white/5 border border-white/5 flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-dark-gray rounded-full flex items-center justify-center font-black text-brand-gold text-lg border border-brand-gold/20 shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm leading-tight">{user.fullName}</p>
                    <p className="text-brand-gold text-[10px] uppercase tracking-widest mt-0.5">{getRoleLabel(user.role)}</p>
                  </div>
                </div>
                
                <div className="pt-4 space-y-2">
                  <Button 
                    onClick={() => { setActiveTab('profile'); document.querySelector('[data-slot="sheet-close"]')?.dispatchEvent(new MouseEvent('click', {bubbles: true})); }} 
                    className="w-full justify-start h-10 bg-black hover:bg-brand-gold text-brand-gold hover:text-black border border-brand-gold/20 hover:border-brand-gold rounded-xl uppercase tracking-wider font-bold text-[10px] sm:text-xs transition-all shadow-sm"
                  >
                    <User className="w-3.5 h-3.5 mr-2.5" />
                    Mon Compte
                  </Button>
                  <Button 
                    onClick={() => { setActiveTab('planning'); document.querySelector('[data-slot="sheet-close"]')?.dispatchEvent(new MouseEvent('click', {bubbles: true})); }} 
                    className="w-full justify-start h-10 bg-white/5 hover:bg-white/10 text-white border border-transparent hover:border-white/20 rounded-xl uppercase tracking-wider font-bold text-[10px] sm:text-xs transition-all shadow-sm"
                  >
                    <Calendar className="w-3.5 h-3.5 mr-2.5" />
                    Mes Plannings
                  </Button>
                  <Button 
                    onClick={() => { setActiveTab('goals'); document.querySelector('[data-slot="sheet-close"]')?.dispatchEvent(new MouseEvent('click', {bubbles: true})); }} 
                    className="w-full justify-start h-10 bg-white/5 hover:bg-white/10 text-white border border-transparent hover:border-white/20 rounded-xl uppercase tracking-wider font-bold text-[10px] sm:text-xs transition-all shadow-sm"
                  >
                    <Target className="w-3.5 h-3.5 mr-2.5" />
                    Mes Objectifs
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Button onClick={onLogout} variant="secondary" size="icon" className="rounded-full w-10 h-10 bg-brand-dark-gray border border-brand-border hover:bg-red-500 hover:text-white transition-colors">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

        <div className={`flex-1 no-scrollbar overflow-y-auto w-full relative ${['config', 'cms', 'clients', 'scanner'].includes(activeTab) ? 'px-0 sm:px-0' : 'px-4 sm:px-8'}`}>
        <div className={`mx-auto pb-40 overflow-x-hidden ${['config', 'cms', 'clients', 'scanner'].includes(activeTab) ? 'w-full pt-0 space-y-0' : 'max-w-4xl pt-4 space-y-12'}`}>
          
          {activeTab === 'home' && (
            <>
              {/* Welcome Section */}
              <section className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between py-2">
                <div className="space-y-0.5">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">Bienvenue</div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none pt-1">
                    Salut, <span className="capitalize text-brand-gold">{user.fullName.split(' ')[0]}</span>
                  </h1>
                </div>
                
                <div className="flex gap-2 overflow-x-auto no-scrollbar sm:justify-center sm:flex-1 sm:px-8 mt-4 sm:mt-0 pt-2 sm:pt-0">
                   <Badge onClick={() => setSelectedGoalGallery(user.goals.primary)} className="h-8 bg-brand-gold text-black border-none font-black text-[10px] uppercase tracking-wider px-4 cursor-pointer hover:bg-white transition-colors shrink-0">🎯 {user.goals.primary}</Badge>
                   <Badge onClick={() => setSelectedGoalGallery(user.goals.secondary)} variant="outline" className="h-8 border-white/10 text-white/50 px-4 bg-white/5 font-bold cursor-pointer hover:bg-white/10 transition-colors shrink-0">{user.goals.secondary}</Badge>
                   <Badge onClick={() => setSelectedGoalGallery(user.goals.tertiary)} variant="outline" className="h-8 border-white/10 text-white/50 px-4 bg-white/5 font-bold cursor-pointer hover:bg-white/10 transition-colors shrink-0">{user.goals.tertiary}</Badge>
                </div>

                <div className="text-right hidden sm:block shrink-0">
                  <div className="text-[10px] uppercase tracking-[0.2em] opacity-40">Profil Élite</div>
                  <div className="flex items-center justify-end gap-2 text-brand-gold mt-1">
                     <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgb(34,197,94)]" />
                     <span className="text-xs font-black uppercase tracking-widest">{getRoleLabel(user.role)}</span>
                  </div>
                </div>
              </section>

              {user.role === 'support' && (
                <section className="space-y-6">
                   <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-brand-gold" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Portail Assistance</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card onClick={() => window.open(`https://wa.me/${config.whatsappContact || '2250101352836'}?text=${encodeURIComponent("Assistance technique ONOA requise.")}`, '_blank')} className="bg-brand-dark-gray border-brand-border p-8 rounded-3xl hover:border-brand-gold/30 transition-all cursor-pointer group glass">
                      <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all mb-4">
                        <MessageCircle className="w-6 h-6 text-brand-gold" />
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">{getContent('dashboard.support.btn', 'Contact Technique')}</h3>
                      <p className="text-[10px] uppercase opacity-40 font-bold mt-2 leading-relaxed">{getContent('dashboard.support.desc', 'Signaler un problème ou demander une intervention')}</p>
                    </Card>
                    <Card onClick={() => setShowFAQModal(true)} className="bg-brand-dark-gray border-brand-border p-8 rounded-3xl hover:border-brand-gold/30 transition-all cursor-pointer group glass">
                      <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all mb-4">
                        <ClipboardList className="w-6 h-6 text-brand-gold" />
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">FAQ & Base de Connaissances</h3>
                      <p className="text-[10px] uppercase opacity-40 font-bold mt-2 leading-relaxed">Consulter les solutions aux problèmes fréquents</p>
                    </Card>
                  </div>
                </section>
              )}

              {/* CRM Insights for Management Profiles */}
              {(user.role === 'manager' || user.role === 'admin') && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-brand-gold" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Ventes & Performance</h2>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-brand-dark-gray border-brand-border p-6 rounded-3xl hover:border-brand-gold/30 transition-all group">
                      <div className="flex justify-between items-start mb-4">
                        <TrendingUp className="w-5 h-5 text-brand-gold opacity-50 group-hover:opacity-100 transition-opacity" />
                        <Badge className="bg-green-500/10 text-green-500 border-none text-[8px]">+12.5%</Badge>
                      </div>
                      <p className="text-4xl font-black text-white">{leadsCount}</p>
                      <p className="text-[9px] uppercase tracking-[0.2em] opacity-40 font-bold mt-1">Leads Aujourd'hui</p>
                    </Card>
                    <Card className="bg-brand-dark-gray border-brand-border p-6 rounded-3xl hover:border-brand-gold/30 transition-all group">
                      <div className="flex justify-between items-start mb-4">
                        <Zap className="w-5 h-5 text-brand-gold opacity-50 group-hover:opacity-100 transition-opacity" />
                        <Badge className="bg-brand-gold/10 text-brand-gold border-none text-[8px]">Live</Badge>
                      </div>
                      <p className="text-4xl font-black text-brand-gold">{sessionsCount}</p>
                      <p className="text-[9px] uppercase tracking-[0.2em] opacity-40 font-bold mt-1">Sessions Chat Aujourd'hui</p>
                    </Card>
                  </div>
                </section>
              )}

              {/* Special Reward Card (Client only) */}
              {(user.role === 'client' && !isAdmin) && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold opacity-60">Récompense Élite</h2>
                    <Badge variant="outline" className="text-[8px] border-brand-gold/30 text-brand-gold bg-brand-gold/5 uppercase tracking-tighter">Niveau 1</Badge>
                  </div>
                  <div className="mx-auto w-full max-w-[340px] sm:max-w-md aspect-[1.586/1]" style={{ perspective: '1000px' }}>
                    <motion.div 
                      className="w-full h-full relative cursor-pointer select-none"
                      style={{ transformStyle: 'preserve-3d' }}
                      animate={{ 
                        rotateY: isCardFlipped ? 180 - rotateY : rotateY, 
                        rotateX: rotateX 
                      }}
                      transition={{ type: "spring", stiffness: 350, damping: 25 }}
                      onClick={() => {
                        // Reset tilt on click before flipping
                        setRotateX(0);
                        setRotateY(0);
                        setIsCardFlipped(!isCardFlipped);
                      }}
                      onMouseMove={(e) => {
                        const card = e.currentTarget;
                        const rect = card.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const centerX = rect.width / 2;
                        const centerY = rect.height / 2;
                        
                        const rotateXVal = -((y - centerY) / centerY) * 12;
                        const rotateYVal = ((x - centerX) / centerX) * 12;
                        setRotateX(rotateXVal);
                        setRotateY(rotateYVal);
                      }}
                      onTouchMove={(e) => {
                        if (e.touches.length === 0) return;
                        const card = e.currentTarget;
                        const rect = card.getBoundingClientRect();
                        const touch = e.touches[0];
                        const x = touch.clientX - rect.left;
                        const y = touch.clientY - rect.top;
                        const centerX = rect.width / 2;
                        const centerY = rect.height / 2;

                        const rotateXVal = Math.min(Math.max(-((y - centerY) / centerY) * 15, -15), 15);
                        const rotateYVal = Math.min(Math.max(((x - centerX) / centerX) * 15, -15), 15);
                        setRotateX(rotateXVal);
                        setRotateY(rotateYVal);
                      }}
                      onMouseLeave={() => {
                        setRotateX(0);
                        setRotateY(0);
                      }}
                      onTouchEnd={() => {
                        setRotateX(0);
                        setRotateY(0);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {/* FRONT OF CARD */}
                      <div className="absolute inset-0 reward-gradient border border-brand-gold/30 rounded-[24px] p-5 sm:p-8 overflow-hidden group shadow-[0_20px_40px_rgba(0,0,0,0.9),0_10px_20px_rgba(199,162,124,0.1)] flex flex-col justify-between glass" style={{ backfaceVisibility: 'hidden' }}>
                        {/* Magnetic Stripe / Tech Aesthetic (Bank Card style) */}
                        <div className="absolute top-8 left-0 right-0 h-10 bg-black/40 border-y border-white/5 pointer-events-none" />
                        
                        <div className="absolute top-0 right-0 bg-brand-gold text-black px-4 py-1.5 text-[8px] font-black uppercase rounded-bl-[16px] shadow-lg z-10 italic">
                          OFFERT
                        </div>
                        
                        <div className="flex flex-col gap-1 relative z-10 mt-10 px-1">
                          <div className="flex items-center gap-2 text-[8px] uppercase tracking-[0.4em] text-brand-gold font-black">
                             💳 ONOA BLACK CARD
                          </div>
                          <h2 className="text-lg sm:text-2xl font-black text-white italic tracking-tighter uppercase mt-1 leading-tight">1 SÉANCE <span className="text-brand-gold">OFFERTE</span></h2>
                          <p className="text-[9px] sm:text-[10px] text-white/50 uppercase tracking-[0.2em] font-bold mt-1">Valeur 5,000 F CFA</p>
                        </div>
                        
                        <div className="flex items-end justify-between relative z-10 px-1">
                           <div className="flex-1 pr-4">
                             <p className="text-[10px] sm:text-[11px] text-brand-cream/60 leading-relaxed font-bold font-mono tracking-widest uppercase">{user.fullName}</p>
                             <div className="mt-2 inline-flex items-center gap-2 text-brand-gold font-black text-[8px] sm:text-[10px] uppercase tracking-[0.3em] group/link">
                                Voir le QR Code <ChevronRight className="w-3 h-3 group-hover/link:translate-x-1 transition-transform" />
                             </div>
                           </div>
                           <div className="w-11 h-11 sm:w-14 sm:h-14 bg-brand-dark-gray/60 backdrop-blur-2xl rounded-2xl flex items-center justify-center border border-white/10 shadow-2xl relative overflow-hidden">
                              <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-brand-gold fill-brand-gold" />
                           </div>
                        </div>
                        
                        {/* Luxury Reflections */}
                        <div className="absolute -top-10 -left-10 w-48 h-48 bg-white/5 rounded-full blur-[60px] group-hover:bg-white/10 transition-all pointer-events-none" />
                        <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-brand-gold/10 rounded-full blur-[60px] group-hover:bg-brand-gold/20 transition-all pointer-events-none" />
                        <div className="absolute inset-0 bg-gradient-to-tr from-brand-gold/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-duration-500 pointer-events-none" />
                      </div>

                      {/* BACK OF CARD */}
                      <div className="absolute inset-0 bg-gradient-to-b from-[#111] to-black border border-brand-gold/40 rounded-[24px] p-4 sm:p-5 flex flex-col justify-between shadow-[0_20px_40px_rgba(0,0,0,0.9),0_10px_20px_rgba(199,162,124,0.1)] overflow-hidden" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none" />
                         
                         {/* Header: Logo and Contact */}
                         <div className="flex justify-between items-start w-full relative z-10 border-b border-white/5 pb-1.5 shrink-0">
                           <img src={config.logoUrl || undefined} alt="ONOA Logo" className="h-5 sm:h-7 object-contain mix-blend-screen opacity-90" />
                           <div className="text-right">
                             <p className="text-[5px] sm:text-[7px] text-white/40 uppercase tracking-widest font-bold font-sans">Oasis de bien-être</p>
                             <p className="text-[5px] sm:text-[7px] text-brand-gold uppercase tracking-widest mt-0.5">Angré 8è Tranche, Abidjan</p>
                           </div>
                         </div>
                         
                         {/* Main Content: QR Code and Info */}
                         <div className="flex gap-2 sm:gap-4 items-center justify-between w-full flex-1 relative z-10 py-1.5">
                           <div className="flex flex-col gap-2 justify-center flex-1 text-left">
                             <div className="space-y-0.5">
                               <p className="text-[6px] sm:text-[8px] uppercase tracking-widest text-brand-gold font-black">MEMBRE ÉLITE</p>
                               <p className="text-xs sm:text-base font-bold text-white uppercase leading-none truncate w-[130px] sm:w-[160px]">{user.fullName}</p>
                             </div>
                             <div className="space-y-0.5">
                               <p className="text-[5px] sm:text-[7px] uppercase tracking-widest text-white/50">Validité Pass</p>
                               <p className="text-[8px] sm:text-[10px] font-black text-white/90">30 JOURS • 1 SÉANCE</p>
                             </div>
                             <div>
                               {getMyCard()?.status === 'consumed' ? (
                                  <span className="text-[6px] sm:text-[8px] border border-red-500/50 text-red-500 px-1.5 py-0.5 bg-red-500/10 rounded uppercase font-bold tracking-widest">ÉPUISÉ</span>
                               ) : (
                                  <span className="text-[6px] sm:text-[8px] border border-emerald-400/50 text-emerald-400 px-1.5 py-0.5 bg-emerald-400/10 rounded uppercase font-bold tracking-widest">VALIDE</span>
                               )}
                             </div>
                           </div>
                           
                           {/* QR Code Container with 12% rounded corners */}
                           <div 
                             className="bg-white p-2 sm:p-2.5 rounded-[12%] shadow-[0_0_15px_rgba(199,162,124,0.3)] shrink-0 self-center cursor-zoom-in hover:scale-105 transition-transform relative"
                             onClick={(e) => {
                               e.stopPropagation();
                               setShowQRModal(true);
                             }}
                           >
                              {/* Overlay for better tap target on mobile */}
                              <div className="absolute inset-[-10px] z-10" />
                              <QRCodeCanvas 
                                 value={user.whatsapp ? `ONOA-CARD-${user.whatsapp}` : "ONOA-CARD-MOCK"} 
                                 size={75}
                                 bgColor="#ffffff"
                                 fgColor="#000000"
                                 level="Q"
                                 includeMargin={false}
                               />
                           </div>
                         </div>
                         
                         {/* Footer Strip shifted up and clearly visible */}
                         <div className="pt-2 border-t border-white/5 w-full flex flex-row justify-between items-center relative z-10 gap-1 mt-0.5 shrink-0">
                           <p className="text-[5px] sm:text-[6.5px] text-white/50 uppercase tracking-[0.2em] leading-tight flex-1 pr-1 truncate sm:whitespace-normal">Strictement personnelle. Présentez ce code à la réception.</p>
                           <p className="text-[5.5px] sm:text-[7px] text-white/30 uppercase tracking-widest font-mono shrink-0">ID: {user.whatsapp}</p>
                         </div>
                      </div>
                    </motion.div>
                  </div>
                </section>
              )}

              {/* Service Grid */}
              {user.role !== 'support' && (
                <section className="space-y-6">
                  <div className="flex items-center justify-between px-1">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-white opacity-40 font-black">Expérience ONOA</div>
                    <Button variant="link" onClick={() => setShowAllExperiences(true)} className="text-[10px] uppercase tracking-widest text-brand-gold p-0 font-black opacity-60 hover:opacity-100">Voir tout</Button>
                  </div>
                  <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-2 md:grid-cols-4 gap-4"
                  >
                    {DASHBOARD_ITEMS.slice(0, 4).map((item) => {
                      const Icon = ICON_MAP[item.icon];
                      return (
                        <motion.div 
                          key={item.id} 
                          variants={itemVariants}
                          whileTap={{ scale: 0.95 }}
                          className="group"
                        >
                          <Card 
                            onClick={() => {
                              if (item.id === 'planning') setActiveTab('planning');
                              else if (item.id === 'programs') setActiveTab('planning'); // Or similar
                              else if (item.id === 'promos') toast.info("Bientôt : Liste de vos coupons");
                              else if (item.id === 'events') toast.info("Bientôt : Agenda des soirées ONOA");
                              else if (item.id === 'social' || item.id === 'instagram') setShowSocialModal(true);
                              else if (item.id === 'whatsapp') window.open('https://wa.me/2250172501137', '_blank');
                              else if (item.id === 'website') window.open('https://onoa.fitness', '_blank');
                              else if (item.id === 'tour') {
                                setShowTourModal(true);
                              }
                            }}
                            className="bg-[#111111] border border-white/10 rounded-[32px] hover:border-brand-gold shadow-xl transition-all cursor-pointer h-full group overflow-hidden relative"
                          >
                            <CardHeader className="p-6 sm:p-8 space-y-6">
                              <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all shadow-lg">
                                {Icon && <Icon className="w-6 h-6 text-brand-gold" />}
                              </div>
                              <div className="space-y-2">
                                <CardTitle className="text-base font-black text-white leading-tight uppercase tracking-tight">{item.title}</CardTitle>
                                <CardDescription className="text-[10px] opacity-40 leading-relaxed font-medium">{item.description}</CardDescription>
                              </div>
                            </CardHeader>
                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                               <ChevronRight className="w-4 h-4 text-brand-gold" />
                            </div>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                </section>
              )}
            </>
          )}

          {activeTab === 'planning' && (
            <motion.section 
              initial="hidden" animate="show" variants={containerVariants}
              className="space-y-6 flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                <Calendar className="w-8 h-8 text-brand-gold" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-widest text-white">{getContent('dashboard.planning.title', 'Plannings & Réservations')}</h2>
              <p className="text-[10px] sm:text-xs text-white/40 uppercase tracking-[0.2em] font-bold max-w-sm">Le planning interactif des sessions sera bientôt disponible ici.</p>
              <Button onClick={() => setActiveTab('home')} variant="outline" className="mt-8 bg-transparent text-brand-gold border-brand-gold/30 hover:bg-brand-gold hover:text-black uppercase tracking-widest text-xs font-bold rounded-xl h-12 px-8">Retour</Button>
            </motion.section>
          )}

          {activeTab === 'goals' && (
            <motion.section 
              initial="hidden" animate="show" variants={containerVariants}
              className="space-y-6 flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                <Target className="w-8 h-8 text-brand-gold" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-widest text-white">{getContent('dashboard.goals.title', 'Mes Objectifs')}</h2>
              <p className="text-[10px] sm:text-xs text-white/40 uppercase tracking-[0.2em] font-bold max-w-sm">Suivi personnalisé et recommandations de programmes en cours de finalisation.</p>
              <Button onClick={() => setActiveTab('home')} variant="outline" className="mt-8 bg-transparent text-brand-gold border-brand-gold/30 hover:bg-brand-gold hover:text-black uppercase tracking-widest text-xs font-bold rounded-xl h-12 px-8">Retour</Button>
            </motion.section>
          )}

          {activeTab === 'profile' && (
            <motion.section 
              initial="hidden" animate="show" variants={containerVariants}
              className="space-y-8 flex flex-col items-center justify-center py-6 text-center max-w-lg mx-auto"
            >
              {/* Profile Avatar & Title */}
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-brand-gold to-yellow-600 flex items-center justify-center shadow-[0_0_50px_rgba(199,162,124,0.3)] border-2 border-brand-gold relative group overflow-hidden">
                  <div className="absolute inset-0 bg-black/15 group-hover:bg-transparent transition-colors" />
                  <User className="w-12 h-12 text-black relative z-10" />
                  <div className="absolute bottom-0 inset-x-0 bg-black/60 py-1 text-[8px] uppercase tracking-widest text-brand-gold font-bold">
                    ID: {user.whatsapp ? user.whatsapp.slice(-4) : "ONOA"}
                  </div>
                </div>
                <h2 className="text-2xl font-black uppercase tracking-widest text-white mt-4">{user.fullName}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="bg-brand-gold/10 text-brand-gold border border-brand-gold/30 font-black text-[9px] uppercase tracking-[0.2em] px-3 py-1">
                    {user.role === 'admin' ? 'Premium Administrateur' : 'Membre Athlète Élite'}
                  </Badge>
                </div>
              </div>

          {/* CRM & Future Phase Diagnostic Metrics Matrix - Removed for Phase 1 */}
              
              {/* Coordinates Section: Priority WhatsApp then Email */}
              <div className="w-full bg-[#0d0d0d] border border-white/5 rounded-3xl p-6 text-left space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Coordonnées Athlète</h3>
                  {!isEditingProfile ? (
                    <Button variant="ghost" size="sm" onClick={() => setIsEditingProfile(true)} className="h-6 text-[8px] bg-white/5 hover:bg-brand-gold hover:text-black uppercase tracking-wider">Modifier</Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => {
                        setIsEditingProfile(false);
                        const updatedUser = { 
                          ...user, 
                          email: editedEmail, 
                          secondaryWhatsapp: editedSecondaryWhatsapp, 
                          gender: editedGender as any, 
                          age: editedAge 
                        };
                        if (onUpdateUser) onUpdateUser(updatedUser);
                        toast.success("Profil mis à jour");
                    }} className="h-6 text-[8px] bg-brand-gold text-black hover:bg-white uppercase tracking-wider">Enregistrer</Button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center text-brand-gold">
                      <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Contact WhatsApp</p>
                      <p className="text-sm font-black text-white mt-0.5 opacity-50">{user.whatsapp || "Non configuré"}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60">
                      <MessageCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">WhatsApp Secondaire</p>
                      {isEditingProfile ? (
                         <input 
                            type="tel"
                            placeholder="Nouveau numéro"
                            className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold" 
                            value={editedSecondaryWhatsapp} 
                            onChange={(e) => setEditedSecondaryWhatsapp(e.target.value)} 
                         />
                      ) : (
                         <p className="text-sm font-bold text-white mt-0.5">{user.secondaryWhatsapp || "Non renseigné"}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60">
                      <Globe className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Email de Réception</p>
                      {isEditingProfile ? (
                         <input 
                            type="email" 
                            className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold" 
                            value={editedEmail} 
                            onChange={(e) => setEditedEmail(e.target.value)} 
                         />
                      ) : (
                         <p className="text-sm font-bold text-white mt-0.5">{user.email || "Non renseigné"}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
                    <div>
                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Genre</p>
                      {isEditingProfile ? (
                        <select 
                          className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold capitalize"
                          value={editedGender}
                          onChange={(e) => setEditedGender(e.target.value as any)}
                        >
                          <option value="homme">Homme</option>
                          <option value="femme">Femme</option>
                          <option value="autre">Autre</option>
                        </select>
                      ) : (
                        <p className="text-xs font-bold text-white mt-0.5 capitalize">{user.gender || "Non spécifié"}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Tranche d'Âge</p>
                      {isEditingProfile ? (
                        <select 
                          className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold"
                          value={editedAge}
                          onChange={(e) => setEditedAge(e.target.value)}
                        >
                          <option value="14-17">14-17 ans</option>
                          <option value="18-24">18-24 ans</option>
                          <option value="25-34">25-34 ans</option>
                          <option value="35-44">35-44 ans</option>
                          <option value="45-54">45-54 ans</option>
                          <option value="55+">55+ ans</option>
                        </select>
                      ) : (
                        <p className="text-xs font-bold text-white mt-0.5">{user.age || "Non spécifié"} {user.age?.includes('ans') ? '' : 'ans'}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Three Strategic Goals Breakdown */}
              <div className="w-full bg-[#0d0d0d] border border-white/5 rounded-3xl p-6 text-left space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Vos Objectifs Profilés</h3>
                  {!isEditingGoals ? (
                    <Button variant="ghost" size="sm" onClick={() => setIsEditingGoals(true)} className="h-6 text-[8px] bg-white/5 hover:bg-brand-gold hover:text-black uppercase tracking-wider font-sans">Modifier</Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => {
                        setIsEditingGoals(false);
                        const updatedUser = { 
                          ...user, 
                          goals: editedGoals 
                        };
                        if (onUpdateUser) onUpdateUser(updatedUser);
                        toast.success("Objectifs mis à jour");
                    }} className="h-6 text-[8px] bg-brand-gold text-black hover:bg-white uppercase tracking-wider font-sans">Enregistrer</Button>
                  )}
                </div>
                {isEditingGoals ? (
                  <motion.div>
                    <div className="space-y-3">
                      {['primary', 'secondary', 'tertiary'].map((key) => {
                        const item = [
                          { key: 'primary', value: editedGoals.primary, label: 'Priorité Principale', badge: 'A +', bg: 'bg-brand-gold/10 border-brand-gold/30', textClass: 'text-brand-gold' },
                          { key: 'secondary', value: editedGoals.secondary, label: 'Priorité Secondaire', badge: 'B', bg: 'bg-white/5 border-white/5', textClass: 'text-white/40' },
                          { key: 'tertiary', value: editedGoals.tertiary, label: 'Priorité Tertiaire', badge: 'C', bg: 'bg-white/5 border-white/5', textClass: 'text-white/40' }
                        ].find(o => o.key === key)!;

                        const allOptions = [
                          { value: 'musculation', label: 'Musculation' },
                          { value: 'perte de poids', label: 'Perte de poids' },
                          { value: 'remise en forme', label: 'Remise en forme' },
                          { value: 'mobilité & pilate', label: 'Mobilité & Pilate' },
                          { value: 'cours collectifs', label: 'Cours Collectifs' },
                          { value: 'cardio', label: 'Cardio' },
                          { value: 'récupération', label: 'Récupération' },
                          { value: 'autres', label: 'Autres' }
                        ];
                        const otherKeys = ['primary', 'secondary', 'tertiary'].filter(k => k !== item.key);
                        const occupiedValues = otherKeys.map(k => editedGoals[k as 'primary'|'secondary'|'tertiary']);
                        const filteredOptions = allOptions.filter(opt => !occupiedValues.includes(opt.value));

                        return (
                          <div key={item.key} className={`flex justify-between items-center p-3 rounded-lg border ${item.bg}`}>
                            <div className="flex-1 mr-4 text-left">
                              <span className={`text-[7px] uppercase tracking-[0.2em] font-black ${item.textClass}`}>{item.label}</span>
                              <select 
                                className="bg-transparent font-bold flex-1 text-xs text-white w-full mt-1 focus:outline-none capitalize cursor-pointer font-sans"
                                value={item.value}
                                onChange={(e) => setEditedGoals({ ...editedGoals, [item.key]: e.target.value as any })}
                              >
                                {filteredOptions.map(opt => (
                                  <option key={opt.value} value={opt.value} className="bg-black text-white">
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center gap-3">
                               <Badge variant={item.key === 'primary' ? "default" : "outline"} className={item.key === 'primary' ? "bg-brand-gold text-black uppercase font-black text-[8px] tracking-widest shrink-0 font-sans" : "border-white/10 text-white/60 text-[8px] uppercase tracking-widest font-bold shrink-0 font-sans"}>
                                 {item.badge}
                               </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-brand-gold/20">
                        <div className="flex-1 mr-4">
                          <span className="text-[7px] uppercase tracking-[0.2em] text-brand-gold font-black">Priorité Principale</span>
                          <p className="text-xs font-bold text-white capitalize mt-0.5">{user.goals.primary}</p>
                        </div>
                        <div className="flex items-center gap-2">
                           <Button variant="ghost" size="sm" onClick={() => setSelectedGoalGallery(user.goals.primary)} className="h-6 w-6 p-0 rounded-full bg-brand-gold/10 hover:bg-brand-gold hover:text-black text-brand-gold border border-brand-gold/30">
                             <Camera className="w-3 h-3" />
                           </Button>
                           <Badge className="bg-brand-gold text-black uppercase font-black text-[8px] tracking-widest shrink-0">A +</Badge>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex-1 mr-4">
                          <span className="text-[7px] uppercase tracking-[0.2em] text-white/40 font-bold">Priorité Secondaire</span>
                          <p className="text-xs font-bold text-white opacity-90 capitalize mt-0.5">{user.goals.secondary}</p>
                        </div>
                        <div className="flex items-center gap-2">
                           <Button variant="ghost" size="sm" onClick={() => setSelectedGoalGallery(user.goals.secondary)} className="h-6 w-6 p-0 rounded-full bg-white/5 hover:bg-brand-gold hover:text-black text-white/40 border border-white/10">
                             <Camera className="w-3 h-3" />
                           </Button>
                           <Badge variant="outline" className="border-white/10 text-white/60 text-[8px] uppercase tracking-widest font-bold shrink-0">B</Badge>
                        </div>
                      </div>

                      <div className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex-1 mr-4">
                          <span className="text-[7px] uppercase tracking-[0.2em] text-white/40 font-bold">Priorité Tertiaire</span>
                          <p className="text-xs font-bold text-white opacity-85 capitalize mt-0.5">{user.goals.tertiary}</p>
                        </div>
                        <div className="flex items-center gap-2">
                           <Button variant="ghost" size="sm" onClick={() => setSelectedGoalGallery(user.goals.tertiary)} className="h-6 w-6 p-0 rounded-full bg-white/5 hover:bg-brand-gold hover:text-black text-white/40 border border-white/10">
                             <Camera className="w-3 h-3" />
                           </Button>
                           <Badge variant="outline" className="border-white/10 text-white/60 text-[8px] uppercase tracking-widest font-bold shrink-0">C</Badge>
                        </div>
                      </div>
                    </div>
                  )}
              </div>

              {/* Strategic Next Phases Info Block - Removed for Phase 1 */}

              <div className="flex gap-4 w-full pt-4">
                <Button onClick={onLogout} variant="ghost" className="flex-1 text-red-400 hover:text-red-500 hover:bg-red-500/10 text-xs font-bold uppercase tracking-widest rounded-xl h-12">
                  <LogOut className="w-4 h-4 mr-2" /> Deconnexion
                </Button>
                <Button onClick={() => setActiveTab('home')} className="flex-1 bg-brand-gold text-black hover:bg-white text-xs font-black uppercase tracking-widest rounded-xl h-12">
                  Retour Dashboard
                </Button>
              </div>
            </motion.section>
          )}

          
          {/* ONOA QR Code Scan & Control Scanner Module for Staff (Admin, Manager, Support, Dev) */}
          {activeTab === 'scanner' && isStaff && (
            <div className="w-full max-w-4xl mx-auto px-4">
              {/* Horizontal Tabs to switch between Terminal and Scanner */}
              <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/5 mb-6">
                <button
                  onClick={() => setActiveScannerView('terminal')}
                  className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeScannerView === 'terminal' ? 'bg-brand-gold text-black shadow-[0_0_20px_rgba(199,162,124,0.3)]' : 'text-white/40 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  Terminal WhatsApp
                </button>
                <button
                  onClick={() => setActiveScannerView('scanner')}
                  className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeScannerView === 'scanner' ? 'bg-brand-gold text-black shadow-[0_0_20px_rgba(199,162,124,0.3)]' : 'text-white/40 hover:text-white'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  Scanner & Valider
                </button>
              </div>

              {activeScannerView === 'terminal' ? (
                <div className="w-full">
                  <WhatsAppTerminal user={user} />
                </div>
              ) : (
                <div className="w-full space-y-6">
                  <Card className="bg-brand-dark-gray/30 border-white/5 rounded-[24px] overflow-hidden glass p-6">
                  <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-4">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-5 h-5 text-brand-gold" />
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-white">Scanner & Validation de Pass</h3>
                        <p className="text-[9px] text-white/40 uppercase tracking-widest">Vérification et déduction en temps réel</p>
                      </div>
                    </div>
                    <div className="group relative">
                      <Info className="w-5 h-5 text-brand-gold/60 hover:text-brand-gold cursor-pointer transition-colors" />
                      <div className="absolute right-0 top-full mt-2 w-64 bg-black border border-brand-gold/30 rounded-xl p-3 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                        <p className="text-[10px] text-white/80 leading-relaxed">
                          Utilisez ce scanner pour lire le QR Code d'un membre (ou saisissez manuellement son UID). Cliquez sur <strong className="text-emerald-400">Déduire 1 Séance</strong> pour valider sa venue.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Mode Selector */}
                  <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/5 mb-6">
                    <button
                      onClick={() => {
                        setActiveScannerTab('manual');
                        stopCamera();
                      }}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        activeScannerTab === 'manual' ? 'bg-brand-gold text-black' : 'text-white/40 hover:text-white'
                      }`}
                    >
                      Saisie Manuelle
                    </button>
                    <button
                      onClick={() => {
                        setActiveScannerTab('camera');
                        startCamera();
                      }}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        activeScannerTab === 'camera' ? 'bg-brand-gold text-black' : 'text-white/40 hover:text-white'
                      }`}
                    >
                      Caméra Temps Réel
                    </button>
                  </div>

                  {/* Scanner Content */}
                  <div className="space-y-6">
                    {activeScannerTab === 'camera' ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="relative w-full max-w-[280px] aspect-square bg-black rounded-2xl overflow-hidden border border-brand-gold/30 shadow-2xl flex items-center justify-center">
                          {cameraActive ? (
                            <>
                              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                              {/* Overlay Laser Scan Effect */}
                              <div className="absolute inset-x-0 h-0.5 bg-red-500 shadow-[0_0_10px_#ef4444]" style={{
                                animation: 'scan 2s linear infinite'
                              }} />
                              <style>{`
                                @keyframes scan {
                                  0%, 100% { top: 0%; }
                                  50% { top: 100%; }
                                }
                              `}</style>
                            </>
                          ) : (
                            <div className="text-center p-6 space-y-3">
                              <Loader2 className="w-8 h-8 text-brand-gold animate-spin mx-auto" />
                              <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Initialisation caméra...</p>
                            </div>
                          )}
                        </div>

                        {/* Scanner simulator options for testing */}
                        <div className="w-full space-y-2 border-t border-white/5 pt-4">
                          <Label className="text-[9px] uppercase tracking-widest text-white/40 font-bold ml-1">Détecter un client (Simulation)</Label>
                          <select
                            onChange={(e) => {
                              if (e.target.value) {
                                handleScanCard(e.target.value);
                              }
                            }}
                            className="w-full h-11 bg-black/60 border border-white/10 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-brand-gold"
                          >
                            <option value="">-- Choisir un client à simuler --</option>
                            {allCards.map(c => (
                              <option key={c.id} value={c.id} className="bg-brand-dark-gray text-white">
                                {c.clientName} ({c.id.slice(-6)}) - {c.status === 'active' ? 'Actif' : 'Épuisé'}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-[9px] uppercase tracking-widest text-white/40 font-bold ml-1">Numéro de carte / UID du pass</Label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="ex: ONOA-CARD-0172501137"
                              value={manualCardId}
                              onChange={(e) => setManualCardId(e.target.value)}
                              className="flex-1 h-11 bg-black/60 border border-white/10 rounded-xl px-4 text-xs text-white focus:outline-none focus:border-brand-gold font-mono"
                            />
                            <Button 
                              onClick={() => handleScanCard(manualCardId)}
                              className="h-11 px-6 bg-brand-gold hover:bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl"
                            >
                              Valider
                            </Button>
                          </div>
                        </div>

                        {/* Select from list in manual mode */}
                        <div className="space-y-2 border-t border-white/5 pt-4">
                          <Label className="text-[9px] uppercase tracking-widest text-white/40 font-bold ml-1">Ou sélectionner dans la liste</Label>
                          <select
                            onChange={(e) => {
                              if (e.target.value) {
                                setManualCardId(e.target.value);
                                handleScanCard(e.target.value);
                              }
                            }}
                            className="w-full h-11 bg-black/60 border border-white/10 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-brand-gold"
                          >
                            <option value="">-- Choisir un pass existant --</option>
                            {allCards.map(c => (
                              <option key={c.id} value={c.id} className="bg-brand-dark-gray text-white">
                                {c.clientName} ({c.id}) - {c.status === 'active' ? 'Actif' : 'Épuisé'}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Scan Result Feedback Panel */}
                    {scannedCardId && (
                      <div className="border-t border-white/5 pt-4 space-y-4">
                        <div className="text-[10px] uppercase tracking-widest text-brand-gold font-black">Résultat de l'analyse</div>

                        {scanMessage.text && (
                          <div className={`p-4 rounded-xl text-xs font-bold border ${
                            scanMessage.type === 'success' 
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                              : 'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}>
                            {scanMessage.text}
                          </div>
                        )}

                        {scannedPassInfo && (
                          <div className="bg-black/40 border border-white/5 p-4 rounded-2xl space-y-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="text-xs font-bold text-white">{scannedPassInfo.client_name}</h4>
                                <p className="text-[9px] text-white/40 font-mono mt-0.5">+{scannedPassInfo.whatsapp}</p>
                              </div>
                              <Badge className={
                                scannedPassInfo.status === 'active' 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase font-black text-[8px] py-1' 
                                  : 'bg-red-500/10 text-red-400 border border-red-500/20 uppercase font-black text-[8px] py-1'
                              }>
                                {scannedPassInfo.status === 'active' ? 'Pass Actif' : 'Consommé'}
                              </Badge>
                            </div>

                            <div className="text-[10px] space-y-1 text-white/70">
                              <div><span className="opacity-40 uppercase font-bold text-[8px]">Type :</span> {scannedPassInfo.card_name}</div>
                              <div><span className="opacity-40 uppercase font-bold text-[8px]">Enregistré :</span> {scannedPassInfo.registered_date}</div>
                              <div><span className="opacity-40 uppercase font-bold text-[8px]">Expiration :</span> {scannedPassInfo.expiry_date}</div>
                              {scannedPassInfo.consumed_at && (
                                <div><span className="opacity-40 uppercase font-bold text-[8px] text-red-400">Consommé le :</span> {scannedPassInfo.consumed_at}</div>
                              )}
                              <div className="text-[9px] text-white/30 font-mono pt-1">UID: {scannedPassInfo.id}</div>
                            </div>

                            {/* Consumption Action Button */}
                            {scannedPassInfo.status === 'active' && (
                              <Button
                                disabled={consumeLoading}
                                onClick={() => handleConsumePass(scannedPassInfo.id)}
                                className="w-full h-12 mt-2 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs rounded-xl shadow-lg flex items-center justify-center gap-2"
                              >
                                {consumeLoading ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )}
                                Déduire 1 Séance
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

              
          {activeTab === 'clients' && isStaff && (
            <motion.section 
              initial="hidden" animate="show"
              className="space-y-6 flex flex-col items-center justify-center py-10"
            >
              <ClientsManager />
            </motion.section>
          )}

          {activeTab === 'cms' && isStaff && (
            <motion.section initial="hidden" animate="show" className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <Layout className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">GESTION DES CONTENUS (CMS)</h2>
              </div>
              <SiteCustomizer userRole={user.role} siteContent={siteContent} userFullName={user.fullName} />
            </motion.section>
          )}

          {activeTab === 'config' && isStaff && (
            user.role === 'support' ? (
              <motion.section 
                initial="hidden" animate="show" variants={containerVariants}
                className="space-y-8 flex flex-col items-center justify-center py-6 text-center max-w-lg mx-auto"
              >
                {/* Profile Avatar & Title */}
                <div className="flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-brand-gold to-yellow-600 flex items-center justify-center shadow-[0_0_50px_rgba(199,162,124,0.3)] border-2 border-brand-gold relative group overflow-hidden">
                    <div className="absolute inset-0 bg-black/15 group-hover:bg-transparent transition-colors" />
                    <User className="w-12 h-12 text-black relative z-10" />
                    <div className="absolute bottom-0 inset-x-0 bg-black/60 py-1 text-[8px] uppercase tracking-widest text-brand-gold font-bold">
                      ID: {user.whatsapp ? user.whatsapp.slice(-4) : "ONOA"}
                    </div>
                  </div>
                  <h2 className="text-2xl font-black uppercase tracking-widest text-white mt-4">{user.fullName}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className="bg-brand-gold/10 text-brand-gold border border-brand-gold/30 font-black text-[9px] uppercase tracking-[0.2em] px-3 py-1">
                      {getRoleLabel(user.role)}
                    </Badge>
                  </div>
                </div>

                {/* Coordinates Section */}
                <div className="w-full bg-[#0d0d0d] border border-white/5 rounded-3xl p-6 text-left space-y-4 shadow-xl">
                  <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold font-bold">Coordonnées personnelles</h3>
                    {!isEditingProfile ? (
                      <Button variant="ghost" size="sm" onClick={() => setIsEditingProfile(true)} className="h-6 text-[8px] bg-white/5 hover:bg-brand-gold hover:text-black uppercase tracking-wider">Modifier</Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => {
                          setIsEditingProfile(false);
                          const updatedUser = { 
                            ...user, 
                            email: editedEmail, 
                            secondaryWhatsapp: editedSecondaryWhatsapp, 
                            gender: editedGender as any, 
                            age: editedAge 
                          };
                          if (onUpdateUser) onUpdateUser(updatedUser);
                          toast.success("Profil mis à jour");
                      }} className="h-6 text-[8px] bg-brand-gold text-black hover:bg-white uppercase tracking-wider">Enregistrer</Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center text-brand-gold">
                        <MessageCircle className="w-4 h-4 text-[#25D366]" />
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Contact WhatsApp</p>
                        <p className="text-sm font-black text-white mt-0.5 opacity-50">{user.whatsapp || "Non configuré"}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60">
                        <MessageCircle className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">WhatsApp Secondaire</p>
                        {isEditingProfile ? (
                           <input 
                              type="tel"
                              className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold" 
                              value={editedSecondaryWhatsapp} 
                              onChange={(e) => setEditedSecondaryWhatsapp(e.target.value)} 
                           />
                        ) : (
                           <p className="text-sm font-bold text-white mt-0.5">{user.secondaryWhatsapp || "Non renseigné"}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60">
                        <User className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Email</p>
                        {isEditingProfile ? (
                           <input 
                              type="email"
                              className="bg-black border border-brand-gold/50 rounded-lg text-sm text-white px-3 py-1 w-full mt-1 focus:outline-none focus:border-brand-gold" 
                              value={editedEmail} 
                              onChange={(e) => setEditedEmail(e.target.value)} 
                           />
                        ) : (
                           <p className="text-sm font-bold text-white mt-0.5">{user.email || "Non renseigné"}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.section>
            ) : (
              <motion.section initial="hidden" animate="show" className="space-y-6">
                {isAdmin ? (
                  <div className="w-full">
                    <AdminPanel config={config} onUpdate={onUpdateConfig} />
                  </div>
                ) : null}
              </motion.section>
            )
          )}


        </div>
      </div>

      {/* Navigation Dock */}
      <div className="fixed bottom-8 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
        <nav className="glass py-4 px-8 sm:px-10 rounded-[100px] flex items-center gap-8 sm:gap-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 ring-1 ring-white/10 pointer-events-auto">
          {!isStaff ? (
            <>
             <button 
               onClick={() => { setActiveTab('home'); scrollToTop(); }}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'home' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <TrendingUp className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Dash</span>
             </button>
             <button 
               onClick={() => setActiveTab('planning')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'planning' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <Calendar className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Plan</span>
             </button>
             <button 
               onClick={() => setActiveTab('goals')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'goals' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <Target className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Focus</span>
             </button>
             <button 
               onClick={() => setActiveTab('profile')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'profile' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <User className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Moi</span>
             </button>
            </>
          ) : (
            <>
             <button 
               onClick={() => setActiveTab('scanner')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'scanner' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <QrCode className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Scanner</span>
             </button>
             <button 
               onClick={() => setActiveTab('clients')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'clients' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <Users className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Clients</span>
             </button>
             {user.role !== 'support' && (
               <button 
                 onClick={() => setActiveTab('cms')}
                 className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'cms' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
               >
                <Layout className="w-6 h-6" />
                <span className="text-[8px] uppercase font-black tracking-widest">Contenus</span>
               </button>
             )}
             <button 
               onClick={() => setActiveTab('config')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'config' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <Settings className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Config</span>
             </button>
            </>
          )}
        </nav>
      </div>

      {/* Client QR Code Modal */}
      <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
        <DialogContent showCloseButton={false} className="w-[90vw] h-[90vw] max-w-[500px] max-h-[500px] p-0 bg-white border-0 rounded-[28px] overflow-hidden z-[500] shadow-[0_0_100px_rgba(255,255,255,0.2)] flex items-center justify-center">
          <div className="absolute top-4 right-4 z-[110]">
            <Button variant="secondary" size="icon" onClick={() => setShowQRModal(false)} className="rounded-full bg-black/5 text-black border border-black/10 hover:bg-black/10 w-10 h-10 active:scale-90 transition-all">
               <X className="w-5 h-5 text-black" />
            </Button>
          </div>

          <div className="w-full h-full flex flex-col items-center justify-between p-8 sm:p-12 relative">
            <div className="w-full flex justify-center items-center h-[15%]">
              <img src={config.logoUrl || undefined} alt="ONOA Logo" className="h-8 sm:h-12 object-contain brightness-0 opacity-80" />
            </div>
            
            <div className="flex-1 flex w-full items-center justify-center p-2">
              <div className="w-full h-full flex items-center justify-center">
                <QRCodeCanvas 
                  value={user.whatsapp ? `ONOA-CARD-${user.whatsapp}` : "ONOA-CARD-MOCK"} 
                  size={400}
                  style={{ width: '100%', height: '100%', maxWidth: '300px', maxHeight: '300px' }}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="Q"
                  includeMargin={false}
                />
              </div>
            </div>
            
            <div className="text-center shrink-0 w-full h-[20%] flex flex-col justify-end">
               <p className="text-black font-black uppercase tracking-widest text-lg sm:text-xl">{user.fullName}</p>
               <p className="text-black/40 text-[10px] sm:text-xs uppercase tracking-[0.3em] font-bold mt-1">
                 MEMBRE ÉLITE • ID: {user.whatsapp}
               </p>
               {getMyCard()?.status === 'consumed' && (
                 <div className="mt-4 flex justify-center">
                   <span className="inline-block text-[10px] text-red-500 font-extrabold uppercase tracking-widest border border-red-500/20 bg-red-500/10 rounded px-4 py-1">
                     DÉJÀ UTILISÉ
                   </span>
                 </div>
               )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gallery Modal (Left Sheet) */}
      <Sheet open={!!selectedGoalGallery} onOpenChange={(open) => !open && setSelectedGoalGallery(null)}>
        <SheetContent side="left" className="bg-[#0A0A0A] border-r border-white/10 backdrop-blur-xl z-[200] max-w-sm sm:max-w-md p-0 flex flex-col h-full shadow-[10px_0_40px_rgba(0,0,0,0.8)] overflow-hidden">
          <SheetHeader className="p-6 border-b border-white/5 shrink-0 bg-black/50">
            <SheetTitle className="text-white text-left font-black uppercase tracking-widest text-lg md:text-xl flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center border border-brand-gold/20 shrink-0">
                 <Camera className="w-5 h-5 text-brand-gold" />
              </span>
              <span className="leading-tight">
                 <span className="block text-[10px] text-brand-gold uppercase tracking-[0.3em] font-bold">Galerie ONOA</span>
                 {selectedGoalGallery}
              </span>
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-white/10">
            <div>
              <h4 className="text-[10px] uppercase font-bold tracking-widest text-brand-gold mb-3 flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-brand-gold" />
                Vos Coachs Référents
              </h4>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {(() => {
                  const goalToCoaches: Record<string, string[]> = {
                    'musculation': ['JAMES', 'ABOU', 'JEMES'],
                    'cardio': ['KARIM', 'SERGIUS'],
                    'cours collectifs': ['KILIANE', 'SERGIUS', 'KARIM'],
                    'perte de poids': ['JAMES', 'ABOU', 'JEMES'],
                    'remise en forme': ['KILIANE', 'JAMES'],
                    'mobilité & pilate': ['KILIANE', 'SERGIUS'],
                    'récupération': ['SERGIUS'],
                    'autres': ['KARIM', 'SERGIUS']
                  };
                  const names = goalToCoaches[selectedGoalGallery || ''] || [];
                  const matchedCoaches = COACHES.filter(c => names.includes(c.name.toUpperCase()));
                  
                  if (matchedCoaches.length === 0) return <span className="text-[10px] text-white/30 uppercase tracking-widest font-bold">Aucun coach assigné</span>;
                  
                  return matchedCoaches.map((coach, i) => (
                    <button key={i} onClick={() => setSelectedCoachId(coach.id)} className="flex items-center gap-3 pr-4 p-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-brand-gold/10 hover:border-brand-gold/30 hover:shadow-lg transition-all active:scale-95 group shrink-0">
                      <img src={coach.avatar} alt={coach.name} className="w-8 h-8 rounded-full border border-white/10 object-cover group-hover:border-brand-gold/50 transition-colors" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-white group-hover:text-brand-gold transition-colors">{coach.name}</span>
                    </button>
                  ));
                })()}
              </div>
            </div>

            <div className="flex flex-col gap-4 pt-4 border-t border-white/5">
              {(() => {
                const galleryImgs = config.goalGalleries?.[selectedGoalGallery as string] || [];
                if (galleryImgs.length === 0) {
                  return (
                    <div className="py-12 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-2xl opacity-50">
                      <Camera className="w-8 h-8 text-white mb-2" />
                      <span className="text-xs font-bold uppercase tracking-widest text-white/50">Aucune image disponible</span>
                    </div>
                  );
                }

                // Afficher au max 2 images selon les directives (si non carrousel),
                // mais puisque c'est un album carrousel, on n'affiche que la "page principale"
                const currentImg = galleryImgs[albumIndex % galleryImgs.length];

                return (
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 shadow-2xl group w-full cursor-pointer" onClick={() => setShowImageModal(currentImg)}>
                     <div className="absolute inset-0 bg-brand-gold/20 mix-blend-overlay opacity-0 group-hover:opacity-100 transition-opacity z-10" />
                     <img 
                        key={currentImg}
                        src={currentImg} 
                        alt={`${selectedGoalGallery}`} 
                        className="w-full h-full object-cover transition-transform duration-700" 
                     />
                     
                     {/* Arrows */}
                     {galleryImgs.length > 1 && (
                       <>
                         <button 
                           onClick={(e) => { e.stopPropagation(); setAlbumIndex((prev) => (prev > 0 ? prev - 1 : galleryImgs.length - 1)); }}
                           className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 z-20"
                         >
                           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                         </button>
                         <button 
                           onClick={(e) => { e.stopPropagation(); setAlbumIndex((prev) => (prev + 1) % galleryImgs.length); }}
                           className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 border border-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 z-20"
                         >
                           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                         </button>
                       </>
                     )}
                     
                     {/* Indicator */}
                     {galleryImgs.length > 1 && (
                       <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 z-20">
                         {galleryImgs.map((_, i) => (
                           <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === albumIndex % galleryImgs.length ? 'bg-brand-gold' : 'bg-white/30'}`} />
                         ))}
                       </div>
                     )}
                  </div>
                );
              })()}
            </div>

            <div className="space-y-4 pt-4 border-t border-white/5">
              <p className="text-sm text-white/80 font-bold uppercase tracking-wider leading-relaxed border-l-2 border-brand-gold pl-3">
                 Explorez l'univers ONOA dédié à votre objectif : <span className="text-brand-gold">{selectedGoalGallery}</span>.
              </p>
              <div className="text-xs text-white/50 leading-relaxed space-y-4">
                <p>
                  Dans notre oasis de bien-être, chaque détail est pensé pour sublimer votre expérience. Notre approche repose sur un accompagnement premium où l'excellence sportive rencontre le confort d'un espace exclusif. Nos coachs experts conçoivent pour vous une progression sculptée sur mesure.
                </p>
                <p>
                  Nous croyons fermement que la transformation physique et mentale s'obtient par la régularité, encadrée par une méthodologie précise. C'est pourquoi nos espaces sont équipés des dernières technologies, offrant un environnement respirant, calme et stimulant à la fois.
                </p>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Decorative BG Blurs */}
      <div className="absolute top-[30%] left-[-20%] w-[350px] h-[350px] bg-brand-gold/5 blur-[120px] rounded-full -z-0 pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-20%] w-[400px] h-[400px] bg-brand-gold/5 blur-[150px] rounded-full -z-0 pointer-events-none" />

      {/* Social Network Modal */}
      <Sheet open={showSocialModal} onOpenChange={setShowSocialModal}>
        <SheetContent side="bottom" className="bg-[#0A0A0A] border-t border-brand-gold/20 rounded-t-3xl !max-h-[85vh] sm:!max-h-[60vh] flex flex-col p-6 overflow-y-auto mx-auto max-w-md w-full z-[1005]">
           <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-6 shrink-0" />
           <SheetHeader className="p-0 shrink-0">
             <SheetTitle className="text-xl font-black text-brand-gold mb-4 text-center font-sans uppercase tracking-widest">Rejoignez-nous</SheetTitle>
           </SheetHeader>
           <div className="flex flex-col gap-4 max-w-sm mx-auto w-full">
              <Button onClick={() => window.open('https://www.instagram.com/onoa_fitness/', '_blank')} variant="outline" className="h-14 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 justify-start px-6 gap-4 font-sans text-white">
                 <Instagram className="w-6 h-6 text-[#E1306C]" />
                 <span className="font-bold">Instagram</span>
              </Button>
              <Button onClick={() => window.open('https://wa.me/2250172501137', '_blank')} variant="outline" className="h-14 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 justify-start px-6 gap-4 font-sans text-white">
                 <MessageCircle className="w-6 h-6 text-[#25D366]" />
                 <span className="font-bold">WhatsApp</span>
              </Button>
              <Button onClick={() => toast.info('TikTok ONOA bientôt disponible !')} variant="outline" className="h-14 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 justify-start px-6 gap-4 font-sans text-white">
                 <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M19.589 6.686a4.793 4.793 0 01-3.77-4.245V2h-3.445v13.674c0 1.93-1.6 3.5-3.53 3.5-1.929 0-3.5-1.57-3.5-3.5s1.571-3.5 3.5-3.5a3.468 3.468 0 012.355.932V8.903a7.126 7.126 0 00-2.355-.386c-3.923 0-7.118 3.238-7.118 7.234 0 3.996 3.195 7.234 7.118 7.234 3.923 0 7.118-3.238 7.118-7.234V8.375c1.696 1.48 3.86 2.378 6.22 2.378v-3.415a7.35 7.35 0 01-2.593-.652z"/></svg>
                 <span className="font-bold">TikTok</span>
              </Button>
              <Button onClick={() => toast.info('Snapchat ONOA bientôt disponible !')} variant="outline" className="h-14 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 justify-start px-6 gap-4 font-sans text-white">
                 <svg className="w-6 h-6 text-[#FFFC00]" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12.128 2.022C8.619 2.008 5.76.711 5.76.711a13.344 13.344 0 005.158 3.446c-.506.26-1.559.516-2.502.516-1.583 0-2.906-.801-2.906-.801s3.38 1.905 6.065 1.545c-2.37.525-4.498 2.502-4.482 4.96.012 1.986 1.343 3.636 3.016 4.332-1.288-.309-2.541-.837-2.541-.837s2.32 1.411 4.502 1.428v.006c-1.637.289-3.268-.073-4.32-.423 0 0 .584 1.3 2.146 1.942.666.273 1.458.374 2.14.374 1.83 0 3.737-.738 5.378-2.023.753.86 2.155 1.764 4.095 1.764 1.722 0 3.19-.773 3.19-.773a10.985 10.985 0 01-3.69-1.246c1.554-.51 2.378-1.517 2.378-1.517-1.12.505-2.224.773-3.056.773h-.002c1.782-.016 3.826-1.156 3.826-1.156s-.897.432-2.383.694c1.199-1.077 1.815-2.825 1.802-4.593-.016-2.34-1.954-4.223-4.148-4.708 2.541.258 5.679-1.391 5.679-1.391s-1.895 1.254-4.004 1.096c-.958-.071-1.906-.55-2.23-1.01-1.21-1.745-3.376-2.856-5.83-2.856z"/></svg>
                 <span className="font-bold">Snapchat</span>
              </Button>
           </div>
        </SheetContent>
      </Sheet>

      {/* Tour Selection Modal */}
      <Sheet open={showTourModal} onOpenChange={setShowTourModal}>
        <SheetContent side="bottom" className="bg-[#0A0A0A] border-t border-brand-gold/20 rounded-t-3xl !max-h-[80vh] sm:!max-h-[50vh] flex flex-col p-6 overflow-y-auto mx-auto max-w-md w-full z-[1005]">
           <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-6 shrink-0" />
           <SheetHeader className="p-0 shrink-0">
             <SheetTitle className="text-xl font-black text-brand-gold mb-4 text-center font-sans uppercase tracking-[0.2em]">Visites Virtuelles</SheetTitle>
           </SheetHeader>
           <div className="flex flex-col gap-4 max-w-sm mx-auto w-full">
              <Button onClick={() => {
                setShowTourModal(false);
                if (config.virtualTourUrl) window.open(config.virtualTourUrl, '_blank');
                else toast.error("Visite virtuelle Fitness non configurée.");
              }} variant="outline" className="h-16 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 px-6 justify-between font-sans text-white">
                 <div className="flex items-center gap-4">
                   <Target className="w-6 h-6 text-brand-gold" />
                   <span className="font-bold text-lg">Espace Fitness</span>
                 </div>
                 <ChevronRight className="w-5 h-5 opacity-50" />
              </Button>
              <Button onClick={() => {
                setShowTourModal(false);
                if (config.virtualTourUrlSpa) window.open(config.virtualTourUrlSpa, '_blank');
                else toast.error("Visite virtuelle Spa non configurée.");
              }} variant="outline" className="h-16 bg-white/5 border-white/10 hover:border-brand-gold hover:bg-brand-gold/10 px-6 justify-between font-sans text-white">
                 <div className="flex items-center gap-4">
                   <Zap className="w-6 h-6 text-brand-gold" />
                   <span className="font-bold text-lg">Espace Spa</span>
                 </div>
                 <ChevronRight className="w-5 h-5 opacity-50" />
              </Button>
           </div>
        </SheetContent>
      </Sheet>

      {/* View All Experiences Sheet */}
      <Sheet open={showAllExperiences} onOpenChange={setShowAllExperiences}>
        <SheetContent side="bottom" className="bg-[#0A0A0A] border-t border-brand-gold/20 rounded-t-3xl !h-[85vh] !max-h-[85vh] flex flex-col p-0 overflow-hidden mx-auto max-w-lg w-full z-[1001]">
           <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mt-4 mb-2 shrink-0" />
           <SheetHeader className="p-4 border-b border-white/10 shrink-0">
             <SheetTitle className="text-xl font-black text-brand-gold uppercase tracking-widest text-center font-sans">Toutes les expériences</SheetTitle>
           </SheetHeader>
           <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 text-left">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {DASHBOARD_ITEMS.map((item) => {
                   const Icon = ICON_MAP[item.icon];
                   return (
                     <Card 
                       key={item.id}
                       onClick={() => {
                         setShowAllExperiences(false);
                         if (item.id === 'planning' || item.id === 'programs') setActiveTab('planning');
                         else if (item.id === 'promos') toast.info("Bientôt : Liste de vos coupons");
                         else if (item.id === 'events') toast.info("Bientôt : Agenda des soirées ONOA");
                         else if (item.id === 'social' || item.id === 'instagram') setShowSocialModal(true);
                         else if (item.id === 'whatsapp') window.open('https://wa.me/2250172501137', '_blank');
                         else if (item.id === 'website') window.open('https://onoa.fitness', '_blank');
                         else if (item.id === 'tour') setShowTourModal(true);
                       }}
                       className="bg-[#111111] border border-white/10 rounded-[32px] hover:border-brand-gold shadow-xl transition-all cursor-pointer group"
                     >
                        <CardHeader className="p-6 space-y-4">
                          <div className="w-10 h-10 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 shadow-lg">
                            {Icon && <Icon className="w-5 h-5 text-brand-gold" />}
                          </div>
                          <div>
                            <CardTitle className="text-sm font-black text-white leading-tight uppercase tracking-tight">{item.title}</CardTitle>
                            <CardDescription className="text-[9px] opacity-40 leading-relaxed font-medium mt-1">{item.description}</CardDescription>
                          </div>
                        </CardHeader>
                     </Card>
                   );
                })}
              </div>
           </div>
        </SheetContent>
      </Sheet>

      {/* FAQ Modal */}
      <Dialog open={showFAQModal} onOpenChange={setShowFAQModal}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl bg-brand-dark-gray border-brand-border text-white z-[500] max-h-[85vh] overflow-y-auto">
          <DialogTitle className="text-xl font-black text-brand-gold uppercase tracking-widest flex items-center gap-2 mb-4">
            <ClipboardList className="w-6 h-6" />
            Base de Connaissances
          </DialogTitle>
          <div className="space-y-6">
            <div className="bg-black/30 p-4 rounded-xl border border-white/5">
              <h4 className="text-sm font-bold text-brand-gold mb-2 uppercase tracking-wider">Erreur Inscription (ID manquant)</h4>
              <p className="text-xs text-white/70 leading-relaxed mb-3">Si un client ne peut pas s'inscrire, c'est généralement lié à une erreur de clé primaire sur `profiles` dans Supabase.</p>
              <div className="bg-black p-3 rounded-lg border border-white/10 font-mono text-[10px] text-green-400">
                Solution: Vérifiez que la migration 20260608170000_fix_profiles_id_and_passes.sql a bien été appliquée sur le serveur.
              </div>
            </div>
            <div className="bg-black/30 p-4 rounded-xl border border-white/5">
              <h4 className="text-sm font-bold text-brand-gold mb-2 uppercase tracking-wider">Erreur Synchronisation Pass</h4>
              <p className="text-xs text-white/70 leading-relaxed mb-3">Le QR code est scanné mais ne se met pas à jour en direct côté client.</p>
              <div className="bg-black p-3 rounded-lg border border-white/10 font-mono text-[10px] text-green-400">
                Solution: Vérifiez la connexion Internet. Le Realtime Supabase nécessite des WebSockets actifs. Rafraîchissez la page.
              </div>
            </div>
            <div className="bg-black/30 p-4 rounded-xl border border-white/5">
              <h4 className="text-sm font-bold text-brand-gold mb-2 uppercase tracking-wider">Numéro de Bot Injecté</h4>
              <p className="text-xs text-white/70 leading-relaxed">Les boutons WhatsApp redirigent vers le mauvais numéro.</p>
              <div className="bg-black p-3 rounded-lg border border-white/10 font-mono text-[10px] text-green-400">
                Solution: Allez dans l'onglet Admin, section "Liens & Média", et mettez à jour le Numéro WhatsApp Bot/Contact (ex: 2250101352836).
              </div>
            </div>
          </div>
          <Button onClick={() => setShowFAQModal(false)} className="w-full mt-4 bg-brand-gold hover:bg-white text-black font-black uppercase tracking-widest h-12 rounded-xl transition-all">
            Fermer
          </Button>
        </DialogContent>
      </Dialog>

      {/* Image Viewer Modal */}
      <Dialog open={!!showImageModal} onOpenChange={(open) => !open && setShowImageModal(null)}>
        <DialogContent showCloseButton={false} className="max-w-[95vw] sm:max-w-4xl p-0 bg-transparent border-0 overflow-hidden z-[500] flex items-center justify-center">
          <div className="absolute top-2 right-2 sm:top-4 sm:right-4 z-50">
            <Button variant="secondary" size="icon" onClick={() => setShowImageModal(null)} className="rounded-full bg-black/50 text-white hover:bg-black/80 hover:text-brand-gold w-10 h-10 transition-all border border-white/20 hover:border-brand-gold">
               <X className="w-5 h-5" />
            </Button>
          </div>
          {showImageModal && (
             <img src={showImageModal} alt="Album complet" className="w-full h-auto max-h-[90vh] object-contain rounded-2xl shadow-2xl border border-white/10" />
          )}
        </DialogContent>
      </Dialog>

      {/* Coach Presentation Modal */}
      <Dialog open={!!selectedCoachId} onOpenChange={(open) => !open && setSelectedCoachId(null)}>
        <DialogContent showCloseButton={false} className="max-w-[95vw] h-[90vh] md:h-[80vh] md:max-w-5xl p-0 bg-[#0A0A0A] border border-white/10 overflow-hidden z-[500] flex flex-col rounded-3xl">
          <div className="absolute top-4 right-4 z-[510]">
            <Button variant="secondary" size="icon" onClick={() => setSelectedCoachId(null)} className="rounded-full bg-black/50 text-white hover:bg-black/80 hover:text-brand-gold w-10 h-10 transition-all border border-white/20 backdrop-blur-md">
               <X className="w-5 h-5" />
            </Button>
          </div>
          
          <div className="flex-1 w-full h-full overflow-hidden">
            {COACHES.filter(c => c.id === selectedCoachId).map(coach => (
              <div key={coach.id} className="w-full h-full flex flex-col md:flex-row relative">
                {/* ONOA Watermark for Branding */}
                <div className="absolute top-8 left-8 z-20 opacity-20 pointer-events-none hidden sm:block">
                  <img src={config.logoUrl || undefined} alt="ONOA" className="w-24 object-contain brightness-0 invert" />
                </div>

                {/* Image Side */}
                <div className="relative w-full h-[35vh] md:w-5/12 md:h-full flex-shrink-0">
                  <img src={coach.avatar} alt={coach.name} className="w-full h-full object-cover filter grayscale contrast-110 opacity-80" />
                  <div className="absolute inset-x-0 bottom-0 h-24 md:h-full md:inset-y-0 md:right-0 md:w-32 bg-gradient-to-t md:bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/90 to-transparent" />
                </div>
                
                {/* Content Side */}
                <div className="flex-1 overflow-y-auto no-scrollbar relative w-full h-full z-10 md:w-7/12 bg-[#0A0A0A] md:bg-transparent">
                  <div className="p-6 pt-4 sm:p-10 md:p-16 flex flex-col justify-end md:justify-center min-h-max md:min-h-full pb-24 sm:pb-10">
                    <div className="mt-4 md:mt-0 relative z-10 mb-8 md:mb-12">
                      <h2 className="text-4xl sm:text-6xl md:text-7xl font-black text-white uppercase tracking-tighter leading-none mb-4 md:mb-6 drop-shadow-lg italic">{coach.name}</h2>
                      <p className="text-brand-gold uppercase tracking-[0.3em] font-black text-xs sm:text-sm lg:text-base border-l-2 border-brand-gold pl-4 ml-1">{coach.specialty}</p>
                    </div>
                    
                    {coach.description && (
                      <p className="text-white/60 text-sm md:text-base leading-relaxed max-w-2xl font-medium mb-12">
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
                       <div className="fixed bottom-0 left-0 right-0 p-4 sm:p-0 sm:relative sm:flex sm:flex-row gap-4 pt-8 md:pt-12 border-t border-white/5 sm:mt-12 sm:pb-0 bg-[#0A0A0A]/90 backdrop-blur-lg sm:bg-transparent sm:backdrop-blur-none z-20">
                        <Button 
                          onClick={() => {
                            setSelectedCoachId(null);
                            setActiveTab('planning');
                          }}
                          className="w-full sm:flex-1 bg-[#F4E7D3] hover:bg-white text-black uppercase tracking-[0.2em] font-black rounded-2xl h-14 sm:h-16 text-xs sm:text-sm border border-transparent shadow-lg transition-all flex items-center justify-center gap-3 active:scale-95 mb-3 sm:mb-0"
                        >
                           Voir au Planning
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => window.open(`https://wa.me/2250172501137?text=${encodeURIComponent(`Bonjour, je souhaite réserver une séance avec le coach ${coach.name}`)}`, '_blank')}
                          className="w-full sm:flex-1 bg-transparent border border-brand-gold/50 text-brand-gold hover:bg-brand-gold hover:text-black uppercase tracking-[0.2em] font-black rounded-2xl h-14 sm:h-16 text-xs sm:text-sm transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95"
                        >
                           <MessageCircle className="w-5 h-5 flex-shrink-0" />
                           <span className="truncate">Contacter</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
