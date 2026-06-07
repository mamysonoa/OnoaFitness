import { useState } from 'react';
import { AppConfig, MediaItem } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Image as ImageIcon, Link as LinkIcon, CalendarDays, FileText, Video as VideoIcon, Trash2, Plus, ChevronUp, ChevronDown, QrCode, Smartphone, CheckCircle2, RefreshCw } from 'lucide-react';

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

  // WhatsApp QR Code Generation State
  const [isGeneratingQR, setIsGeneratingQR] = useState(false);
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  const handleGenerateQR = async () => {
    setIsGeneratingQR(true);
    setQrError(null);
    setQrCodeBase64(null);
    
    try {
      // Appel au Webhook n8n sécurisé pour ne pas exposer la clé d'API au navigateur
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Erreur lors de la génération. Vérifiez que le webhook n8n est actif.');
      }
      
      const data = await response.json();
      if (data.qrcode && data.qrcode.base64) {
        setQrCodeBase64(data.qrcode.base64);
      } else {
        throw new Error('QR Code introuvable dans la réponse.');
      }
    } catch (err: any) {
      setQrError(err.message || 'Impossible de générer le QR Code.');
    } finally {
      setIsGeneratingQR(false);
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
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded">
              Evolution API
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <h4 className="text-sm font-black text-white uppercase tracking-tight">Appairage de l'assistante</h4>
              <p className="text-[10px] text-white/50 leading-relaxed text-justify">
                Générez le QR Code ci-dessous pour connecter le numéro WhatsApp de l'assistante au serveur cloud. L'assistante doit simplement scanner ce QR code depuis son application WhatsApp (Appareils connectés). 
                <strong>Aucune installation sur son ordinateur n'est requise.</strong>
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

              {qrError && (
                <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl text-red-400 text-[10px] font-bold text-center">
                  {qrError}
                </div>
              )}
            </div>

            <div className="w-full md:w-[250px] bg-black/50 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden">
              {qrCodeBase64 ? (
                <div className="space-y-3 text-center">
                  <div className="bg-white p-2 rounded-xl">
                    <img src={qrCodeBase64} alt="WhatsApp QR Code" className="w-48 h-48" />
                  </div>
                  <div className="flex items-center justify-center gap-1.5 text-emerald-400 text-[9px] font-bold uppercase tracking-widest">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Prêt à scanner
                  </div>
                </div>
              ) : (
                <div className="text-center opacity-30 space-y-2">
                  <QrCode className="w-12 h-12 text-white mx-auto" />
                  <p className="text-[9px] uppercase tracking-widest font-bold">Afficheur Vidé</p>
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
