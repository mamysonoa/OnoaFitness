import { useState } from 'react';
import { supabase } from '@/utils/supabase/client';
import { MediaThumbnail } from './MediaThumbnail';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { 
  Home, 
  UserCheck, 
  Layout, 
  Sliders, 
  Save, 
  RotateCcw, 
  ShieldAlert, 
  HelpCircle,
  Settings,
  Heading,
  MapPin,
  Flame,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Globe,
  Menu,
  Search
} from 'lucide-react';
import { toast } from 'sonner';
import { UserRole } from '@/types';

interface CustomizerField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'list';
  defaultValue: string;
}

interface CustomizerSubSection {
  id: string;
  label: string;
  icon: any;
  fields: CustomizerField[];
}

interface CustomizerSection {
  id: string;
  label: string;
  icon: any;
  subsections: CustomizerSubSection[];
}

// All configurable elements with their defaults
const CUSTOMIZER_SECTIONS: CustomizerSection[] = [
  {
    id: 'accueil',
    label: 'Accueil (Landing)',
    icon: Home,
    subsections: [
      {
        id: 'hero',
        label: 'Section Héros',
        icon: Flame,
        fields: [
          { key: 'welcome.hero.title_line1', label: 'Titre Héros Ligne 1', type: 'text', defaultValue: "VOTRE ÉLITE" },
          { key: 'welcome.hero.title_line2', label: 'Titre Héros Ligne 2 (Doré)', type: 'text', defaultValue: "FITNESS" },
          { key: 'welcome.hero.subtitle', label: 'Slogan / Sous-titre', type: 'text', defaultValue: 'Rejoignez notre club et obtenez des séances offertes' },
          { key: 'welcome.hero.btnStart', label: 'Bouton Accès Client', type: 'text', defaultValue: 'Accès Membre' },
          { key: 'welcome.hero.btnStartSub', label: 'Sous-texte Bouton Héros', type: 'text', defaultValue: 'Moins de 20 minutes pour commencer' }
        ]
      },
      {
        id: 'left_panel',
        label: 'Panneau Gauche',
        icon: Layout,
        fields: [
          { key: 'welcome.left.title', label: 'Titre panneau gauche', type: 'text', defaultValue: 'Explorez nos offres' },
          { key: 'welcome.left.desc', label: 'Description', type: 'textarea', defaultValue: 'Découvrez nos installations premium et nos programmes personnalisés.' },
          { key: 'welcome.left.programBtn', label: 'Bouton Voir Programme', type: 'text', defaultValue: 'Voir le programme' },
          { key: 'welcome.left.expertsBtn', label: 'Bouton Nos Experts', type: 'text', defaultValue: 'Nos experts' },
          { key: 'welcome.left.mediaBtn', label: 'Bouton Visite et Media', type: 'text', defaultValue: 'Visite et Media' }
        ]
      },
      {
        id: 'right_panel',
        label: 'Panneau Droit',
        icon: Layout,
        fields: [
          { key: 'welcome.right.title', label: 'Titre panneau droit', type: 'text', defaultValue: 'Actualités & Événements' },
          { key: 'welcome.right.desc', label: 'Description', type: 'textarea', defaultValue: 'Restez informé de nos événements exclusifs et soirées ONOA.' },
          { key: 'welcome.right.share', label: 'Texte Partager Onoa', type: 'text', defaultValue: 'Partager ONOA' },
          { key: 'welcome.right.alreadyMember', label: 'Texte Déjà membre', type: 'text', defaultValue: 'Déjà membre ?' },
          { key: 'welcome.right.socials', label: 'Texte Réseaux sociaux', type: 'text', defaultValue: 'Réseaux sociaux' }
        ]
      },
      {
        id: 'contact',
        label: 'Localisation & Contact',
        icon: MapPin,
        fields: [
          { key: 'welcome.contact.title', label: 'Titre Localisation', type: 'text', defaultValue: 'Localisation' },
          { key: 'welcome.contact.address', label: 'Adresse physique', type: 'textarea', defaultValue: 'Abidjan, Côte d\'Ivoire Djibi, Angr\n8ème Tranche, carrefour EL Béthel' }
        ]
      }
    ]
  },
  {
    id: 'inscription',
    label: 'Inscription',
    icon: UserCheck,
    subsections: [
      {
        id: 'connection',
        label: 'Connexion / Vérification',
        icon: UserCheck,
        fields: [
          { key: 'onboarding.verification.title', label: 'Titre de Vérification', type: 'text', defaultValue: 'Vérification WhatsApp' },
          { key: 'onboarding.verification.desc', label: 'Consigne d\'authentification', type: 'textarea', defaultValue: 'Pour sécuriser votre compte, veuillez envoyer ce code secret à notre assistant virtuel sur WhatsApp.' },
          { key: 'onboarding.verification.btnOpen', label: 'Bouton Ouvrir WhatsApp', type: 'text', defaultValue: 'Ouvrir WhatsApp' },
          { key: 'onboarding.verification.btnSent', label: 'Bouton J\'ai envoyé le code', type: 'text', defaultValue: 'J\'ai envoyé le code' }
        ]
      },
      {
        id: 'priorities',
        label: 'Priorités (Onboarding)',
        icon: Flame,
        fields: [
          { key: 'onboarding.priorities.title', label: 'Titre', type: 'text', defaultValue: 'Quelles sont vos priorités ?' },
          { key: 'onboarding.priorities.desc', label: 'Sous-titre', type: 'textarea', defaultValue: 'Sélectionnez jusqu\'à 3 objectifs pour personnaliser votre expérience.' },
          { key: 'onboarding.priorities.list', label: 'Objectifs', type: 'list', defaultValue: 'perte de poids, remise en forme, mobilité & pilate, musculation, cours collectifs, cardio, récupération, autres' }
        ]
      },
      {
        id: 'congratulations',
        label: 'Félicitations',
        icon: Flame,
        fields: [
          { key: 'onboarding.congratulations.title', label: 'Titre', type: 'text', defaultValue: 'Félicitations !' },
          { key: 'onboarding.congratulations.desc', label: 'Message', type: 'textarea', defaultValue: 'Votre profil a été configuré avec succès.' },
          { key: 'onboarding.congratulations.btn', label: 'Bouton', type: 'text', defaultValue: 'Accéder à mon espace' }
        ]
      }
    ]
  },
  {
    id: 'dashboard',
    label: 'Dashboard Client',
    icon: Layout,
    subsections: [
      {
        id: 'dashboard_left',
        label: 'Panneau Gauche',
        icon: Layout,
        fields: [
          { key: 'dashboard.left.menu1', label: 'Menu 1', type: 'text', defaultValue: 'Accueil' },
          { key: 'dashboard.left.menu2', label: 'Menu 2', type: 'text', defaultValue: 'Mon Profil' }
        ]
      },
      {
        id: 'dashboard_general',
        label: 'Général',
        icon: Layout,
        fields: [
          { key: 'dashboard.planning.title', label: 'Titre Plannings', type: 'text', defaultValue: 'Plannings & Réservations' },
          { key: 'dashboard.goals.title', label: 'Titre Mes Objectifs', type: 'text', defaultValue: 'Mes Objectifs' }
        ]
      },
      {
        id: 'dashboard_support',
        label: 'Assistance & FAQ',
        icon: HelpCircle,
        fields: [
          { key: 'dashboard.support.btn', label: 'Bouton Contact Technique', type: 'text', defaultValue: 'Contact Technique' },
          { key: 'dashboard.support.desc', label: 'Description Contact Technique', type: 'textarea', defaultValue: 'Signaler un problème ou demander une intervention' }
        ]
      },
      {
        id: 'dashboard_settings',
        label: 'Paramètres',
        icon: Settings,
        fields: [
          { key: 'dashboard.settings.title', label: 'Titre', type: 'text', defaultValue: 'Paramètres du compte' },
          { key: 'dashboard.settings.desc', label: 'Description', type: 'textarea', defaultValue: 'Gérez vos préférences et notifications' }
        ]
      }
    ]
  },
  {
    id: 'global',
    label: 'Configuration Globale',
    icon: Settings,
    subsections: [
      {
        id: 'global_config',
        label: 'Paramètres Généraux',
        icon: Sliders,
        fields: [
          { key: 'global.whatsapp', label: 'Numéro WhatsApp Bot/Contact', type: 'text', defaultValue: '2250101352836' },
          { key: 'global.logo.dark', label: 'URL du Logo (Fond Noir)', type: 'text', defaultValue: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsM9qwzbhKrWdUYCfykHfWVdODT5WODYKqng&s' },
          { key: 'global.logo.light', label: 'URL du Logo (Fond Blanc)', type: 'text', defaultValue: '' }
        ]
      }
    ]
  }
];

interface SiteCustomizerProps {
  userRole: UserRole;
  siteContent: Record<string, any>;
  userFullName: string;
}

export function SiteCustomizer({ userRole, siteContent, userFullName }: SiteCustomizerProps) {
  const [activeSectionId, setActiveSectionId] = useState('accueil');
  const [activeSubSectionId, setActiveSubSectionId] = useState('hero');
  const [sidebarsOpen, setSidebarsOpen] = useState(true);
  const [subSidebarOpen, setSubSidebarOpen] = useState(true);
  const [localEdits, setLocalEdits] = useState<Record<string, string>>({});
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isReadOnly = userRole === 'support';

  const activeSection = CUSTOMIZER_SECTIONS.find(s => s.id === activeSectionId) || CUSTOMIZER_SECTIONS[0];
  const activeSubSection = activeSection.subsections.find(sub => sub.id === activeSubSectionId) || activeSection.subsections[0];

  const allFields = CUSTOMIZER_SECTIONS.flatMap(section => 
    section.subsections.flatMap(sub => 
      sub.fields.map(field => ({
        ...field,
        sectionLabel: section.label,
        subLabel: sub.label,
        sectionId: section.id,
        subId: sub.id
      }))
    )
  );

  const searchedFields = searchQuery.trim() !== '' 
    ? allFields.filter(f => {
        const q = searchQuery.toLowerCase();
        const valDefault = String(getFieldValue(f.key) || '').toLowerCase();
        return (
          f.label.toLowerCase().includes(q) ||
          f.key.toLowerCase().includes(q) ||
          f.defaultValue.toLowerCase().includes(q) ||
          valDefault.includes(q)
        );
      })
    : activeSubSection.fields.map(field => ({
        ...field,
        sectionLabel: activeSection.label,
        subLabel: activeSubSection.label,
        sectionId: activeSection.id,
        subId: activeSubSection.id
      }));

  const parseWhatsappNumber = (val: string) => {
    const prefixes = ['225', '33', '221', '228', '229', '233'];
    for (const prefix of prefixes) {
      if (val.startsWith(prefix)) {
        return { prefix: '+' + prefix, phone: val.slice(prefix.length) };
      }
    }
    return { prefix: '+225', phone: val };
  };

  const isPhoneValid = (phone: string) => {
    const digits = phone.replace(/[^0-9]/g, '');
    return digits.length === 8 || digits.length === 10;
  };

  const isDirty = searchQuery.trim() !== ''
    ? searchedFields.some(field => localEdits[`${field.key}_default`] !== undefined)
    : activeSubSection.fields.some(field => localEdits[`${field.key}_default`] !== undefined);

  const handleCellChange = (key: string, val: string) => {
    const dbValue = siteContent[key];
    const existingValue = dbValue && typeof dbValue === 'object' ? dbValue.default || '' : (typeof dbValue === 'string' ? dbValue : '');
    
    if (val === existingValue || (existingValue === '' && val === '')) {
      // Reverted to original
      setLocalEdits(prev => {
        const copy = { ...prev };
        delete copy[`${key}_default`];
        return copy;
      });
    } else {
      setLocalEdits(prev => ({ ...prev, [`${key}_default`]: val }));
    }
  };

  const getFieldValue = (key: string) => {
    const editKey = `${key}_default`;
    if (localEdits[editKey] !== undefined) {
      return localEdits[editKey];
    }
    const dbValue = siteContent[key];
    if (dbValue && typeof dbValue === 'object') {
      return dbValue.default || '';
    }
    if (typeof dbValue === 'string') {
      return dbValue;
    }
    return '';
  };

  const saveRow = async (key: string, defaultValue: string) => {
    if (isReadOnly) {
      toast.error("Action refusée : le rôle Support ne peut pas modifier le contenu du site.");
      return;
    }

    setLoadingKeys(prev => ({ ...prev, [key]: true }));

    try {
      const dbValue = siteContent[key];
      const existingValue = dbValue && typeof dbValue === 'object'
        ? dbValue
        : { default: typeof dbValue === 'string' ? dbValue : '' };

      const valDefault = localEdits[`${key}_default`] !== undefined
        ? localEdits[`${key}_default`]
        : (existingValue.default || '');

      const newValue = {
        ...existingValue,
        default: valDefault
      };

      const { error } = await supabase
        .from('site_content')
        .upsert({
          key,
          value: newValue,
          updated_by: userFullName
        }, { onConflict: 'key' });

      if (error) throw error;
      toast.success(`Champ "${key}" sauvegardé !`);
      
      // Clear local edit for this key so it's no longer "dirty"
      setLocalEdits(prev => {
        const copy = { ...prev };
        delete copy[`${key}_default`];
        return copy;
      });

    } catch (e: any) {
      toast.error(`Erreur: ${e.message}`);
    } finally {
      setLoadingKeys(prev => ({ ...prev, [key]: false }));
    }
  };

  const resetRow = async (key: string) => {
    if (isReadOnly) {
      toast.error("Action refusée : le rôle Support ne peut pas modifier le contenu du site.");
      return;
    }

    if (!confirm(`Voulez-vous supprimer TOUTES les surcharges pour le champ "${key}" ?`)) {
      return;
    }

    setLoadingKeys(prev => ({ ...prev, [key]: true }));

    try {
      const { error } = await supabase
        .from('site_content')
        .delete()
        .eq('key', key);

      if (error) throw error;
      
      // Clear local states
      setLocalEdits(prev => {
        const copy = { ...prev };
        delete copy[`${key}_default`];
        return copy;
      });
      toast.success(`Champ "${key}" réinitialisé aux valeurs par défaut.`);
    } catch (e: any) {
      toast.error(`Erreur: ${e.message}`);
    } finally {
      setLoadingKeys(prev => ({ ...prev, [key]: false }));
    }
  };

  const saveAllSubSection = async () => {
    if (isReadOnly) {
      toast.error("Action refusée : le rôle Support ne peut pas modifier le contenu du site.");
      return;
    }

    setSavingAll(true);
    try {
      const targetFields = searchQuery.trim() !== '' ? searchedFields : activeSubSection.fields;
      const promises = targetFields.map(async (field) => {
        const key = field.key;
        if (localEdits[`${key}_default`] === undefined) return { error: null }; // Only save modified fields

        const dbValue = siteContent[key];
        const existingValue = dbValue && typeof dbValue === 'object'
          ? dbValue
          : { default: typeof dbValue === 'string' ? dbValue : '' };

        const valDefault = localEdits[`${key}_default`];

        const newValue = {
          ...existingValue,
          default: valDefault
        };

        return supabase
          .from('site_content')
          .upsert({
            key,
            value: newValue,
            updated_by: userFullName
          }, { onConflict: 'key' });
      });

      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error && r.error !== null);
      if (errors.length > 0) {
        throw new Error(`${errors.length} champs n'ont pas pu être sauvegardés.`);
      }
      
      // Clear dirty states
      setLocalEdits(prev => {
        const copy = { ...prev };
        targetFields.forEach(f => {
          delete copy[`${f.key}_default`];
        });
        return copy;
      });
      
      toast.success("Toute la section a été sauvegardée avec succès !");
    } catch (e: any) {
      toast.error(`Erreur lors de la sauvegarde: ${e.message}`);
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="relative w-full flex flex-col md:flex-row min-h-[600px] bg-brand-dark-gray/10">
      
      {/* Collapsible Sidebars Container */}
      <div 
        className={`flex flex-col md:flex-row gap-4 shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${
          sidebarsOpen ? 'w-full md:w-auto p-4 sm:p-6 opacity-100' : 'w-0 p-0 opacity-0 pointer-events-none'
        }`}
      >
        {/* 1. Main Category Sidebar */}
        <div className="w-full md:w-[220px] bg-brand-dark-gray/30 rounded-2xl p-4 flex flex-col gap-2 overflow-y-auto no-scrollbar border border-white/5 shadow-xl">
          {CUSTOMIZER_SECTIONS.map(section => {
            const IconComp = section.icon;
            const isActive = activeSectionId === section.id;
            return (
              <button
                key={section.id}
                onClick={() => {
                  setActiveSectionId(section.id);
                  setActiveSubSectionId(section.subsections[0]?.id || '');
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer ${
                  isActive 
                    ? 'bg-brand-gold text-black shadow-lg shadow-brand-gold/10' 
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                <IconComp className="w-4 h-4 shrink-0" />
                <span className="truncate">{section.label}</span>
              </button>
            );
          })}
        </div>

        {/* 2. Sub-Category List */}
        <div className={`bg-brand-dark-gray/20 rounded-2xl flex flex-col gap-2 overflow-y-auto no-scrollbar border border-white/5 shadow-xl transition-all duration-300 ${
          subSidebarOpen ? 'w-full md:w-[220px] p-4' : 'w-full md:w-[60px] p-2 items-center'
        }`}>
          <div className={`flex items-center mb-1 w-full ${subSidebarOpen ? 'justify-between px-2' : 'justify-center'}`}>
            {subSidebarOpen && <h4 className="text-[8px] uppercase tracking-[0.25em] text-brand-gold/50 font-black">Éléments</h4>}
            <button onClick={() => setSubSidebarOpen(!subSidebarOpen)} className="text-white/40 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors">
              {subSidebarOpen ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
          {activeSection.subsections.map(sub => {
            const IconComp = sub.icon;
            const isActive = activeSubSectionId === sub.id;
            return (
              <button
                key={sub.id}
                title={!subSidebarOpen ? sub.label : undefined}
                onClick={() => setActiveSubSectionId(sub.id)}
                className={`flex items-center ${subSidebarOpen ? 'gap-3 px-4 py-2.5' : 'justify-center p-2.5 w-full'} rounded-xl text-left text-[10px] font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  isActive 
                    ? 'bg-white/10 text-brand-gold border border-brand-gold/20' 
                    : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                {subSidebarOpen && <span className="truncate">{sub.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Central Edit Pane (Right) - Adjusts width smoothly */}
      <div className={`flex-1 overflow-hidden flex flex-col p-4 sm:p-6 space-y-6 min-h-[80vh] transition-all duration-300`}>
        
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border pb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setSidebarsOpen(!sidebarsOpen)}
              className={`h-10 w-10 border-white/10 text-brand-gold hover:bg-white/5 rounded-lg cursor-pointer transition-all shrink-0 ${sidebarsOpen ? 'bg-white/5' : ''}`}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div>
              <span className="text-[9px] uppercase tracking-[0.25em] text-brand-gold font-bold block">
                {searchQuery.trim() !== '' ? 'Recherche Globale' : activeSection.label}
              </span>
              <h3 className="text-base sm:text-lg font-black text-white uppercase mt-0.5">
                {searchQuery.trim() !== '' ? `${searchedFields.length} champs trouvés` : activeSubSection?.label}
              </h3>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto self-end sm:self-auto">
            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="text"
                placeholder="Rechercher un mot/phrase..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 bg-black/40 border border-white/10 rounded-xl h-10 text-xs text-white focus:outline-none focus:border-brand-gold w-full"
              />
            </div>

            <div className="flex items-center gap-3 justify-end sm:justify-start">
            {isReadOnly ? (
              <Badge variant="outline" className="border-red-500/30 bg-red-500/10 text-red-400 gap-1.5 uppercase font-bold text-[9px] py-1.5 px-3">
                <ShieldAlert className="w-3.5 h-3.5" />
                Lecture Seule (Support)
              </Badge>
            ) : (
              <Button
                size="sm"
                disabled={savingAll || activeSubSection.fields.length === 0 || !isDirty}
                onClick={saveAllSubSection}
                className={`h-9 text-[9px] uppercase tracking-widest font-black rounded-lg gap-1.5 cursor-pointer transition-all shadow-md ${
                  isDirty 
                    ? 'bg-brand-gold text-black hover:bg-white shadow-brand-gold/20' 
                    : 'bg-white/5 text-white/30 border border-white/10'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                {savingAll ? "Sauvegarde..." : "Sauvegarder tout"}
              </Button>
            )}
          </div>
        </div>
      </div>

        {isReadOnly && (
          <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-2xl flex items-center gap-3 text-red-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <p className="text-xs font-bold uppercase tracking-wider leading-relaxed">
              Le rôle Support est limité à la lecture seule. Seuls les Administrateurs, Gestionnaires et Développeurs peuvent éditer les textes.
            </p>
          </div>
        )}

        {/* Spreadsheet-like Table Grid */}
        <div className="overflow-x-auto overflow-y-auto max-h-[70vh] w-full border border-white/5 rounded-2xl bg-black/40 shadow-inner no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className="sticky top-0 z-10 bg-black/90 backdrop-blur-md shadow-sm">
              <tr className="bg-black/50 border-b border-brand-border">
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold w-[40%]">Texte par défaut</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold w-[50%]">Surcharge personnalisée</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold text-right w-[10%]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {searchedFields.map((field) => {
                const isFieldLoading = loadingKeys[field.key] || false;
                const dbValue = siteContent[field.key];
                const hasAnyOverride = dbValue !== undefined;
                
                const valDefault = getFieldValue(field.key);
                const isRowDirty = localEdits[`${field.key}_default`] !== undefined;

                return (
                  <tr 
                    key={field.key} 
                    className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Column 1: Default Text */}
                    <td className="p-4 align-top space-y-1">
                      <div className="text-[10px] font-black uppercase text-brand-gold/80 tracking-wider">
                        {searchQuery.trim() !== '' ? `${field.sectionLabel} > ${field.subLabel} > ${field.label}` : field.label}
                      </div>
                      <div className="text-xs text-white/50 leading-relaxed max-h-[80px] overflow-y-auto whitespace-pre-wrap font-semibold">
                        {field.defaultValue}
                      </div>
                      {hasAnyOverride && !isRowDirty && (
                        <div className="pt-1">
                          <Badge className="bg-brand-gold/10 text-brand-gold border border-brand-gold/25 text-[7px] uppercase font-mono tracking-widest px-1.5 py-0.5">
                            Sauvegardé
                          </Badge>
                        </div>
                      )}
                      {isRowDirty && (
                        <div className="pt-1">
                          <Badge className="bg-blue-500/10 text-blue-400 border border-blue-500/25 text-[7px] uppercase font-mono tracking-widest px-1.5 py-0.5">
                            Non sauvegardé
                          </Badge>
                        </div>
                      )}
                    </td>

                    {/* Column 2: Override Input */}
                    <td className="p-4 align-top">
                      <div className="flex gap-2">
                        <div className="flex-1">
                          {field.key === 'global.whatsapp' ? (() => {
                            const parsed = parseWhatsappNumber(valDefault);
                            const isValid = isPhoneValid(parsed.phone);
                            return (
                              <div className="space-y-2">
                                <div className="flex gap-2">
                                  <select
                                    disabled={isReadOnly || isFieldLoading}
                                    value={parsed.prefix}
                                    onChange={(e) => {
                                      const newPrefix = e.target.value.replace('+', '');
                                      handleCellChange(field.key, newPrefix + parsed.phone);
                                    }}
                                    className="bg-black/35 border border-white/10 rounded-xl px-2 text-xs text-brand-gold focus:outline-none focus:border-brand-gold font-bold h-10 w-24 shrink-0"
                                  >
                                    <option value="+225">+225 (CIV)</option>
                                    <option value="+33">+33 (FRA)</option>
                                    <option value="+221">+221 (SEN)</option>
                                    <option value="+228">+228 (TGO)</option>
                                    <option value="+229">+229 (BEN)</option>
                                    <option value="+233">+233 (GHA)</option>
                                  </select>
                                  <input
                                    type="text"
                                    disabled={isReadOnly || isFieldLoading}
                                    value={parsed.phone}
                                    onChange={(e) => {
                                      const clean = e.target.value.replace(/[^0-9]/g, '');
                                      const prefixNoPlus = parsed.prefix.replace('+', '');
                                      handleCellChange(field.key, prefixNoPlus + clean);
                                    }}
                                    placeholder="ex: 0102030405"
                                    className={`flex-1 h-10 bg-black/35 border rounded-xl px-3 text-xs text-white placeholder-white/20 focus:outline-none transition-colors disabled:opacity-50 font-medium font-mono ${!isValid && parsed.phone.length > 0 ? 'border-red-500/50 focus:border-red-500' : (isRowDirty ? 'border-brand-gold/50 shadow-[0_0_10px_rgba(255,215,0,0.1)]' : 'border-white/10 focus:border-brand-gold')}`}
                                  />
                                </div>
                                {!isValid && parsed.phone.length > 0 && (
                                  <p className="text-[9px] text-red-400 font-bold uppercase tracking-wider">
                                    Format invalide (doit contenir exactement 8 ou 10 chiffres).
                                  </p>
                                )}
                              </div>
                            );
                          })() : (
                            field.type === 'list' ? (() => {
                              const listItems = valDefault.split(',').map((s: string) => s.trim()).filter(Boolean);
                              return (
                                <div className="space-y-2">
                                  <div className="flex flex-wrap gap-2">
                                    {listItems.map((item: string, idx: number) => (
                                      <div key={idx} className="flex items-center gap-1 bg-black/40 border border-white/10 px-2 py-1.5 rounded-lg">
                                        <input
                                          type="text"
                                          disabled={isReadOnly || isFieldLoading}
                                          value={item}
                                          onChange={(e) => {
                                            const newItems = [...listItems];
                                            newItems[idx] = e.target.value;
                                            handleCellChange(field.key, newItems.join(', '));
                                          }}
                                          className="bg-transparent text-xs text-white focus:outline-none w-24 font-bold capitalize"
                                        />
                                        <button
                                          disabled={isReadOnly || isFieldLoading}
                                          onClick={() => {
                                            const newItems = listItems.filter((_: any, i: number) => i !== idx);
                                            handleCellChange(field.key, newItems.join(', '));
                                          }}
                                          className="text-red-400 hover:text-red-500 hover:bg-red-500/20 rounded p-0.5 transition-colors cursor-pointer"
                                        >
                                          <ShieldAlert className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                    <button
                                      disabled={isReadOnly || isFieldLoading}
                                      onClick={() => {
                                        const newItems = [...listItems, 'Nouvel objectif'];
                                        handleCellChange(field.key, newItems.join(', '));
                                      }}
                                      className="flex items-center justify-center bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold border border-brand-gold/20 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors"
                                    >
                                      + Ajouter
                                    </button>
                                  </div>
                                </div>
                              );
                            })() : field.type === 'textarea' ? (
                              <textarea
                                disabled={isReadOnly || isFieldLoading}
                                value={valDefault}
                                onChange={(e) => handleCellChange(field.key, e.target.value)}
                                placeholder="Saisir la personnalisation..."
                                className={`w-full min-h-[70px] bg-black/35 border rounded-xl p-2.5 text-xs text-white placeholder-white/20 focus:outline-none transition-colors disabled:opacity-50 resize-y font-medium leading-normal ${isRowDirty ? 'border-brand-gold/50 shadow-[0_0_10px_rgba(255,215,0,0.1)]' : 'border-white/10 focus:border-brand-gold'}`}
                              />
                            ) : (
                              <input
                                type="text"
                                disabled={isReadOnly || isFieldLoading}
                                value={valDefault}
                                onChange={(e) => handleCellChange(field.key, e.target.value)}
                                placeholder="Saisir la personnalisation..."
                                className={`w-full h-10 bg-black/35 border rounded-xl px-3 text-xs text-white placeholder-white/20 focus:outline-none transition-colors disabled:opacity-50 font-medium ${isRowDirty ? 'border-brand-gold/50 shadow-[0_0_10px_rgba(255,215,0,0.1)]' : 'border-white/10 focus:border-brand-gold'}`}
                              />
                            )
                          )}
                        </div>
                        {(field.key.includes('url') || field.key.includes('logo') || valDefault.startsWith('http')) && (
                          <MediaThumbnail url={valDefault} />
                        )}
                      </div>
                    </td>

                    {/* Column 3: Actions */}
                    <td className="p-4 align-top text-right">
                      <div className="flex flex-col gap-1.5 items-end justify-start">
                        <Button
                          size="icon"
                          disabled={
                            isReadOnly || 
                            isFieldLoading || 
                            !isRowDirty ||
                            (field.key === 'global.whatsapp' && !isPhoneValid(parseWhatsappNumber(valDefault).phone))
                          }
                          onClick={() => saveRow(field.key, field.defaultValue)}
                          title="Sauvegarder cette ligne"
                          className={`w-8 h-8 rounded-lg cursor-pointer transition-all shadow-sm shrink-0 ${isRowDirty ? 'bg-brand-gold text-black hover:bg-white' : 'bg-white/5 text-white/30 border border-white/10'}`}
                        >
                          <Save className="w-4 h-4" />
                        </Button>
                        {hasAnyOverride && (
                          <Button
                            size="icon"
                            variant="outline"
                            disabled={isReadOnly || isFieldLoading}
                            onClick={() => resetRow(field.key)}
                            title="Réinitialiser la ligne (Effacer la sauvegarde)"
                            className="w-8 h-8 border-red-500/20 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer transition-all shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {searchedFields.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-8 text-center text-white/30 text-xs font-bold uppercase tracking-widest">
                    Aucun champ disponible.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
