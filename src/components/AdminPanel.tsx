import React, { useState, useEffect } from 'react';
import { AppConfig, MediaItem, ScheduleItem, Coach } from '@/types';
import { QRCodeCanvas } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Image as ImageIcon, Link as LinkIcon, CalendarDays, FileText, Video as VideoIcon, Trash2, Plus, ChevronUp, ChevronDown, QrCode, Smartphone, CheckCircle2, RefreshCw, LogOut, ExternalLink, ShieldCheck, Loader2, MessageCircle, Settings, Layout, UploadCloud, Users, Edit2 } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';
import { MediaThumbnail } from './MediaThumbnail';
import { PermissionsTable } from './PermissionsTable';
import { toast } from 'sonner';

interface AdminPanelProps {
  config: AppConfig;
  onUpdate: (config: AppConfig) => void;
}

const ADMIN_SECTIONS = [
  {
    id: 'media',
    label: 'Marque & Liens',
    icon: LinkIcon,
    subsections: [
      { id: 'images', label: 'Logos', icon: ImageIcon },
      { id: 'virtual', label: 'Visites Virtuelles & PDF', icon: LinkIcon }
    ]
  },
  {
    id: 'app',
    label: 'Expérience',
    icon: Layout,
    subsections: [
      { id: 'modal', label: 'Modal Programme', icon: Layout },
      { id: 'planning', label: 'Planning Hebdomadaire', icon: CalendarDays },
      { id: 'coaches', label: 'Pages Coachs', icon: Users }
    ]
  },
  {
    id: 'gallery',
    label: 'Galeries',
    icon: ImageIcon,
    subsections: [
      { id: 'videos', label: 'Vidéos', icon: VideoIcon },
      { id: 'photos', label: 'Photos', icon: ImageIcon }
    ]
  },
  {
    id: 'security',
    label: 'Sécurité & Droits',
    icon: ShieldCheck,
    subsections: [
      { id: 'permissions', label: 'Tableau des permissions', icon: ShieldCheck }
    ]
  }
];

export function AdminPanel({ config, onUpdate }: AdminPanelProps) {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);
  const [scheduleJson, setScheduleJson] = useState(JSON.stringify(config.schedule || [], null, 2));
  const [mediaJson, setMediaJson] = useState(JSON.stringify(config.mediaItems || [], null, 2));

  // Visual Builder States
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(() => config.schedule || []);
  const [coachItems, setCoachItems] = useState<Coach[]>(() => config.coaches || []);

  const [newSchedule, setNewSchedule] = useState<Partial<ScheduleItem> & { startTime?: string; endTime?: string }>({ day: 'Lundi', startTime: '18:00', endTime: '19:00', class: '', coach: '' });
  const [newCoach, setNewCoach] = useState<Partial<Coach> & { classesInput?: string }>({ name: '', specialty: '', avatar: '', description: '', instagram: '', classesInput: '' });

  const handleAddSchedule = () => {
    if(!newSchedule.class || !newSchedule.coach || !newSchedule.startTime || !newSchedule.endTime) {
      toast.error("Veuillez renseigner le cours, l'horaire et le coach"); return;
    }
    const newItem: ScheduleItem = {
      id: Math.random().toString(36).substr(2, 9),
      day: newSchedule.day!,
      time: `${newSchedule.startTime} - ${newSchedule.endTime}`,
      class: newSchedule.class!,
      coach: newSchedule.coach!
    };
    const updated = [...scheduleItems, newItem];
    setScheduleItems(updated);
    setLocalConfig({...localConfig, schedule: updated});
    setScheduleJson(JSON.stringify(updated, null, 2));
    setNewSchedule({ day: 'Lundi', startTime: '18:00', endTime: '19:00', class: '', coach: '' });
  };

  const handleDeleteSchedule = (index: number) => {
    const updated = scheduleItems.filter((_, i) => i !== index);
    setScheduleItems(updated);
    setLocalConfig({...localConfig, schedule: updated});
    setScheduleJson(JSON.stringify(updated, null, 2));
  };

  const handleAddCoach = () => {
    if(!newCoach.name || !newCoach.specialty) {
      toast.error("Veuillez renseigner le nom et la spécialité"); return;
    }
    
    const parsedClasses = newCoach.classesInput ? newCoach.classesInput.split(',').map(s => s.trim()).filter(Boolean) : [];

    if (editingCoachIdx !== null) {
      const updated = [...coachItems];
      updated[editingCoachIdx] = {
        ...updated[editingCoachIdx],
        name: newCoach.name!,
        specialty: newCoach.specialty!,
        avatar: newCoach.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + encodeURIComponent(newCoach.name!),
        description: newCoach.description || "",
        instagram: newCoach.instagram || "",
        classes: parsedClasses,
        activities: parsedClasses
      };
      setCoachItems(updated);
      setLocalConfig({...localConfig, coaches: updated});
      setEditingCoachIdx(null);
      setNewCoach({ name: '', specialty: '', avatar: '', description: '', instagram: '', classesInput: '' });
      toast.success("Coach modifié !");
    } else {
      const newItem: Coach = {
        id: Math.random().toString(36).substr(2, 9),
        name: newCoach.name!,
        specialty: newCoach.specialty!,
        avatar: newCoach.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + encodeURIComponent(newCoach.name!),
        description: newCoach.description || "",
        instagram: newCoach.instagram || "",
        classes: parsedClasses,
        activities: parsedClasses,
        schedules: []
      };
      const updated = [...coachItems, newItem];
      setCoachItems(updated);
      setLocalConfig({...localConfig, coaches: updated});
      setNewCoach({ name: '', specialty: '', avatar: '', description: '', instagram: '', classesInput: '' });
      toast.success("Coach ajouté !");
    }
  };

  const handleDeleteCoach = (index: number) => {
    const updated = coachItems.filter((_, i) => i !== index);
    setCoachItems(updated);
    setLocalConfig({...localConfig, coaches: updated});
  };

  // Layout states
  const [activeSectionId, setActiveSectionId] = useState('media');
  const [activeSubSectionId, setActiveSubSectionId] = useState('images');
  const [sidebarsOpen, setSidebarsOpen] = useState(true);

  // Dynamic interactive media state
  const [itemsList, setItemsList] = useState<MediaItem[]>(() => config.mediaItems || []);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<"video" | "photo">("video");
  const [newFormat, setNewFormat] = useState<"9:16" | "16:9" | "1:1">("16:9");
  
  const [activeVideoRatio, setActiveVideoRatio] = useState<'9:16' | '16:9' | '1:1'>('16:9');
  const [activePhotoRatio, setActivePhotoRatio] = useState<'9:16' | '16:9' | '1:1'>('1:1');
  const [newCategory, setNewCategory] = useState("Social");
  const [newDuration, setNewDuration] = useState("0:30");
  const [newUrl, setNewUrl] = useState("");
  const [showExpertMode, setShowExpertMode] = useState(false);
  const [galleryTab, setGalleryTab] = useState<'video' | 'photo'>('video');
  const [editingMediaIdx, setEditingMediaIdx] = useState<number | null>(null);
  const [editingMediaData, setEditingMediaData] = useState<Partial<MediaItem>>({});
  const [editingCoachIdx, setEditingCoachIdx] = useState<number | null>(null);
  
  // Upload states
  const [uploadingState, setUploadingState] = useState<Record<string, boolean>>({});

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const maxSizeBytes = isImage ? 8 * 1024 * 1024 : 25 * 1024 * 1024;
    const maxSizeMb = isImage ? 8 : 25;

    if (file.size > maxSizeBytes) {
      toast.error(`Fichier trop volumineux. La taille maximum autorisée est de ${maxSizeMb} Mo pour ce type de fichier.`);
      return;
    }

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
    onUpdate({ ...localConfig, schedule: scheduleItems, mediaItems: itemsList, coaches: coachItems });
    toast.success("Configurations enregistrées avec succès");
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

            {/* --- MEDIA & LINKS --- */}
            {activeSectionId === 'media' && activeSubSectionId === 'images' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Images et Logos</h3>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      URL du Logo (Fond Noir / Défaut)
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

                  <div className="space-y-2 pt-4 border-t border-white/5">
                    <Label className="text-xs uppercase tracking-widest opacity-50 flex items-center justify-between">
                      URL du Logo (Fond Blanc)
                      <div className="relative cursor-pointer group">
                        <input type="file" onChange={(e) => handleFileUpload(e, 'logoUrlLight')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                        <span className="flex items-center gap-1 text-[10px] text-brand-gold bg-brand-gold/10 px-2 py-1 rounded hover:bg-brand-gold hover:text-black transition-all">
                          {uploadingState['logoUrlLight'] ? <Loader2 className="w-3 h-3 animate-spin"/> : <UploadCloud className="w-3 h-3"/>}
                          Uploader
                        </span>
                      </div>
                    </Label>
                    <Input 
                      value={localConfig.logoUrlLight || ''}
                      onChange={(e) => setLocalConfig({...localConfig, logoUrlLight: e.target.value})}
                      placeholder="Optionnel, utilisé sur fond clair..."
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
                <h3 className="text-lg font-black text-white uppercase tracking-wider mb-6">Planning Hebdomadaire</h3>
                <div className="bg-brand-dark-gray/30 p-6 rounded-[32px] border border-white/5 space-y-6">
                  
                  {/* AJOUTER UN COURS */}
                  <div className="bg-black/40 border border-brand-gold/10 p-5 rounded-2xl space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-widest text-brand-gold mb-2 border-b border-white/5 pb-2">
                      + Ajouter un Cours au Planning
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-10 gap-4">
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Jour</Label>
                        <select value={newSchedule.day} onChange={(e) => setNewSchedule({...newSchedule, day: e.target.value})} className="w-full bg-black border border-brand-border rounded-lg h-11 px-3 text-xs text-white">
                          <option value="Lundi">Lundi</option>
                          <option value="Mardi">Mardi</option>
                          <option value="Mercredi">Mercredi</option>
                          <option value="Jeudi">Jeudi</option>
                          <option value="Vendredi">Vendredi</option>
                          <option value="Samedi">Samedi</option>
                          <option value="Dimanche">Dimanche</option>
                        </select>
                      </div>
                      <div className="space-y-1 md:col-span-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Début</Label>
                        <Input type="time" value={newSchedule.startTime || ''} onChange={(e) => setNewSchedule({...newSchedule, startTime: e.target.value})} className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1 md:col-span-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Fin</Label>
                        <Input type="time" value={newSchedule.endTime || ''} onChange={(e) => setNewSchedule({...newSchedule, endTime: e.target.value})} className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1 md:col-span-3">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50 flex items-center justify-between">
                          Activité / Cours
                          {newSchedule.class && !scheduleItems.some(s => s.class.toLowerCase() === newSchedule.class!.toLowerCase()) && (
                            <span className="text-[8px] bg-brand-gold text-black px-1.5 py-0.5 rounded font-black tracking-widest">+ NOUVEAU</span>
                          )}
                        </Label>
                        <Input list="courseNames" value={newSchedule.class || ''} onChange={(e) => setNewSchedule({...newSchedule, class: e.target.value})} className="bg-black border-brand-border h-11 text-xs" placeholder="Ex: Cross Training" />
                        <datalist id="courseNames">
                          {Array.from(new Set(scheduleItems.map(s => s.class))).map(c => <option key={c} value={c} />)}
                        </datalist>
                      </div>
                      <div className="space-y-1 md:col-span-3">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50 flex items-center justify-between">
                          Coach Principal
                          {newSchedule.coach && !coachItems.some(c => c.name.toLowerCase() === newSchedule.coach!.toLowerCase()) && (
                            <span className="text-[8px] bg-brand-gold text-black px-1.5 py-0.5 rounded font-black tracking-widest">+ NOUVEAU</span>
                          )}
                        </Label>
                        <Input list="coachNames" value={newSchedule.coach || ''} onChange={(e) => setNewSchedule({...newSchedule, coach: e.target.value})} className="bg-black border-brand-border h-11 text-xs" placeholder="Ex: John" />
                        <datalist id="coachNames">
                          {coachItems.map(c => <option key={c.name} value={c.name} />)}
                        </datalist>
                      </div>
                    </div>
                    <Button onClick={handleAddSchedule} className="w-full h-11 bg-brand-gold hover:bg-white text-black font-black uppercase text-[10px] tracking-widest rounded-xl mt-2">
                      Ajouter au Planning
                    </Button>
                  </div>

                  {/* LISTE DES COURS */}
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-brand-gold/10">
                    {scheduleItems.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between border border-white/5 bg-black/35 rounded-xl p-4 hover:border-brand-gold/30 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                           <span className="w-20 text-[10px] font-bold text-brand-gold uppercase tracking-widest">{item.day}</span>
                           <span className="w-16 font-mono text-xs text-white/60">{item.time}</span>
                           <span className="font-black text-sm text-white">{item.class}</span>
                           <span className="text-xs text-white/40 italic">par {item.coach}</span>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteSchedule(idx)} className="text-white/30 hover:text-red-500 hover:bg-red-500/10 h-8 w-8 rounded-full shrink-0">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {scheduleItems.length === 0 && <p className="text-xs text-white/40 text-center py-4">Le planning est vide.</p>}
                  </div>
                  
                  <div className="border-t border-white/5 pt-4">
                    <Button variant="ghost" onClick={() => setShowExpertMode(!showExpertMode)} className="text-[10px] tracking-widest uppercase font-bold text-white/50 hover:text-brand-gold p-0 h-auto">
                      {showExpertMode ? "Masquer l'Éditeur JSON" : "Afficher l'Éditeur JSON Avancé"}
                    </Button>
                    {showExpertMode && (
                      <div className="space-y-2 mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <textarea 
                          value={scheduleJson}
                          onChange={(e) => {
                            setScheduleJson(e.target.value);
                            try {
                              const parsed = JSON.parse(e.target.value);
                              setScheduleItems(parsed);
                              setLocalConfig({...localConfig, schedule: parsed});
                            } catch(e) {}
                          }}
                          className="w-full h-64 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold"
                          spellCheck={false}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* --- COACHES --- */}
            {activeSectionId === 'app' && activeSubSectionId === 'coaches' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="mb-6">
                  <h3 className="text-lg font-black text-white uppercase tracking-wider">Gestionnaire des Pages Coachs</h3>
                  <p className="text-xs text-white/40 mt-1">Configurez ici les profils, réseaux et spécialités pour la "Single Page" de chaque coach.</p>
                </div>
                <div className="bg-brand-dark-gray/30 p-6 rounded-[32px] border border-white/5 space-y-6">
                  
                  <div className={`bg-black/40 border ${editingCoachIdx !== null ? 'border-brand-gold' : 'border-brand-gold/10'} p-5 rounded-2xl space-y-4 transition-colors`}>
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <h4 className="text-xs font-black uppercase tracking-widest text-brand-gold">
                        {editingCoachIdx !== null ? "Modifier le Coach" : "+ Ajouter un Coach"}
                      </h4>
                      {editingCoachIdx !== null && (
                        <Button variant="ghost" size="sm" onClick={() => { setEditingCoachIdx(null); setNewCoach({ name: '', specialty: '', avatar: '', description: '', instagram: '', classesInput: '' }); }} className="h-6 text-[10px] uppercase text-white/50 hover:text-white">Annuler</Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Nom</Label>
                        <Input value={newCoach.name || ''} onChange={(e) => setNewCoach({...newCoach, name: e.target.value})} placeholder="Ex: Jean Dupont" className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Spécialité</Label>
                        <Input value={newCoach.specialty || ''} onChange={(e) => setNewCoach({...newCoach, specialty: e.target.value})} placeholder="Ex: Crossfit, Yoga" className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">URL Photo (Optionnel)</Label>
                        <Input value={newCoach.avatar || ''} onChange={(e) => setNewCoach({...newCoach, avatar: e.target.value})} placeholder="https://..." className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Description courte (Optionnel)</Label>
                        <Input value={newCoach.description || ''} onChange={(e) => setNewCoach({...newCoach, description: e.target.value})} placeholder="Une phrase sur le coach..." className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Instagram (Optionnel)</Label>
                        <Input value={newCoach.instagram || ''} onChange={(e) => setNewCoach({...newCoach, instagram: e.target.value})} placeholder="@coach_handle" className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-widest opacity-50">Disciplines / Cours (Optionnel)</Label>
                        <Input value={newCoach.classesInput || ''} onChange={(e) => setNewCoach({...newCoach, classesInput: e.target.value})} placeholder="Crossfit, Yoga, Boxe (séparés par virgule)" className="bg-black border-brand-border h-11 text-xs" />
                      </div>
                    </div>
                    <Button onClick={handleAddCoach} className={`w-full h-11 ${editingCoachIdx !== null ? 'bg-white' : 'bg-brand-gold'} text-black font-black uppercase text-[10px] tracking-widest rounded-xl mt-2 hover:bg-white/80 transition-colors`}>
                      {editingCoachIdx !== null ? "Valider les modifications" : "Enregistrer le Coach"}
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-brand-gold/10">
                    {coachItems.map((coach, idx) => (
                      <div key={coach.id} className="flex items-center gap-4 border border-white/5 bg-black/35 rounded-xl p-4 hover:border-brand-gold/30 transition-colors">
                         <img src={coach.avatar} alt={coach.name} className="w-14 h-14 rounded-full border-2 border-brand-gold/20 object-cover shrink-0" />
                         <div className="flex-1 min-w-0">
                           <h5 className="text-sm font-black text-white uppercase truncate">{coach.name}</h5>
                           <p className="text-[10px] text-brand-gold uppercase tracking-widest truncate">{coach.specialty}</p>
                           {coach.description && <p className="text-[10px] text-white/40 truncate mt-1">{coach.description}</p>}
                         </div>
                         <div className="flex items-center gap-1 shrink-0">
                           <Button variant="ghost" size="icon" onClick={() => {
                             setNewCoach({ ...coach, classesInput: coach.classes ? coach.classes.join(', ') : '' });
                             setEditingCoachIdx(idx);
                           }} className="text-white/40 hover:text-white hover:bg-white/10 h-8 w-8 rounded-full">
                             <Edit2 className="w-3.5 h-3.5" />
                           </Button>
                           <Button variant="ghost" size="icon" onClick={() => handleDeleteCoach(idx)} className="text-white/30 hover:text-red-500 hover:bg-red-500/10 h-8 w-8 rounded-full shrink-0">
                             <Trash2 className="w-4 h-4" />
                           </Button>
                         </div>
                      </div>
                    ))}
                    {coachItems.length === 0 && <p className="text-xs text-white/40 text-center py-4 md:col-span-2">Aucun coach renseigné.</p>}
                  </div>

                </div>
              </div>
            )}

            {/* --- MEDIA GALLERY: VIDEOS --- */}
            {activeSectionId === 'gallery' && activeSubSectionId === 'videos' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-white uppercase tracking-wider">Vidéos</h3>
                  <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/20 px-3 py-1 rounded-full font-mono">
                    {itemsList.filter(x => x.type === 'video').length} Vidéos
                  </span>
                </div>
                
                <div className="bg-brand-dark-gray/30 p-6 rounded-2xl border border-white/5 space-y-6">
                  
                  {/* Selector for Video Format */}
                  <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/5">
                    {['9:16', '16:9', '1:1'].map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setActiveVideoRatio(ratio as any)}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          activeVideoRatio === ratio ? 'bg-brand-gold text-black shadow-[0_0_20px_rgba(199,162,124,0.3)]' : 'text-white/40 hover:text-white'
                        }`}
                      >
                        Format {ratio}
                      </button>
                    ))}
                  </div>

                  {/* Upload Block */}
                  <div className="bg-black/40 border border-brand-gold/10 p-5 rounded-xl space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-widest text-brand-gold border-b border-white/5 pb-2">
                      + Uploader une Vidéo ({activeVideoRatio})
                    </h4>
                    
                    <div className="relative border-2 border-dashed border-brand-gold/30 rounded-3xl p-10 flex flex-col items-center justify-center text-center bg-brand-gold/5 hover:bg-brand-gold/10 transition-colors cursor-pointer group">
                      <input type="file" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if(!file) return;
                        setUploadingState(prev => ({ ...prev, galleryVideoUrl: true }));
                        try {
                          const fileExt = file.name.split('.').pop();
                          const cleanName = Math.random().toString(36).substring(2, 15);
                          const path = `uploads/video_${cleanName}_${Date.now()}.${fileExt}`;
                          const { error } = await supabase.storage.from('assets').upload(path, file);
                          if(error) throw error;
                          const { data } = supabase.storage.from('assets').getPublicUrl(path);
                          
                          const newItem: MediaItem = {
                            title: file.name,
                            type: "video",
                            format: activeVideoRatio,
                            category: "Portfolio",
                            duration: "Auto",
                            url: data.publicUrl
                          };
                          const updated = [newItem, ...itemsList];
                          setItemsList(updated);
                          setMediaJson(JSON.stringify(updated, null, 2));
                          toast.success("Vidéo ajoutée avec succès !");
                        } catch(err: any) {
                          toast.error("Erreur d'upload: " + err.message + ". Le bucket 'assets' est-il créé et public ?");
                        } finally {
                          setUploadingState(prev => ({ ...prev, galleryVideoUrl: false }));
                        }
                      }} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept="video/*" />
                      
                      {uploadingState['galleryVideoUrl'] ? (
                        <Loader2 className="w-12 h-12 text-brand-gold animate-spin mb-4" />
                      ) : (
                        <UploadCloud className="w-12 h-12 text-brand-gold mb-4 group-hover:scale-110 transition-transform" />
                      )}
                      <h4 className="text-base font-black text-brand-gold uppercase tracking-widest mb-2">Cliquez pour ajouter une vidéo</h4>
                      <p className="text-xs text-white/50 max-w-sm">La vidéo sera ajoutée à votre galerie dans le format {activeVideoRatio}.</p>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-brand-gold/10">
                    {itemsList.map((item, idx) => ({ item, idx })).filter(x => x.item.type === 'video' && (x.item.format || '16:9') === activeVideoRatio).map(({ item, idx }) => (
                      editingMediaIdx === idx ? (
                        <div key={idx} className="bg-black/60 border border-brand-gold/30 rounded-xl p-4 space-y-3">
                          <h5 className="text-[10px] text-brand-gold uppercase font-black tracking-widest">Modifier la Vidéo</h5>
                          <div className="space-y-2">
                            <Input value={editingMediaData.title || ''} onChange={e => setEditingMediaData({...editingMediaData, title: e.target.value})} className="h-9 text-xs bg-black" placeholder="Titre" />
                            <Input value={editingMediaData.category || ''} onChange={e => setEditingMediaData({...editingMediaData, category: e.target.value})} className="h-9 text-xs bg-black" placeholder="Libellé/Catégorie" />
                            <Input value={editingMediaData.url || ''} onChange={e => setEditingMediaData({...editingMediaData, url: e.target.value})} className="h-9 text-xs bg-black" placeholder="URL Vidéo" />
                          </div>
                          <div className="flex justify-end gap-2 pt-2">
                            <Button size="sm" variant="ghost" onClick={() => setEditingMediaIdx(null)} className="h-8">Annuler</Button>
                            <Button size="sm" onClick={() => {
                                const updated = [...itemsList];
                                updated[idx] = { ...updated[idx], ...editingMediaData };
                                setItemsList(updated);
                                setMediaJson(JSON.stringify(updated, null, 2));
                                setEditingMediaIdx(null);
                            }} className="h-8 bg-brand-gold text-black hover:bg-white">Valider</Button>
                          </div>
                        </div>
                      ) : (
                        <div key={idx} className="group flex items-center justify-between border border-white/5 bg-black/35 hover:border-brand-gold/35 rounded-xl p-3 transition-all">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <MediaThumbnail url={item.url} className="w-12 h-12" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h5 className="text-xs text-white font-black uppercase tracking-tight truncate">{item.title}</h5>
                                <span className="text-[8px] uppercase tracking-widest text-[#C7A27C] bg-brand-gold/5 px-1.5 py-0.5 rounded border border-brand-gold/10">{item.category}</span>
                              </div>
                              <p className="text-[10px] text-white/40 font-mono truncate">{item.url}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-3">
                            <Button variant="ghost" size="icon" onClick={() => { setEditingMediaData(item); setEditingMediaIdx(idx); }} className="w-8 h-8 rounded-full text-white/40 hover:text-white hover:bg-white/10"><Edit2 className="w-3.5 h-3.5" /></Button>
                            <Button variant="ghost" size="icon" disabled={idx === 0} onClick={() => handleMoveItem(idx, 'up')} className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"><ChevronUp className="w-4 h-4" /></Button>
                            <Button variant="ghost" size="icon" disabled={idx === itemsList.length - 1} onClick={() => handleMoveItem(idx, 'down')} className="w-8 h-8 rounded-full text-white/40 hover:text-brand-gold disabled:opacity-10"><ChevronDown className="w-4 h-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(idx)} className="w-8 h-8 rounded-full text-white/40 hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* --- MEDIA GALLERY: PHOTOS --- */}
            {activeSectionId === 'gallery' && activeSubSectionId === 'photos' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-white uppercase tracking-wider">Photos</h3>
                  <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/20 px-3 py-1 rounded-full font-mono">
                    {itemsList.filter(x => x.type === 'photo').length} Photos
                  </span>
                </div>
                
                <div className="bg-brand-dark-gray/30 p-8 rounded-[32px] border border-white/5 space-y-8">
                  {/* Selector for Photo Format */}
                  <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-white/5 mb-6">
                    {['9:16', '16:9', '1:1'].map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setActivePhotoRatio(ratio as any)}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          activePhotoRatio === ratio ? 'bg-brand-gold text-black shadow-[0_0_20px_rgba(199,162,124,0.3)]' : 'text-white/40 hover:text-white'
                        }`}
                      >
                        Format {ratio}
                      </button>
                    ))}
                  </div>

                  {/* ESPACE D'UPLOAD ERGONOMIQUE */}
                  <div className="relative border-2 border-dashed border-brand-gold/30 rounded-3xl p-10 flex flex-col items-center justify-center text-center bg-brand-gold/5 hover:bg-brand-gold/10 transition-colors cursor-pointer group">
                    <input type="file" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if(!file) return;
                      setUploadingState(prev => ({ ...prev, galleryUrl: true }));
                      try {
                        const fileExt = file.name.split('.').pop();
                        const cleanName = Math.random().toString(36).substring(2, 15);
                        const path = `uploads/photo_${cleanName}_${Date.now()}.${fileExt}`;
                        const { error } = await supabase.storage.from('assets').upload(path, file);
                        if(error) throw error;
                        const { data } = supabase.storage.from('assets').getPublicUrl(path);
                        
                        // Auto-add photo to gallery
                        const newItem: MediaItem = {
                          title: file.name,
                          type: "photo",
                          format: activePhotoRatio,
                          category: "Portfolio",
                          duration: "HD",
                          url: data.publicUrl
                        };
                        const updated = [newItem, ...itemsList];
                        setItemsList(updated);
                        setMediaJson(JSON.stringify(updated, null, 2));
                        toast.success(`Photo ajoutée avec succès (Format ${activePhotoRatio}) !`);
                      } catch(err: any) {
                        toast.error("Erreur d'upload: " + err.message + ". Le bucket 'assets' est-il créé et public ?");
                      } finally {
                        setUploadingState(prev => ({ ...prev, galleryUrl: false }));
                      }
                    }} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept="image/*" />
                    
                    {uploadingState['galleryUrl'] ? (
                      <Loader2 className="w-12 h-12 text-brand-gold animate-spin mb-4" />
                    ) : (
                      <UploadCloud className="w-12 h-12 text-brand-gold mb-4 group-hover:scale-110 transition-transform" />
                    )}
                    <h4 className="text-base font-black text-brand-gold uppercase tracking-widest mb-2">Cliquez pour ajouter une photo</h4>
                    <p className="text-xs text-white/50 max-w-sm">La photo sera enregistrée au format {activePhotoRatio}.</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-brand-gold/10">
                    {itemsList.map((item, idx) => ({ item, idx })).filter(x => x.item.type === 'photo').map(({ item, idx }) => (
                      editingMediaIdx === idx ? (
                        <div key={idx} className="col-span-2 md:col-span-4 bg-black/40 border border-brand-gold/30 p-4 rounded-xl space-y-2">
                          <Label className="text-[10px] uppercase text-brand-gold font-black">Modifier l'URL de la photo</Label>
                          <Input value={editingMediaData.url || ''} onChange={e => setEditingMediaData({...editingMediaData, url: e.target.value})} className="bg-black text-xs h-10 border-white/10" placeholder="URL de la photo" />
                          <div className="flex justify-end gap-2 pt-2">
                            <Button size="sm" variant="ghost" onClick={() => setEditingMediaIdx(null)}>Annuler</Button>
                            <Button size="sm" onClick={() => {
                                const updated = [...itemsList];
                                updated[idx] = { ...updated[idx], url: editingMediaData.url || '' };
                                setItemsList(updated);
                                setMediaJson(JSON.stringify(updated, null, 2));
                                setEditingMediaIdx(null);
                            }} className="bg-brand-gold text-black hover:bg-white">Valider</Button>
                          </div>
                        </div>
                      ) : (
                        <div key={idx} className="group relative aspect-square rounded-xl overflow-hidden border border-white/10 bg-black">
                          <MediaThumbnail url={item.url} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-row items-center justify-center gap-4">
                             <Button size="icon" variant="secondary" onClick={(e) => { e.stopPropagation(); setEditingMediaData({ url: item.url }); setEditingMediaIdx(idx); }} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/30 text-white"><Edit2 className="w-4 h-4" /></Button>
                             <Button size="icon" variant="destructive" onClick={(e) => { e.stopPropagation(); handleDeleteItem(idx); }} className="w-10 h-10 rounded-full bg-red-500/80 hover:bg-red-500 text-white"><Trash2 className="w-4 h-4" /></Button>
                          </div>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* --- SECURITY & PERMISSIONS --- */}
            {activeSectionId === 'security' && activeSubSectionId === 'permissions' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-4">
                <PermissionsTable />
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
