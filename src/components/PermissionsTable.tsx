import { useState, useEffect } from 'react';
import { Check, X, ShieldAlert, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';

type Role = 'admin' | 'manager' | 'support' | 'user';
type Feature = 'customizer' | 'admin_panel' | 'planning_edit' | 'pass_management' | 'users_view';

const ROLES: { id: Role, label: string }[] = [
  { id: 'admin', label: 'Administrateur' },
  { id: 'manager', label: 'Manager' },
  { id: 'support', label: 'Support' },
  { id: 'user', label: 'Membre / Client' }
];

const FEATURES: { id: Feature, label: string }[] = [
  { id: 'customizer', label: 'Édition du site (Textes/Design)' },
  { id: 'admin_panel', label: 'Configurations avancées' },
  { id: 'planning_edit', label: 'Gestion des plannings' },
  { id: 'pass_management', label: 'Validation des Pass QR' },
  { id: 'users_view', label: 'Voir la liste des clients' },
];

const INITIAL_PERMISSIONS: Record<Feature, Record<Role, boolean>> = {
  customizer: { admin: true, manager: true, support: false, user: false },
  admin_panel: { admin: true, manager: false, support: false, user: false },
  planning_edit: { admin: true, manager: true, support: false, user: false },
  pass_management: { admin: true, manager: true, support: true, user: false },
  users_view: { admin: true, manager: true, support: true, user: false },
};

export function PermissionsTable() {
  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadPermissions() {
      try {
        const { data, error } = await supabase
          .from('site_content')
          .select('value')
          .eq('key', 'site_permissions')
          .single();
          
        if (data && data.value) {
          setPermissions(data.value);
        }
      } catch (err) {
        console.error('Error loading permissions:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPermissions();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('site_content')
        .upsert({
          key: 'site_permissions',
          value: permissions,
          updated_by: 'Admin'
        }, { onConflict: 'key' });

      if (error) throw error;
      toast.success("Permissions sauvegardées avec succès !");
    } catch (err: any) {
      toast.error(`Erreur lors de la sauvegarde: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (feature: Feature, role: Role) => {
    // Admin always has access, user usually doesn't modify these here, but let's allow toggling for UI
    if (role === 'admin') return; 

    setPermissions(prev => ({
      ...prev,
      [feature]: {
        ...prev[feature],
        [role]: !prev[feature][role]
      }
    }));
  };

  return (
    <div className="bg-brand-dark-gray/30 p-6 rounded-[32px] border border-white/5 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <ShieldAlert className="w-5 h-5 text-brand-gold" />
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-gold">Tableau des Permissions</h3>
      </div>
      
      <p className="text-xs text-white/50 mb-4">Cochez ou décochez les accès pour définir ce que chaque rôle peut voir et modifier.</p>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-white/10">
              <th className="p-3 text-[10px] font-black uppercase tracking-widest text-white/40">Accès / Fonctionnalités</th>
              {ROLES.map(role => (
                <th key={role.id} className="p-3 text-center text-[10px] font-black uppercase tracking-widest text-brand-gold">
                  {role.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEATURES.map(feature => (
              <tr key={feature.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-3 text-xs font-bold text-white/80">{feature.label}</td>
                {ROLES.map(role => {
                  const hasAccess = permissions[feature.id][role.id];
                  const isAdmin = role.id === 'admin';
                  return (
                    <td key={role.id} className="p-3 text-center">
                      <button 
                        onClick={() => togglePermission(feature.id, role.id)}
                        disabled={isAdmin}
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-all ${
                          hasAccess 
                            ? 'bg-brand-gold/20 text-brand-gold border border-brand-gold/50' 
                            : 'bg-white/5 text-white/20 border border-white/10 hover:border-white/30 hover:text-white/50'
                        } ${isAdmin ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {hasAccess ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="flex justify-end pt-4">
        <Button 
          onClick={handleSave}
          disabled={saving || loading}
          className="bg-brand-gold text-black hover:bg-white text-xs font-black uppercase tracking-widest h-10 rounded-xl px-6"
        >
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enregistrement...</> : 'Enregistrer les permissions'}
        </Button>
      </div>
    </div>
  );
}
