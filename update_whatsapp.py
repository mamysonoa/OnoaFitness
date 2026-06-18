import re

with open('src/components/WhatsAppTerminal.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add UserProfile to imports
if 'UserProfile' not in content:
    content = content.replace("import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';", "import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';\nimport { UserProfile } from '@/types';\nimport { supabase } from '@/utils/supabase/client';")

# Update function signature
content = content.replace("export function WhatsAppTerminal() {", "export function WhatsAppTerminal({ user }: { user: UserProfile }) {")

# Add connectedBy state
if 'const [connectedBy, setConnectedBy]' not in content:
    state_insert = """  const [connectionState, setConnectionState] = useState<'close' | 'connecting' | 'open' | 'loading'>('loading');
  const [connectedBy, setConnectedBy] = useState<string | null>(null);

  const loadSessionInfo = async () => {
    try {
      const { data } = await supabase.from('site_content').select('value').eq('key', 'whatsapp_session_info').single();
      if (data && data.value) setConnectedBy(data.value);
    } catch (e) { }
  };

  const saveSessionInfo = async (info: string | null) => {
    try {
      await supabase.from('site_content').upsert({ key: 'whatsapp_session_info', value: info, updated_by: user.fullName }, { onConflict: 'key' });
      setConnectedBy(info);
    } catch (e) { }
  };
"""
    content = content.replace("  const [connectionState, setConnectionState] = useState<'close' | 'connecting' | 'open' | 'loading'>('loading');", state_insert)

# Load session info on mount
content = content.replace("  useEffect(() => {\n    checkStatus();\n  }, []);", "  useEffect(() => {\n    checkStatus();\n    loadSessionInfo();\n  }, []);")

# Save session when generating QR
handle_gen = """    try {
      await saveSessionInfo(`${user.fullName} (${user.role})`);
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {"""
content = content.replace("""    try {
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {""", handle_gen)

# Save session null when disconnecting gracefully, and handle silent fail
handle_disc = """  const handleDisconnect = async () => {
    if (!confirm('Voulez-vous vraiment déconnecter et supprimer la session WhatsApp actuelle ?')) return;
    setIsDisconnecting(true);
    setQrError(null);
    try {
      const response = await fetch('https://n8n-5s3f.onrender.com/webhook/generate-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' })
      });
      // We don't care if it throws, we just reset it locally to avoid blocking
      try { await response.json(); } catch(e) {}
    } catch (err: any) {
      console.log('Silent disconnect error:', err);
    } finally {
      await saveSessionInfo(null);
      setConnectionState('close');
      setQrCodeBase64(null);
      setQrCodeRaw(null);
      setPairingCode(null);
      setIsDisconnecting(false);
    }
  };"""

content = re.sub(r"  const handleDisconnect = async \(\) => \{[\s\S]*?  \};\n", handle_disc + "\n", content)

# Change UI to show connectedBy
connected_ui = """                <div className="flex items-center gap-3 text-emerald-400 text-sm font-black uppercase tracking-tight">
                  <ShieldCheck className="w-6 h-6" /> BOT CONNECTÉ ET ACTIF
                </div>
                {connectedBy && (
                  <div className="text-xs text-white/80 bg-black/40 p-2 rounded-xl border border-white/10 font-bold uppercase tracking-wider">
                    Session ouverte par : <span className="text-brand-gold">{connectedBy}</span>
                  </div>
                )}
                <p className="text-xs text-white/60 leading-relaxed">"""

content = content.replace("""                <div className="flex items-center gap-3 text-emerald-400 text-sm font-black uppercase tracking-tight">
                  <ShieldCheck className="w-6 h-6" /> BOT CONNECTÉ ET ACTIF
                </div>
                <p className="text-xs text-white/60 leading-relaxed">""", connected_ui)

with open('src/components/WhatsAppTerminal.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated WhatsAppTerminal")
