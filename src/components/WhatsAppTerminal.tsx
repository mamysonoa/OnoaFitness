import React, { useState, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { RefreshCw, QrCode, ShieldCheck, Loader2, LogOut, ExternalLink, Smartphone } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { UserProfile } from '@/types';
import { supabase } from '@/utils/supabase/client';

export function WhatsAppTerminal({ user }: { user: UserProfile }) {
  const [isGeneratingQR, setIsGeneratingQR] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [qrCodeRaw, setQrCodeRaw] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<'close' | 'connecting' | 'open' | 'loading'>('loading');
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


  const checkStatus = async (isPoll = false) => {
    try {
      await saveSessionInfo(`${user.fullName} (${user.role})`);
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
    const cancelled = sessionStorage.getItem('whatsapp_qr_cancelled');
    if (cancelled === 'true') {
      setConnectionState('close');
    } else {
      checkStatus();
    }
    loadSessionInfo();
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
    sessionStorage.removeItem('whatsapp_qr_cancelled');
    
    try {
      await saveSessionInfo(`${user.fullName} (${user.role})`);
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
    sessionStorage.setItem('whatsapp_qr_cancelled', 'true');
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
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-brand-gold" />
          <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">TERMINAL DE CONNEXION BOT WHATSAPP</h2>
        </div>
        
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
      </div>

      <div className="bg-brand-dark-gray/30 p-6 md:p-10 rounded-[32px] border border-white/5 flex flex-col md:flex-row gap-8">
        <div className="flex-1 space-y-6">
          <h4 className="text-xl font-black text-white uppercase tracking-tight">Appairage de l'assistante (Évolution API)</h4>
          
          {connectionState === 'loading' && (
            <div className="flex flex-col items-center justify-center py-10 space-y-3 border border-white/5 rounded-2xl bg-black/20">
              <Loader2 className="w-10 h-10 text-brand-gold animate-spin" />
              <p className="text-xs text-white/50 uppercase font-bold tracking-widest">Vérification de la connexion WhatsApp avec Render...</p>
            </div>
          )}

          {connectionState === 'close' && (
            <>
              <p className="text-sm text-white/50 leading-relaxed text-justify bg-black/40 p-4 rounded-xl border border-white/5">
                Générez le QR Code ci-dessous pour connecter le numéro WhatsApp de l'assistante au serveur cloud. L'assistante doit simplement scanner ce QR code depuis son application WhatsApp (Appareils connectés). 
                <strong className="text-brand-gold block mt-2"> Aucune installation sur son ordinateur n'est requise.</strong>
              </p>
              
              <Button 
                onClick={handleGenerateQR}
                disabled={isGeneratingQR}
                className="w-full h-14 bg-[#25D366] hover:bg-[#1DA851] text-white font-black uppercase text-xs tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(37,211,102,0.3)] flex items-center justify-center gap-2"
              >
                {isGeneratingQR ? (
                  <><RefreshCw className="w-5 h-5 animate-spin" /> GÉNÉRATION EN COURS...</>
                ) : (
                  <><QrCode className="w-5 h-5" /> GÉNÉRER LE QR CODE</>
                )}
              </Button>
            </>
          )}

          {connectionState === 'connecting' && (
            <div className="space-y-4">
              <p className="text-sm text-white/50 leading-relaxed text-justify bg-black/40 p-4 rounded-xl border border-white/5">
                Veuillez scanner le QR Code affiché à droite avec l'application WhatsApp de votre téléphone (<strong>Appareils connectés &gt; Connecter un appareil</strong>).
              </p>
              <p className="text-xs text-brand-gold/80 font-bold bg-brand-gold/5 border border-brand-gold/10 p-4 rounded-xl flex items-center gap-3">
                <RefreshCw className="w-4 h-4 animate-spin text-brand-gold" />
                En attente du scan de votre téléphone (mise à jour automatique)...
              </p>
              <Button 
                onClick={handleDisconnect}
                disabled={isDisconnecting}
                variant="outline"
                className="w-full h-12 border-white/10 hover:border-red-500/30 text-white/60 hover:text-red-400 text-xs font-bold uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all"
              >
                Annuler la tentative
              </Button>
            </div>
          )}

          {connectionState === 'open' && (
            <div className="space-y-6">
              <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl space-y-3">
                <div className="flex items-center gap-3 text-emerald-400 text-sm font-black uppercase tracking-tight">
                  <ShieldCheck className="w-6 h-6" /> BOT CONNECTÉ ET ACTIF
                </div>
                {connectedBy && (
                  <div className="text-xs text-white/80 bg-black/40 p-2 rounded-xl border border-white/10 font-bold uppercase tracking-wider">
                    Session ouverte par : <span className="text-brand-gold">{connectedBy}</span>
                  </div>
                )}
                <p className="text-xs text-white/60 leading-relaxed">
                  L'authentification et les notifications automatiques vers les clients sont fonctionnelles. L'assistante peut désormais lire et répondre aux messages de manière automatisée via n8n et Évolution API.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => window.open('https://web.whatsapp.com', '_blank')}
                  className="flex-1 h-14 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-xs tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-5 h-5" /> OUVRIR WHATSAPP WEB
                </Button>
                <Button 
                  onClick={handleDisconnect}
                  disabled={isDisconnecting}
                  className="h-14 bg-red-950/40 hover:bg-red-500 border border-red-500/20 hover:border-transparent text-red-400 hover:text-white font-black uppercase text-xs tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 px-6"
                >
                  {isDisconnecting ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    <LogOut className="w-5 h-5" />
                  )}
                  DÉCONNECTER
                </Button>
              </div>
            </div>
          )}

          {qrError && (
            <div className="p-4 bg-red-950/30 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold text-center">
              {qrError}
            </div>
          )}
        </div>

        {/* Right side display: QR Code / Connected Info */}
        <div className="w-full md:w-[350px] bg-black/50 border border-white/5 rounded-[24px] p-8 flex flex-col items-center justify-center min-h-[350px] relative overflow-hidden shadow-inner">
          {connectionState === 'open' ? (
            <div className="text-center space-y-4 animate-in fade-in zoom-in duration-300">
              <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.2)]">
                <ShieldCheck className="w-12 h-12" />
              </div>
              <p className="text-xs text-white/50 uppercase tracking-widest font-black">Liaison Établie</p>
              <p className="text-[10px] text-white/30 font-mono">OnoaBot est actif et prêt</p>
            </div>
          ) : connectionState === 'connecting' ? (
            qrCodeRaw ? (
              <div className="space-y-4 text-center animate-in fade-in zoom-in duration-300">
                <div className="bg-white p-4 rounded-2xl shadow-2xl flex items-center justify-center border-4 border-white/10">
                  <QRCodeCanvas 
                    value={qrCodeRaw}
                    size={220}
                    level="L"
                    includeMargin={false}
                  />
                </div>
                {pairingCode && (
                  <p className="text-xs text-white/50 font-mono">
                    Code d'association : <span className="font-bold text-white bg-white/10 px-2 py-1 rounded text-sm">{pairingCode}</span>
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 text-amber-400 text-[10px] font-bold uppercase tracking-widest animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" /> Prêt à scanner
                </div>
              </div>
            ) : qrCodeBase64 ? (
              <div className="space-y-4 text-center animate-in fade-in zoom-in duration-300">
                <div className="bg-white p-4 rounded-2xl shadow-2xl border-4 border-white/10">
                  <img src={qrCodeBase64} alt="WhatsApp QR Code" className="w-56 h-56" />
                </div>
                {pairingCode && (
                  <p className="text-xs text-white/50 font-mono">
                    Code d'association : <span className="font-bold text-white bg-white/10 px-2 py-1 rounded text-sm">{pairingCode}</span>
                  </p>
                )}
                <div className="flex items-center justify-center gap-2 text-amber-400 text-[10px] font-bold uppercase tracking-widest animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" /> Prêt à scanner
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <Loader2 className="w-10 h-10 text-brand-gold animate-spin mx-auto" />
                <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Initialisation du QR Code...</p>
              </div>
            )
          ) : (
            <div className="text-center opacity-30 space-y-3">
              <QrCode className="w-16 h-16 text-white mx-auto" />
              <p className="text-[10px] uppercase tracking-widest font-bold text-white/70">Afficheur Virtuel</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
