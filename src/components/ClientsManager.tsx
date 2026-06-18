import React, { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';
import { Users, Loader2, Search, Smartphone, User, Calendar, Tag, Shield, Mail, ShieldAlert } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QRCodeCanvas } from 'qrcode.react';

interface ClientProfile {
  id: string;
  full_name: string;
  whatsapp: string;
  role: string;
  gender: string;
  age: string;
  goals: any;
  created_at: string;
}

interface ClientPass {
  whatsapp: string;
  status: string;
  expiry_date: string;
  card_name: string;
}

export function ClientsManager() {
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [passes, setPasses] = useState<Record<string, ClientPass>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      // Fetch profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (profilesError) throw profilesError;

      // Fetch passes to map them by whatsapp
      const { data: passesData, error: passesError } = await supabase
        .from('client_passes')
        .select('*');

      if (passesError) throw passesError;

      const passesMap: Record<string, ClientPass> = {};
      passesData?.forEach(p => {
        passesMap[p.whatsapp] = p;
      });

      setClients(profilesData || []);
      setPasses(passesMap);
    } catch (err) {
      console.error("Erreur lors de la récupération des clients:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredClients = clients.filter(c => 
    c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.whatsapp?.includes(searchTerm) ||
    c.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 w-full max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-gold" /> Gestion des Clients
          </h2>
          <p className="text-xs text-white/50 font-medium">Liste des inscrits et état de leurs pass</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <Input 
            placeholder="Rechercher (nom, n°, rôle)..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-black/50 border-white/10 text-white text-xs h-10 rounded-xl focus:border-brand-gold w-full"
          />
        </div>
      </div>

      <Card className="bg-brand-dark-gray/30 border-white/5 rounded-[24px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="bg-black/50 border-b border-brand-border">
              <tr>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold">Client</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold">Contact</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold">Rôle</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold">Objectifs / Profil</th>
                <th className="p-4 text-[9px] uppercase tracking-[0.2em] font-extrabold text-brand-gold">Pass & Statut</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center">
                    <Loader2 className="w-6 h-6 text-brand-gold animate-spin mx-auto" />
                    <p className="text-xs text-white/40 mt-2 uppercase tracking-widest">Chargement des données...</p>
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-white/40 text-sm">
                    Aucun client trouvé.
                  </td>
                </tr>
              ) : (
                filteredClients.map(client => {
                  const pass = passes[client.whatsapp];
                  const d = new Date(client.created_at);
                  const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
                  
                  return (
                    <tr 
                      key={client.id} 
                      onClick={() => { setSelectedClient(client); setShowModal(true); }}
                      className="border-b border-white/5 hover:bg-white/[0.02] transition-colors cursor-pointer"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-brand-gold/10 flex items-center justify-center border border-brand-gold/20 shrink-0">
                            <User className="w-4 h-4 text-brand-gold" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">{client.full_name || 'Inconnu'}</div>
                            <div className="text-[10px] text-white/40 font-mono">Inscrit le {dateStr}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1 text-xs text-white/80 font-mono bg-black/40 px-2 py-1 rounded w-fit">
                          <Smartphone className="w-3 h-3 text-emerald-400" />
                          +{client.whatsapp}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded border ${
                          client.role === 'admin' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                          client.role === 'manager' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          client.role === 'support' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          client.role === 'dev' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                          'bg-white/5 text-white/60 border-white/10'
                        }`}>
                          {client.role || 'client'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="text-[10px] text-white/60 uppercase">
                          {client.age && client.gender && (
                            <div className="mb-1">{client.gender} • {client.age}</div>
                          )}
                          {client.goals?.primary && (
                            <div className="text-brand-gold flex items-center gap-1">
                              <Tag className="w-3 h-3" /> {client.goals.primary}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        {pass ? (
                          <div className="space-y-1">
                            <div className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border inline-block ${
                              pass.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}>
                              {pass.status === 'active' ? 'Pass Actif' : 'Consommé'}
                            </div>
                            <div className="text-[9px] text-white/40">Exp: {pass.expiry_date}</div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-white/30 italic">Aucun pass</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Detail Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-[#0A0A0A] border border-white/10 text-white rounded-[32px] max-w-lg p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
          {selectedClient && (() => {
            const pass = passes[selectedClient.whatsapp];
            const d = new Date(selectedClient.created_at);
            const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
            return (
              <div className="space-y-6">
                <DialogHeader className="text-center sm:text-left flex flex-col items-center sm:items-start">
                  <div className="w-16 h-16 rounded-full bg-brand-gold/10 flex items-center justify-center border border-brand-gold/30 mb-2">
                    <User className="w-8 h-8 text-brand-gold" />
                  </div>
                  <DialogTitle className="text-xl font-black uppercase tracking-wider text-white">
                    {selectedClient.full_name}
                  </DialogTitle>
                  <DialogDescription className="text-brand-gold text-[10px] uppercase tracking-widest font-black">
                    Profil client
                  </DialogDescription>
                </DialogHeader>

                <div className="border-t border-white/5 pt-4 space-y-4">
                  {/* Info Grid */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="opacity-40 uppercase tracking-widest text-[9px] font-bold">Genre</p>
                      <p className="font-bold text-white capitalize mt-0.5">{selectedClient.gender || 'non renseigné'}</p>
                    </div>
                    <div>
                      <p className="opacity-40 uppercase tracking-widest text-[9px] font-bold">Date de naissance (Âge)</p>
                      <p className="font-bold text-white mt-0.5">{selectedClient.age || 'non renseigné'}</p>
                    </div>
                    <div>
                      <p className="opacity-40 uppercase tracking-widest text-[9px] font-bold">Rôle</p>
                      <span className="inline-block bg-white/5 border border-white/10 text-white/70 px-2 py-0.5 rounded text-[10px] uppercase font-mono mt-1">
                        {selectedClient.role || 'client'}
                      </span>
                    </div>
                    <div>
                      <p className="opacity-40 uppercase tracking-widest text-[9px] font-bold">Date d'inscription</p>
                      <p className="font-bold text-white mt-0.5">{dateStr}</p>
                    </div>
                  </div>

                  {/* Contact section */}
                  <div className="bg-white/[0.02] border border-white/5 p-4 rounded-[12%] space-y-3">
                    <h4 className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Contacts & Réseaux</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="opacity-50">WhatsApp principal :</span>
                        <span className="font-mono">+{selectedClient.whatsapp}</span>
                      </div>
                      {selectedClient.secondary_whatsapp && (
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-3.5 h-3.5 text-white/50" />
                          <span className="opacity-50">WhatsApp secondaire :</span>
                          <span className="font-mono">+{selectedClient.secondary_whatsapp}</span>
                        </div>
                      )}
                      {selectedClient.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-sky-400" />
                          <span className="opacity-50">Email :</span>
                          <span className="font-mono">{selectedClient.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Goals */}
                  <div className="space-y-2">
                    <h4 className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Objectifs sélectionnés</h4>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedClient.goals?.primary && (
                        <div className="bg-black/50 border border-brand-border p-2.5 rounded-xl text-xs flex items-center justify-between">
                          <span className="opacity-60 text-[10px] uppercase tracking-widest font-bold">Priorité 1</span>
                          <span className="font-black uppercase text-brand-gold">{selectedClient.goals.primary}</span>
                        </div>
                      )}
                      {selectedClient.goals?.secondary && (
                        <div className="bg-black/50 border border-brand-border p-2.5 rounded-xl text-xs flex items-center justify-between">
                          <span className="opacity-60 text-[10px] uppercase tracking-widest font-bold">Priorité 2</span>
                          <span className="font-bold uppercase text-white/70">{selectedClient.goals.secondary}</span>
                        </div>
                      )}
                      {selectedClient.goals?.tertiary && (
                        <div className="bg-black/50 border border-brand-border p-2.5 rounded-xl text-xs flex items-center justify-between">
                          <span className="opacity-60 text-[10px] uppercase tracking-widest font-bold">Priorité 3</span>
                          <span className="font-bold uppercase text-white/50">{selectedClient.goals.tertiary}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pass Status & QR Code */}
                  <div className="border-t border-white/5 pt-4 space-y-4">
                    <h4 className="text-[9px] uppercase tracking-widest font-black text-brand-gold">État du pass & validation</h4>
                    {pass ? (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-brand-dark-gray/30 p-4 border border-white/5 rounded-2xl">
                        <div className="space-y-1 text-center sm:text-left flex-1">
                          <p className="text-xs font-black text-white">{pass.card_name}</p>
                          <div className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border inline-block ${
                            pass.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {pass.status === 'active' ? 'Pass Actif' : 'Consommé / Épuisé'}
                          </div>
                          {pass.consumed_at && (
                            <p className="text-[9px] text-white/40">Consommé le : {pass.consumed_at}</p>
                          )}
                          <p className="text-[9px] text-white/40">Expiration : {pass.expiry_date}</p>
                          <p className="text-[9px] text-white/30 font-mono">UID: {pass.id}</p>
                        </div>
                        <div className="bg-white p-2.5 rounded-[12%] shrink-0">
                          <QRCodeCanvas 
                            value={pass.id} 
                            size={100}
                            bgColor="#ffffff"
                            fgColor="#000000"
                            level="Q"
                            includeMargin={false}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-white/5 border border-white/5 rounded-2xl text-center text-xs text-white/40 italic">
                        Aucun pass de séance n'est enregistré pour ce numéro WhatsApp.
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button onClick={() => setShowModal(false)} className="bg-brand-gold hover:bg-white text-black font-black uppercase tracking-widest text-xs h-11 px-6 rounded-xl">
                    Fermer
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
