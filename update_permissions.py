import re

with open('src/components/PermissionsTable.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add imports
imports = """import { useState, useEffect } from 'react';
import { Check, X, ShieldAlert, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';"""
content = re.sub(r"import { useState } from 'react';[\s\S]*?import { Button } from '@/components/ui/button';", imports, content)

# Add saving logic
component_body = """export function PermissionsTable() {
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

  const togglePermission = (feature: Feature, role: Role) => {"""
content = re.sub(r"export function PermissionsTable\(\) \{\s*const \[permissions, setPermissions\] = useState\(INITIAL_PERMISSIONS\);\s*const togglePermission = \(feature: Feature, role: Role\) => \{", component_body, content)

# Replace button
old_button = """      <div className="flex justify-end pt-4">
        <Button className="bg-brand-gold text-black hover:bg-white text-xs font-black uppercase tracking-widest h-10 rounded-xl px-6">
          Enregistrer les permissions
        </Button>
      </div>"""
new_button = """      <div className="flex justify-end pt-4">
        <Button 
          onClick={handleSave}
          disabled={saving || loading}
          className="bg-brand-gold text-black hover:bg-white text-xs font-black uppercase tracking-widest h-10 rounded-xl px-6"
        >
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enregistrement...</> : 'Enregistrer les permissions'}
        </Button>
      </div>"""
content = content.replace(old_button, new_button)

with open('src/components/PermissionsTable.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated PermissionsTable to sync with Supabase")
