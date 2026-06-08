import { useState, useEffect } from 'react';
import { AppConfig, MediaItem } from '@/types';
import { QRCodeCanvas } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Image as ImageIcon, Link as LinkIcon, CalendarDays, FileText, Video as VideoIcon, Trash2, Plus, ChevronUp, ChevronDown, QrCode, Smartphone, CheckCircle2, RefreshCw, LogOut, ExternalLink, ShieldCheck, Loader2 } from 'lucide-react';

interface AdminPanelProps {
  config: AppConfig;
  onUpdate: (config: AppConfig) => void;
}

export function AdminPanel({ config, onUpdate }: AdminPanelProps) {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);
  const [scheduleJson, setScheduleJson] = useState(JSON.stringify(config.schedule || [], null, 2));
  const [mediaJson, setMediaJson] = useState(JSON.stringify(config.mediaItems || [], null, 2));

  // Dynamic interactive media state
  const [itemsList, setItemsList] = useState<MediaItem[]>(() => config.mediaItems || []);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<"video" | "photo">("video");
  const [newFormat, setNewFormat] = useState<"16:9" | "9:16" | "1:1">("9:16");
  const [newCategory, setNewCategory] = useState("Social");
  const [newDuration, setNewDuration] = useState("0:30");
  const [newUrl, setNewUrl] = useState("");
  const [showExpertMode, setShowExpertMode] = useState(false);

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

  // Check state on load
  useEffect(() => {
    checkStatus();
  }, []);

  // Poll state while connecting/waiting for scan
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
    if (!confirm('Voulez-vous vraiment déconnecter et supprimer la session WhatsApp actuelle ?')) {
      return;
    }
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

  const handleAddItem = () => {
    if (!newTitle.trim() || !newUrl.trim()) {
      alert("Veuillez renseigner au moins le titre et l'adresse URL du média.");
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
    
    // Reset form fields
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

  const handleMediaJsonChange = (val: string) => {
    setMediaJson(val);
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) {
        setItemsList(parsed);
      }
    } catch (e) {
      // Allow fluid typing without throwing errors
    }
  };

  const handleSave = () => {
    try {
      const parsedSchedule = JSON.parse(scheduleJson);
      onUpdate({ ...localConfig, schedule: parsedSchedule, mediaItems: itemsList });
    } catch (e) {
      alert("Le format JSON du planning hebdomadaire est invalide.");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-brand-dark-gray border-brand-border rounded-[24px]">
        <CardHeader>
          <CardTitle className="text-brand-gold flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            Configuration Logo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50">URL du Logo</Label>
            <Input 
              value={localConfig.logoUrl}
              onChange={(e) => setLocalConfig({...localConfig, logoUrl: e.target.value})}
              className="bg-black border-brand-border h-12"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
               <Label className="text-xs uppercase tracking-widest opacity-50">Taille du Logo ({localConfig.logoSize}px)</Label>
            </div>
            <Slider 
              value={[localConfig.logoSize]}
              min={50}
              max={300}
              step={1}
              onValueChange={(vals) => {
                const val = Array.isArray(vals) ? vals[0] : vals;
                setLocalConfig({...localConfig, logoSize: val})
              }}
              className="py-4"
            />
          </div>

          <div className="space-y-4">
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
        </CardContent>
      </Card>

      <Card className="bg-brand-dark-gray border-brand-border rounded-[24px]">
        <CardHeader>
          <CardTitle className="text-brand-gold flex items-center gap-2">
            <LinkIcon className="w-5 h-5" />
            Liens & Média
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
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
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><FileText className="w-4 h-4"/> URL Guide de Bienvenue PDF</Label>
            <Input 
              value={localConfig.guideUrl || ''}
              onChange={(e) => setLocalConfig({...localConfig, guideUrl: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="Lien de téléchargement vers le PDF..."
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><ImageIcon className="w-4 h-4"/> URL Média Programme (Onglet 1)</Label>
            <Input 
              value={localConfig.programMediaUrl || ''}
              onChange={(e) => setLocalConfig({...localConfig, programMediaUrl: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="URL de l'image du programme..."
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center gap-2"><ImageIcon className="w-4 h-4"/> URL Média Horaires (Onglet 2)</Label>
            <Input 
              value={localConfig.scheduleMediaUrl || ''}
              onChange={(e) => setLocalConfig({...localConfig, scheduleMediaUrl: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="URL de l'image des horaires..."
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-white/5">
            <Label className="text-xs uppercase tracking-widest text-brand-gold font-bold">Personnalisation Modal Programme</Label>
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50">Titre Principal du Modal</Label>
            <Input 
              value={localConfig.programModalTitle || ''}
              onChange={(e) => setLocalConfig({...localConfig, programModalTitle: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="Ex: PROGRAMME"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50">Sous-titre du Modal</Label>
            <Input 
              value={localConfig.programModalSubtitle || ''}
              onChange={(e) => setLocalConfig({...localConfig, programModalSubtitle: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="Ex: Saison Digitale Élite"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50">Intitulé Onglet 1 (Programme)</Label>
            <Input 
              value={localConfig.programTabTitle || ''}
              onChange={(e) => setLocalConfig({...localConfig, programTabTitle: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="Ex: Programme"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest opacity-50">Intitulé Onglet 2 (Horaires)</Label>
            <Input 
              value={localConfig.scheduleTabTitle || ''}
              onChange={(e) => setLocalConfig({...localConfig, scheduleTabTitle: e.target.value})}
              className="bg-black border-brand-border h-12"
              placeholder="Ex: Horaires"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-brand-dark-gray border-brand-border rounded-[24px]">
        <CardHeader>
          <CardTitle className="text-brand-gold flex items-center gap-2">
            <CalendarDays className="w-5 h-5" />
            Planning Hebdomadaire (Aperçu Rapide)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label className="text-[10px] uppercase tracking-widest opacity-50">Éditeur JSON Rapide</Label>
            <textarea 
              value={scheduleJson}
              onChange={(e) => setScheduleJson(e.target.value)}
              className="w-full h-64 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold"
              spellCheck={false}
            />
            <p className="text-[10px] text-white/40">Propriétés : id, day, time, class, coach</p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-brand-dark-gray border-brand-border rounded-[24px]">
        <CardHeader className="border-b border-white/5">
          <CardTitle className="text-brand-gold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <VideoIcon className="w-5 h-5" />
              <span>Gestion des Vidéos & Médias (Galerie)</span>
            </div>
            <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/20 px-3 py-1 rounded-full font-mono">
              {itemsList.length} Médias
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {/* Form to Add Dynamic Media */}
          <div className="bg-black/40 border border-brand-gold/10 p-4 sm:p-5 rounded-2xl space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-brand-gold border-b border-white/5 pb-2">
              + Ajouter un Nouveau Média
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-widest opacity-50">Titre de la Vidéo / Photo</Label>
                <Input 
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Coaching Signature"
                  className="bg-black border-brand-border h-11 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-widest opacity-50">Catégorie</Label>
                <Input 
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Ex: Social, Ambiance, Review, Vitality"
                  className="bg-black border-brand-border h-11 text-xs"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <Label className="text-[10px] uppercase tracking-widest opacity-50">URL du Média (Facebook, Instagram, Youtube, TikTok, Unsplash...)</Label>
                <Input 
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://www.facebook.com/share/r/..."
                  className="bg-black border-brand-border h-11 text-xs font-mono"
                />
                <p className="text-[9px] text-white/40">Les liens de partage Facebook sont automatiquement convertis en intégrations fluides natives.</p>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-widest opacity-50">Type de Média</Label>
                <select 
                  value={newType}
                  onChange={(e) => {
                    const val = e.target.value as "video" | "photo";
                    setNewType(val);
                    setNewDuration(val === "video" ? "0:30" : "HD");
                  }}
                  className="w-full bg-black border border-brand-border rounded-lg h-11 px-3 text-xs text-white focus:outline-none focus:border-brand-gold font-sans"
                >
                  <option value="video">Vidéo (Lecture Interactive)</option>
                  <option value="photo">Photo (Zoom Haute Définition)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-widest opacity-50">Ratio / Aspect</Label>
                  <select 
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value as any)}
                    className="w-full bg-black border border-brand-border rounded-lg h-11 px-3 text-xs text-white focus:outline-none focus:border-brand-gold font-sans"
                  >
                    <option value="9:16">9:16 (Portrait / Reels)</option>
                    <option value="16:9">16:9 (Paysage classique)</option>
                    <option value="1:1">1:1 (Carré Instagram)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-widest opacity-50">Durée / Qualité</Label>
                  <Input 
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    placeholder="Ex: 0:30 ou HD"
                    className="bg-black border-brand-border h-11 text-xs"
                  />
                </div>
              </div>
            </div>

            <Button 
              onClick={handleAddItem}
              className="w-full h-11 bg-brand-gold hover:bg-white text-black font-black uppercase text-[10px] tracking-widest rounded-xl flex items-center justify-center gap-1.5 transition-all mt-2 shadow-lg"
            >
              <Plus className="w-4 h-4 text-black" /> AJOUTER À LA GALERIE
            </Button>
          </div>

          {/* List of Medias */}
          <div className="space-y-3">
            <Label className="text-[11px] uppercase tracking-widest opacity-50 block">Liste des Médias Actifs ({itemsList.length})</Label>
            
            {itemsList.length === 0 ? (
              <div className="text-center py-6 text-xs text-white/40 border border-dashed border-white/5 rounded-xl">
                Aucun média configuré. Utilisez le formulaire ci-dessus pour commencer.
              </div>
            ) : (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-brand-gold/10">
                {itemsList.map((item, idx) => {
                  const isFb = item.url.includes('facebookUrl') || item.url.includes('facebook.com') || item.url.includes('fb.watch');
                  return (
                    <div 
                      key={idx} 
                      className="group flex items-center justify-between border border-white/5 bg-black/35 hover:border-brand-gold/35 rounded-xl p-3 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-lg bg-black flex flex-col items-center justify-center shrink-0 border border-white/10">
                          <span className="text-[8px] font-mono text-brand-gold font-black">{item.format}</span>
                          <span className="text-[7px] text-white/50 uppercase font-bold tracking-tighter">{item.type}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h5 className="text-xs text-white font-black uppercase tracking-tight truncate">{item.title}</h5>
                            <span className="text-[8px] uppercase tracking-widest text-[#C7A27C] bg-brand-gold/5 px-1.5 py-0.5 rounded border border-brand-gold/10">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[10px] text-white/40 font-mono truncate">{item.url}</p>
                        </div>
                      </div>

                      {/* Control buttons */}
                      <div className="flex items-center gap-1 shrink-0 ml-3">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          disabled={idx === 0}
                          onClick={() => handleMoveItem(idx, 'up')}
                          className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          disabled={idx === itemsList.length - 1}
                          onClick={() => handleMoveItem(idx, 'down')}
                          className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteItem(idx)}
                          className="w-8 h-8 rounded-full text-white/40 hover:text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expert Mode JSON */}
          <div className="border-t border-white/5 pt-4">
            <Button 
              variant="ghost" 
              onClick={() => setShowExpertMode(!showExpertMode)}
              className="text-[10px] tracking-widest uppercase font-bold text-white/50 hover:text-brand-gold p-0 h-auto"
            >
              {showExpertMode ? "Hide / Masquer le Mode Expert JSON" : "Show / Afficher le Mode Expert JSON"}
            </Button>
            
            {showExpertMode && (
              <div className="space-y-2 mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <textarea 
                  value={mediaJson}
                  onChange={(e) => handleMediaJsonChange(e.target.value)}
                  className="w-full h-64 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold"
                  spellCheck={false}
                />
                <p className="text-[10px] text-white/40">Modifiez le tableau JSON directement pour des sauvegardes ou restaurations massives.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Configuration Card */}
      <Card className="bg-brand-dark-gray border-brand-border rounded-[24px]">
        <CardHeader className="border-b border-white/5">
          <CardTitle className="text-brand-gold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              <span>Connexion WhatsApp (Bot)</span>
            </div>
            
            {/* Dynamic Status Badges */}
            {connectionState === 'loading' && (
              <span className="flex items-center gap-1 bg-white/5 text-white/50 border border-white/10 text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full">
                <Loader2 className="w-3 h-3 animate-spin" /> Vérification...
              </span>
            )}
            {connectionState === 'open' && (
              <span className="flex items-center gap-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full animate-pulse">
                🟢 Connecté
              </span>
            )}
            {connectionState === 'connecting' && (
              <span className="flex items-center gap-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full animate-pulse">
                🟡 Attente de scan
              </span>
            )}
            {connectionState === 'close' && (
              <span className="flex items-center gap-1 bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full">
                🔴 Déconnecté
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <h4 className="text-sm font-black text-white uppercase tracking-tight">Appairage de l'assistante</h4>
              
              {connectionState === 'loading' && (
                <div className="flex flex-col items-center justify-center py-6 space-y-3 border border-white/5 rounded-2xl bg-black/20">
                  <Loader2 className="w-8 h-8 text-brand-gold animate-spin" />
                  <p className="text-[10px] text-white/50">Vérification de la connexion WhatsApp avec Render...</p>
                </div>
              )}

              {connectionState === 'close' && (
                <>
                  <p className="text-[10px] text-white/50 leading-relaxed text-justify">
                    Générez le QR Code ci-dessous pour connecter le numéro WhatsApp de l'assistante au serveur cloud. L'assistante doit simplement scanner ce QR code depuis son application WhatsApp (Appareils connectés). 
                    <strong> Aucune installation sur son ordinateur n'est requise.</strong>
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
                  <p className="text-[10px] text-white/50 leading-relaxed text-justify">
                    Veuillez scanner le QR Code affiché à droite avec l'application WhatsApp de votre téléphone (<strong>Appareils connectés &gt; Connecter un appareil</strong>).
                  </p>
                  <p className="text-[10px] text-brand-gold/80 font-bold bg-brand-gold/5 border border-brand-gold/10 p-2.5 rounded-xl flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-gold" />
                    En attente du scan de votre téléphone (mise à jour automatique)...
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
                    <p className="text-[10px] text-white/60 leading-relaxed">
                      L'authentification et les notifications automatiques vers les clients sont fonctionnelles. L'assistante peut désormais lire et répondre aux messages.
                    </p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button 
                      onClick={() => window.open('https://web.whatsapp.com', '_blank')}
                      className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" /> OUVRIR WHATSAPP WEB
                    </Button>
                    <Button 
                      onClick={handleDisconnect}
                      disabled={isDisconnecting}
                      className="h-12 bg-red-950/40 hover:bg-red-500 border border-red-500/20 hover:border-transparent text-red-400 hover:text-white font-black uppercase text-[10px] tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 px-4"
                    >
                      {isDisconnecting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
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

            {/* Right side display: QR Code / Connected Info */}
            <div className="w-full md:w-[250px] bg-black/50 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden">
              {connectionState === 'open' ? (
                <div className="text-center space-y-3 animate-in fade-in zoom-in duration-300">
                  <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <p className="text-[10px] text-white/50 uppercase tracking-widest font-black">Liaison Établie</p>
                  <p className="text-[9px] text-white/30">OnoaBot est actif</p>
                </div>
              ) : connectionState === 'connecting' ? (
                qrCodeRaw ? (
                  <div className="space-y-3 text-center animate-in fade-in zoom-in duration-300">
                    <div className="bg-white p-2.5 rounded-xl shadow-2xl flex items-center justify-center">
                      <QRCodeCanvas 
                        value={qrCodeRaw}
                        size={176}
                        level="L"
                        includeMargin={false}
                      />
                    </div>
                    {pairingCode && (
                      <p className="text-[9px] text-white/50 font-mono">
                        Code d'association : <span className="font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{pairingCode}</span>
                      </p>
                    )}
                    <div className="flex items-center justify-center gap-1.5 text-amber-400 text-[9px] font-bold uppercase tracking-widest animate-pulse">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Prêt à scanner
                    </div>
                  </div>
                ) : qrCodeBase64 ? (
                  <div className="space-y-3 text-center animate-in fade-in zoom-in duration-300">
                    <div className="bg-white p-2.5 rounded-xl shadow-2xl">
                      <img src={qrCodeBase64} alt="WhatsApp QR Code" className="w-44 h-44" />
                    </div>
                    {pairingCode && (
                      <p className="text-[9px] text-white/50 font-mono">
                        Code d'association : <span className="font-bold text-white bg-white/10 px-1.5 py-0.5 rounded">{pairingCode}</span>
                      </p>
                    )}
                    <div className="flex items-center justify-center gap-1.5 text-amber-400 text-[9px] font-bold uppercase tracking-widest animate-pulse">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Prêt à scanner
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-2">
                    <Loader2 className="w-8 h-8 text-brand-gold animate-spin mx-auto" />
                    <p className="text-[9px] text-white/40 uppercase tracking-widest font-bold">Initialisation du QR Code...</p>
                  </div>
                )
              ) : (
                <div className="text-center opacity-30 space-y-2">
                  <QrCode className="w-12 h-12 text-white mx-auto" />
                  <p className="text-[9px] uppercase tracking-widest font-bold">Afficheur Vide</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Button 
        onClick={handleSave}
        className="w-full h-14 bg-brand-gold text-black font-bold rounded-xl"
      >
        SAUVEGARDER LES PARAMÈTRES
      </Button>
    </div>
  );
}
