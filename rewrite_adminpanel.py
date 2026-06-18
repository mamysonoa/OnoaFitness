import re

content = """import { useState, useEffect } from 'react';
import { AppConfig, MediaItem } from '@/types';
import { QRCodeCanvas } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Image as ImageIcon, Link as LinkIcon, CalendarDays, FileText, Video as VideoIcon, Trash2, Plus, ChevronUp, ChevronDown, QrCode, Smartphone, CheckCircle2, RefreshCw, LogOut, ExternalLink, ShieldCheck, Loader2, MessageCircle, Settings, Layout, UploadCloud } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';

interface AdminPanelProps {
  config: AppConfig;
  onUpdate: (config: AppConfig) => void;
}

const ADMIN_SECTIONS = [
  {
    id: 'system',
    label: 'Système & Sécurité',
    icon: Settings,
    subsections: [
      { id: 'whatsapp', label: 'Connexion WhatsApp', icon: Smartphone }
    ]
  },
  {
    id: 'media',
    label: 'Liens & Médias',
    icon: LinkIcon,
    subsections: [
      { id: 'images', label: 'Images et Logos', icon: ImageIcon },
      { id: 'virtual', label: 'Visites Virtuelles & PDF', icon: LinkIcon }
    ]
  },
  {
    id: 'app',
    label: 'Expérience App',
    icon: Layout,
    subsections: [
      { id: 'modal', label: 'Modal Programme', icon: Layout },
      { id: 'planning', label: 'Planning Hebdomadaire', icon: CalendarDays }
    ]
  },
  {
    id: 'gallery',
    label: 'Galerie Médias',
    icon: VideoIcon,
    subsections: [
      { id: 'manage', label: 'Vidéos & Photos', icon: VideoIcon }
    ]
  }
];

export function AdminPanel({ config, onUpdate }: AdminPanelProps) {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);
  const [scheduleJson, setScheduleJson] = useState(JSON.stringify(config.schedule || [], null, 2));
  const [mediaJson, setMediaJson] = useState(JSON.stringify(config.mediaItems || [], null, 2));

  // Layout states
  const [activeSectionId, setActiveSectionId] = useState('system');
  const [activeSubSectionId, setActiveSubSectionId] = useState('whatsapp');
  const [sidebarsOpen, setSidebarsOpen] = useState(true);

  // Dynamic interactive media state
  const [itemsList, setItemsList] = useState<MediaItem[]>(() => config.mediaItems || []);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<"video" | "photo">("video");
  const [newFormat, setNewFormat] = useState<"16:9" | "9:16" | "1:1">("9:16");
  const [newCategory, setNewCategory] = useState("Social");
  const [newDuration, setNewDuration] = useState("0:30");
  const [newUrl, setNewUrl] = useState("");
  const [showExpertMode, setShowExpertMode] = useState(false);

  // Upload states
  const [uploadingState, setUploadingState] = useState<Record<string, boolean>>({});

  // WhatsApp Pairing & Connection States
  const [isGeneratingQR, setIsGeneratingQR] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [qrCodeRaw, setQrCodeRaw] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<'close' | 'connecting' | 'open' | 'loading'>('loading');

  const checkStatus = async (isPoll = false) => {
    try {
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Network error');
      const data = await response.json();
      
      if (data.connected && data.state === 'open') {
        setConnectionState('open');
        setQrCodeBase64(null);
        setQrCodeRaw(null);
        setPairingCode(null);
      } else if (data.base64 || data.qr || data.code) {
        setConnectionState('connecting');
        setQrCodeBase64(data.base64 || data.qr || null);
        setQrCodeRaw(data.code || null);
        setPairingCode(data.pairingCode || null);
      } else if (data.count === 0) {
        setConnectionState('connecting');
        setQrCodeBase64(null);
        setQrCodeRaw(null);
        setPairingCode(null);
      } else {
        if (!isPoll) {
          setConnectionState('close');
          setQrCodeRaw(null);
          setQrCodeBase64(null);
          setPairingCode(null);
        }
      }
    } catch (err) {
      if (!isPoll) {
        setConnectionState('close');
        setQrError('Erreur de connexion au serveur n8n.');
      }
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (connectionState === 'connecting') {
      interval = setInterval(() => {
        checkStatus(true);
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [connectionState]);

  const handleGenerateQR = async () => {
    setIsGeneratingQR(true);
    setQrError(null);
    setQrCodeBase64(null);
    setQrCodeRaw(null);
    setPairingCode(null);
    setConnectionState('connecting');
    
    try {
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Erreur lors de la génération. Vérifiez que le webhook n8n est actif.');
      }
      
      const data = await response.json();
      if (data.connected && data.state === 'open') {
        setConnectionState('open');
      } else if (data.base64 || data.qr || data.code) {
        setQrCodeBase64(data.base64 || data.qr || null);
        setQrCodeRaw(data.code || null);
        setPairingCode(data.pairingCode || null);
        setConnectionState('connecting');
      } else if (data.count === 0) {
        setConnectionState('connecting');
      } else {
        throw new Error('Aucun QR code retourné par le serveur.');
      }
    } catch (err: any) {
      setQrError(err.message || 'Impossible de générer le QR Code.');
      setConnectionState('close');
    } finally {
      setIsGeneratingQR(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Voulez-vous vraiment déconnecter et supprimer la session WhatsApp actuelle ?')) return;
    setIsDisconnecting(true);
    setQrError(null);
    try {
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' })
      });
      if (!response.ok) throw new Error('Erreur de déconnexion.');
      const data = await response.json();
      if (data.disconnected) {
        setConnectionState('close');
        setQrCodeBase64(null);
        setQrCodeRaw(null);
        setPairingCode(null);
      } else {
        throw new Error('Réponse inattendue du serveur.');
      }
    } catch (err: any) {
      setQrError(err.message || 'Erreur lors de la déconnexion.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingState(prev => ({ ...prev, [targetKey]: true }));
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `uploads/${fileName}`;

      const { error } = await supabase.storage
        .from('assets')
        .upload(filePath, file);

      if (error) {
        throw error;
      }

      const { data: publicUrlData } = supabase.storage
        .from('assets')
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData.publicUrl;
      setLocalConfig({ ...localConfig, [targetKey]: publicUrl });
      toast.success("Fichier uploadé avec succès !");

    } catch (err: any) {
      console.error(err);
      toast.error(`Erreur d'upload: ${err.message}`);
    } finally {
      setUploadingState(prev => ({ ...prev, [targetKey]: false }));
    }
  };

  const handleAddItem = () => {
    if (!newTitle.trim() || !newUrl.trim()) {
      toast.error("Veuillez renseigner au moins le titre et l'adresse URL du média.");
      return;
    }
    const newItem: MediaItem = {
      title: newTitle.trim(),
      type: newType,
      format: newFormat,
      category: newCategory.trim() || "Social",
      duration: newDuration.trim() || (newType === "video" ? "0:30" : "HD"),
      url: newUrl.trim()
    };
    const updated = [newItem, ...itemsList];
    setItemsList(updated);
    setMediaJson(JSON.stringify(updated, null, 2));
    
    setNewTitle("");
    setNewUrl("");
    setNewDuration(newType === "video" ? "0:30" : "HD");
  };

  const handleDeleteItem = (index: number) => {
    const updated = itemsList.filter((_, i) => i !== index);
    setItemsList(updated);
    setMediaJson(JSON.stringify(updated, null, 2));
  };

  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= itemsList.length) return;
    const updated = [...itemsList];
    const temp = updated[index];
    updated[index] = updated[newIdx];
    updated[newIdx] = temp;
    setItemsList(updated);
    setMediaJson(JSON.stringify(updated, null, 2));
  };

  const handleSave = () => {
    try {
      const parsedSchedule = JSON.parse(scheduleJson);
      onUpdate({ ...localConfig, schedule: parsedSchedule, mediaItems: itemsList });
      toast.success("Configurations enregistrées avec succès");
    } catch (e) {
      toast.error("Le format JSON du planning hebdomadaire est invalide.");
    }
  };

  const activeSection = ADMIN_SECTIONS.find(s => s.id === activeSectionId) || ADMIN_SECTIONS[0];
  const activeSubSection = activeSection.subsections.find(sub => sub.id === activeSubSectionId) || activeSection.subsections[0];

  return (
    <div className="flex h-[calc(100vh-180px)] rounded-[32px] overflow-hidden border border-white/5 bg-[#0a0a0a] shadow-2xl">
      {/* Main Sidebar (Categories) */}
      <div className={`w-[240px] bg-black/40 border-r border-white/5 flex flex-col transition-all duration-300 ${!sidebarsOpen ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-gold flex items-center gap-2">
            <Settings className="w-4 h-4" /> CONFIGURATION
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin scrollbar-thumb-white/10">
          {ADMIN_SECTIONS.map(section => {
            const Icon = section.icon;
            const isActive = activeSectionId === section.id;
            return (
              <button
                key={section.id}
                onClick={() => {
                  setActiveSectionId(section.id);
                  setActiveSubSectionId(section.subsections[0].id);
                }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-left ${isActive ? 'bg-white/10 text-brand-gold' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-brand-gold' : 'text-white/40'}`} />
                <span className="text-[11px] font-bold tracking-wider">{section.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub Sidebar (Subcategories) */}
      <div className={`w-[240px] bg-brand-dark-gray/30 border-r border-white/5 flex flex-col transition-all duration-300 ${!sidebarsOpen ? 'hidden' : 'flex'}`}>
        <div className="p-4 border-b border-white/5">
          <h3 className="text-[9px] uppercase tracking-widest text-white/40 font-bold">{activeSection.label}</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {activeSection.subsections.map(sub => {
            const Icon = sub.icon;
            const isActive = activeSubSectionId === sub.id;
            return (
              <button
                key={sub.id}
                onClick={() => setActiveSubSectionId(sub.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all text-left ${isActive ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20' : 'text-white/50 hover:bg-white/5 hover:text-white border border-transparent'}`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-brand-gold' : 'text-white/30'}`} />
                  <span className="text-[10px] font-bold">{sub.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
        {/* Top Header */}
        <div className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-black/20 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarsOpen(!sidebarsOpen)}
              className="text-white/40 hover:text-white p-1 rounded transition-colors hidden md:block"
            >
              <Layout className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs font-mono text-white/50">
              <span>{activeSection.label}</span>
              <span className="text-white/20">/</span>
              <span className="text-brand-gold">{activeSubSection.label}</span>
            </div>
          </div>
          
          <Button 
            onClick={handleSave}
            className="h-8 bg-brand-gold hover:bg-white text-black font-black uppercase text-[10px] tracking-widest px-4 rounded-lg flex items-center gap-1.5 transition-all shadow-lg"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            ENREGISTRER
          </Button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 scrollbar-thin scrollbar-thumb-white/10">
          <div className="max-w-3xl mx-auto space-y-8 pb-32">

            {/* --- SYSTEM & SECURITY --- */}
            {activeSectionId === 'system' && activeSubSectionId === 'whatsapp' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-4">
                   <h3 className="text-lg font-black text-white uppercase tracking-wider">Connexion WhatsApp (Bot)</h3>
                   {connectionState === 'open' && (
                     <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full animate-pulse">
                       🟢 Connecté
                     </span>
                   )}
                </div>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5">
                  <div className="space-y-4">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><MessageCircle className="w-4 h-4"/> Numéro WhatsApp Bot/Contact</Label>
                    <Input 
                      value={localConfig.whatsappContact || ''}
                      onChange={(e) => setLocalConfig({...localConfig, whatsappContact: e.target.value})}
                      className="bg-black border-brand-border h-12"
                      placeholder="2250101352836"
                    />
                    <p className="text-[10px] text-white/40">Format: indicatif + numéro sans espace (ex: 2250101352836)</p>
                  </div>
                </div>

                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 mt-6 flex flex-col md:flex-row gap-6">
                  <div className="flex-1 space-y-4">
                    <h4 className="text-sm font-black text-white uppercase tracking-tight">Appairage de l'assistante</h4>
                    
                    {connectionState === 'loading' && (
                      <div className="flex flex-col items-center justify-center py-6 space-y-3 border border-white/5 rounded-2xl bg-black/20">
                        <Loader2 className="w-8 h-8 text-brand-gold animate-spin" />
                        <p className="text-[10px] text-white/50">Vérification de la connexion WhatsApp...</p>
                      </div>
                    )}

                    {connectionState === 'close' && (
                      <>
                        <p className="text-[10px] text-white/50 leading-relaxed text-justify">
                          Générez le QR Code ci-dessous pour connecter le numéro WhatsApp de l'assistante au serveur cloud.
                        </p>
                        <Button 
                          onClick={handleGenerateQR}
                          disabled={isGeneratingQR}
                          className="w-full h-12 bg-[#25D366] hover:bg-[#1DA851] text-white font-black uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                        >
                          {isGeneratingQR ? (
                            <><RefreshCw className="w-4 h-4 animate-spin" /> GÉNÉRATION EN COURS...</>
                          ) : (
                            <><QrCode className="w-4 h-4" /> GÉNÉRER LE QR CODE</>
                          )}
                        </Button>
                      </>
                    )}

                    {connectionState === 'connecting' && (
                      <div className="space-y-3">
                        <p className="text-[10px] text-brand-gold/80 font-bold bg-brand-gold/5 border border-brand-gold/10 p-2.5 rounded-xl flex items-center gap-2">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-gold" />
                          En attente du scan de votre téléphone...
                        </p>
                        <Button 
                          onClick={handleDisconnect}
                          disabled={isDisconnecting}
                          variant="outline"
                          className="w-full h-10 border-white/10 hover:border-red-500/30 text-white/60 hover:text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-all"
                        >
                          Annuler la tentative
                        </Button>
                      </div>
                    )}

                    {connectionState === 'open' && (
                      <div className="space-y-4">
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2 text-emerald-400 text-xs font-black uppercase tracking-tight">
                            <ShieldCheck className="w-4 h-4" /> BOT CONNECTÉ ET ACTIF
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button 
                            onClick={() => window.open('https://web.whatsapp.com', '_blank')}
                            className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                          >
                            <ExternalLink className="w-4 h-4" /> OUVRIR WHATSAPP WEB
                          </Button>
                          <Button 
                            onClick={handleDisconnect}
                            disabled={isDisconnecting}
                            className="w-full h-12 bg-red-950/40 hover:bg-red-500 border border-red-500/20 hover:border-transparent text-red-400 hover:text-white font-black uppercase text-[10px] tracking-widest rounded-xl transition-all flex items-center justify-center gap-2"
                          >
                            {isDisconnecting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                            DÉCONNECTER
                          </Button>
                        </div>
                      </div>
                    )}

                    {qrError && (
                      <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl text-red-400 text-[10px] font-bold text-center">
                        {qrError}
                      </div>
                    )}
                  </div>

                  <div className="w-full md:w-[250px] bg-black/50 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden">
                    {connectionState === 'open' ? (
                      <div className="text-center space-y-3">
                        <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                          <ShieldCheck className="w-10 h-10" />
                        </div>
                        <p className="text-[10px] text-white/50 uppercase tracking-widest font-black">Liaison Établie</p>
                      </div>
                    ) : connectionState === 'connecting' ? (
                      qrCodeRaw ? (
                        <div className="space-y-3 text-center">
                          <div className="bg-white p-2.5 rounded-xl shadow-2xl flex items-center justify-center">
                            <QRCodeCanvas value={qrCodeRaw} size={176} level="L" includeMargin={false} />
                          </div>
                          {pairingCode && (
                            <p className="text-[9px] text-white/50 font-mono">
                              Code : <span className="font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{pairingCode}</span>
                            </p>
                          )}
                        </div>
                      ) : qrCodeBase64 ? (
                        <div className="space-y-3 text-center">
                          <div className="bg-white p-2.5 rounded-xl shadow-2xl">
                            <img src={qrCodeBase64} alt="QR Code" className="w-44 h-44" />
                          </div>
                          {pairingCode && (
                            <p className="text-[9px] text-white/50 font-mono">
                              Code : <span className="font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{pairingCode}</span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <Loader2 className="w-8 h-8 text-brand-gold animate-spin mx-auto" />
                      )
                    ) : (
                      <div className="text-center opacity-30 space-y-2">
                        <QrCode className="w-12 h-12 text-white mx-auto" />
                        <p className="text-[9px] uppercase tracking-widest font-bold">Afficheur Vide</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* --- MEDIA & LINKS --- */}
            {activeSectionId === 'media' && activeSubSectionId === 'images' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Images et Logos</h3>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      URL du Logo
                      <div className="relative cursor-pointer group">
                        <input type="file" onChange={(e) => handleFileUpload(e, 'logoUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                        <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                          {uploadingState['logoUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                          Uploader
                        </span>
                      </div>
                    </Label>
                    <Input 
                      value={localConfig.logoUrl}
                      onChange={(e) => setLocalConfig({...localConfig, logoUrl: e.target.value})}
                      className="bg-black border-brand-border h-12"
                    />
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="flex justify-between items-center">
                       <Label className="text-xs uppercase tracking-widest opacity-50">Taille du Logo ({localConfig.logoSize}px)</Label>
                    </div>
                    <Slider 
                      value={[localConfig.logoSize]}
                      min={50} max={300} step={1}
                      onValueChange={(vals) => setLocalConfig({...localConfig, logoSize: Array.isArray(vals) ? vals[0] : vals})}
                      className="py-4"
                    />
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <Label className="text-xs uppercase tracking-widest opacity-50">Alignement</Label>
                    <RadioGroup 
                      value={localConfig.logoAlignment}
                      onValueChange={(val: any) => setLocalConfig({...localConfig, logoAlignment: val})}
                      className="flex gap-4"
                    >
                      {['left', 'center', 'right'].map((align) => (
                        <div key={align} className="flex items-center space-x-2">
                          <RadioGroupItem value={align} id={align} className="border-brand-gold text-brand-gold" />
                          <Label htmlFor={align} className="capitalize">{align}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </div>
              </div>
            )}

            {activeSectionId === 'media' && activeSubSectionId === 'virtual' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Visites Virtuelles & PDF</h3>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><LinkIcon className="w-4 h-4"/> URL Visite Virtuelle (Fitness)</Label>
                    <Input 
                      value={localConfig.virtualTourUrl || ''}
                      onChange={(e) => setLocalConfig({...localConfig, virtualTourUrl: e.target.value})}
                      className="bg-black border-brand-border h-12"
                      placeholder="https://..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><LinkIcon className="w-4 h-4"/> URL Visite Virtuelle (SPA)</Label>
                    <Input 
                      value={localConfig.virtualTourUrlSpa || ''}
                      onChange={(e) => setLocalConfig({...localConfig, virtualTourUrlSpa: e.target.value})}
                      className="bg-black border-brand-border h-12"
                      placeholder="https://..."
                    />
                  </div>

                  <div className="space-y-2 pt-4 border-t border-white/5">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      <div className="flex items-center gap-2"><FileText className="w-4 h-4"/> URL Guide de Bienvenue PDF</div>
                      <div className="relative cursor-pointer group">
                        <input type="file" onChange={(e) => handleFileUpload(e, 'guideUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept=".pdf" />
                        <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                          {uploadingState['guideUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                          Uploader
                        </span>
                      </div>
                    </Label>
                    <Input 
                      value={localConfig.guideUrl || ''}
                      onChange={(e) => setLocalConfig({...localConfig, guideUrl: e.target.value})}
                      className="bg-black border-brand-border h-12"
                      placeholder="Lien PDF..."
                    />
                  </div>
                </div>
              </div>
            )}

            {/* --- APP EXPERIENCE --- */}
            {activeSectionId === 'app' && activeSubSectionId === 'modal' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Modal Programme</h3>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      URL Média Programme (Onglet 1)
                      <div className="relative cursor-pointer group">
                        <input type="file" onChange={(e) => handleFileUpload(e, 'programMediaUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*,video/*" />
                        <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                          {uploadingState['programMediaUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                          Uploader
                        </span>
                      </div>
                    </Label>
                    <Input 
                      value={localConfig.programMediaUrl || ''}
                      onChange={(e) => setLocalConfig({...localConfig, programMediaUrl: e.target.value})}
                      className="bg-black border-brand-border h-12"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      URL Média Horaires (Onglet 2)
                      <div className="relative cursor-pointer group">
                        <input type="file" onChange={(e) => handleFileUpload(e, 'scheduleMediaUrl')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*,video/*" />
                        <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                          {uploadingState['scheduleMediaUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                          Uploader
                        </span>
                      </div>
                    </Label>
                    <Input 
                      value={localConfig.scheduleMediaUrl || ''}
                      onChange={(e) => setLocalConfig({...localConfig, scheduleMediaUrl: e.target.value})}
                      className="bg-black border-brand-border h-12"
                    />
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-widest opacity-50">Titre Principal du Modal</Label>
                      <Input value={localConfig.programModalTitle || ''} onChange={(e) => setLocalConfig({...localConfig, programModalTitle: e.target.value})} className="bg-black border-brand-border h-12" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-widest opacity-50">Sous-titre du Modal</Label>
                      <Input value={localConfig.programModalSubtitle || ''} onChange={(e) => setLocalConfig({...localConfig, programModalSubtitle: e.target.value})} className="bg-black border-brand-border h-12" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-widest opacity-50">Intitulé Onglet 1 (Programme)</Label>
                      <Input value={localConfig.programTabTitle || ''} onChange={(e) => setLocalConfig({...localConfig, programTabTitle: e.target.value})} className="bg-black border-brand-border h-12" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-widest opacity-50">Intitulé Onglet 2 (Horaires)</Label>
                      <Input value={localConfig.scheduleTabTitle || ''} onChange={(e) => setLocalConfig({...localConfig, scheduleTabTitle: e.target.value})} className="bg-black border-brand-border h-12" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSectionId === 'app' && activeSubSectionId === 'planning' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Planning Hebdomadaire (JSON)</h3>
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  <div className="space-y-2">
                    <textarea 
                      value={scheduleJson}
                      onChange={(e) => setScheduleJson(e.target.value)}
                      className="w-full h-96 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold"
                      spellCheck={false}
                    />
                    <p className="text-[10px] text-white/40">Propriétés requises : id, day, time, class, coach</p>
                  </div>
                </div>
              </div>
            )}

            {/* --- MEDIA GALLERY --- */}
            {activeSectionId === 'gallery' && activeSubSectionId === 'manage' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-white uppercase tracking-wider">Galerie Médias</h3>
                  <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/20 px-3 py-1 rounded-full font-mono">
                    {itemsList.length} Médias
                  </span>
                </div>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  <div className="bg-black/40 border border-brand-gold/10 p-5 rounded-xl space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-widest text-brand-gold border-b border-white/5 pb-2">
                      + Ajouter un Nouveau Média
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Titre</Label>
                        <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Catégorie</Label>
                        <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50 flex items-center justify-between">
                          URL du Média
                          <div className="relative cursor-pointer group">
                            <input type="file" onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if(!file) return;
                              setUploadingState(prev => ({ ...prev, galleryUrl: true }));
                              try {
                                const ext = file.name.split('.').pop();
                                const path = `uploads/gallery_${Date.now()}.${ext}`;
                                const { error } = await supabase.storage.from('assets').upload(path, file);
                                if(error) throw error;
                                const { data } = supabase.storage.from('assets').getPublicUrl(path);
                                setNewUrl(data.publicUrl);
                                toast.success("Média uploadé et prêt à être ajouté.");
                              } catch(err: any) {
                                toast.error(err.message);
                              } finally {
                                setUploadingState(prev => ({ ...prev, galleryUrl: false }));
                              }
                            }} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*,video/*" />
                            <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                              {uploadingState['galleryUrl'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                              Uploader directement
                            </span>
                          </div>
                        </Label>
                        <Input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://..." className="bg-black border-brand-border h-11 text-xs font-mono" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Type</Label>
                        <select value={newType} onChange={(e) => { const val = e.target.value as "video" | "photo"; setNewType(val); setNewDuration(val === "video" ? "0:30" : "HD"); }} className="w-full bg-black border border-brand-border rounded-lg h-11 px-3 text-xs text-white">
                          <option value="video">Vidéo</option>
                          <option value="photo">Photo</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-widest opacity-50">Ratio</Label>
                          <select value={newFormat} onChange={(e) => setNewFormat(e.target.value as any)} className="w-full bg-black border border-brand-border rounded-lg h-11 px-3 text-xs text-white">
                            <option value="9:16">9:16</option>
                            <option value="16:9">16:9</option>
                            <option value="1:1">1:1</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-widest opacity-50">Durée/Qualité</Label>
                          <Input value={newDuration} onChange={(e) => setNewDuration(e.target.value)} className="bg-black border-brand-border h-11 text-xs" />
                        </div>
                      </div>
                    </div>
                    <Button onClick={handleAddItem} className="w-full h-11 bg-brand-gold hover:bg-white text-black font-black uppercase text-[10px] tracking-widest rounded-xl flex items-center justify-center gap-1.5 mt-2">
                      <Plus className="w-4 h-4 text-black" /> AJOUTER À LA GALERIE
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-brand-gold/10">
                    {itemsList.map((item, idx) => (
                      <div key={idx} className="group flex items-center justify-between border border-white/5 bg-black/35 hover:border-brand-gold/35 rounded-xl p-3 transition-all">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-lg bg-black flex flex-col items-center justify-center shrink-0 border border-white/10">
                            <span className="text-[8px] font-mono text-brand-gold font-black">{item.format}</span>
                            <span className="text-[7px] text-white/50 uppercase font-bold tracking-tighter">{item.type}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h5 className="text-xs text-white font-black uppercase tracking-tight truncate">{item.title}</h5>
                              <span className="text-[8px] uppercase tracking-widest text-[#C7A27C] bg-brand-gold/5 px-1.5 py-0.5 rounded border border-brand-gold/10">{item.category}</span>
                            </div>
                            <p className="text-[10px] text-white/40 font-mono truncate">{item.url}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-3">
                          <Button variant="ghost" size="icon" disabled={idx === 0} onClick={() => handleMoveItem(idx, 'up')} className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"><ChevronUp className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" disabled={idx === itemsList.length - 1} onClick={() => handleMoveItem(idx, 'down')} className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"><ChevronDown className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(idx)} className="w-8 h-8 rounded-full text-white/40 hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-white/5 pt-4">
                    <Button variant="ghost" onClick={() => setShowExpertMode(!showExpertMode)} className="text-[10px] tracking-widest uppercase font-bold text-white/50 hover:text-brand-gold p-0 h-auto">
                      {showExpertMode ? "Masquer le Mode Expert JSON" : "Afficher le Mode Expert JSON"}
                    </Button>
                    {showExpertMode && (
                      <div className="space-y-2 mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <textarea value={mediaJson} onChange={(e) => handleMediaJsonChange(e.target.value)} className="w-full h-64 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold" spellCheck={false} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
"""

with open('src/components/AdminPanel.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("AdminPanel.tsx updated successfully!")
