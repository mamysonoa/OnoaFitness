import { useState } from 'react';
import { AppConfig } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Image as ImageIcon, Link as LinkIcon, CalendarDays, FileText, Video as VideoIcon } from 'lucide-react';

interface AdminPanelProps {
  config: AppConfig;
  onUpdate: (config: AppConfig) => void;
}

export function AdminPanel({ config, onUpdate }: AdminPanelProps) {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);
  const [scheduleJson, setScheduleJson] = useState(JSON.stringify(config.schedule || [], null, 2));
  const [mediaJson, setMediaJson] = useState(JSON.stringify(config.mediaItems || [], null, 2));

  const handleSave = () => {
    try {
      const parsedSchedule = JSON.parse(scheduleJson);
      const parsedMedia = JSON.parse(mediaJson);
      onUpdate({ ...localConfig, schedule: parsedSchedule, mediaItems: parsedMedia });
    } catch (e) {
      alert("Le format JSON du planning ou des médias est invalide.");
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
        <CardHeader>
          <CardTitle className="text-brand-gold flex items-center gap-2">
            <VideoIcon className="w-5 h-5" />
            Gestion des Vidéos & Médias (Galerie)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label className="text-[10px] uppercase tracking-widest opacity-50">Éditeur JSON Médias</Label>
            <textarea 
              value={mediaJson}
              onChange={(e) => setMediaJson(e.target.value)}
              className="w-full h-64 bg-black border border-brand-border rounded-xl p-4 text-xs font-mono text-white/80 focus:outline-none focus:border-brand-gold"
              spellCheck={false}
            />
            <p className="text-[10px] text-white/40">Propriétés de chaque élément : format ("16:9" | "1:1" | "9:16"), type ("video" | "photo"), title, category, duration, url</p>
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
