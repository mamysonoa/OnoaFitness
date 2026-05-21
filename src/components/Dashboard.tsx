import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { UserProfile, AppConfig } from '@/types';
import { 
  Calendar, 
  ClipboardList, 
  Tag, 
  PartyPopper, 
  Instagram, 
  MessageCircle, 
  Globe, 
  Camera, 
  LogOut, 
  Bell, 
  ChevronRight, 
  TrendingUp, 
  User, 
  Target,
  ShieldCheck,
  Zap,
  Users,
  Settings,
  Database,
  Trophy
 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { DASHBOARD_ITEMS, MOCK_PROMOTIONS } from '@/constants';
import { AdminPanel } from './AdminPanel';

interface DashboardProps {
  user: UserProfile;
  config: AppConfig;
  onLogout: () => void;
  onUpdateConfig: (config: AppConfig) => void;
}

const ICON_MAP: Record<string, any> = {
  Calendar,
  ClipboardList,
  Tag,
  PartyPopper,
  Instagram,
  MessageCircle,
  Globe,
  Camera,
  TrendingUp,
  User,
  Target,
};

export function Dashboard({ user, config, onLogout, onUpdateConfig }: DashboardProps) {
  const [activeTab, setActiveTab] = useState('home');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const isAdmin = user.role === 'admin';

  const scrollToTop = () => {
    const viewport = document.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport) viewport.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="h-full w-full bg-black flex flex-col overflow-hidden text-foreground">
      {/* Header */}
      <header className="px-6 py-6 sm:px-8 flex items-center justify-between z-20 bg-black/60 backdrop-blur-md border-b border-white/5 sticky top-0">
        <div className="flex flex-col">
          <div className="text-xl font-black tracking-[0.3em] text-brand-gold">ONOA</div>
          <div className="text-[8px] uppercase tracking-[0.2em] opacity-40">Club Privé • Abidjan</div>
        </div>
        <div className="flex items-center gap-3">
          <button className="relative w-10 h-10 flex items-center justify-center text-white/40 hover:text-white transition-colors">
            <Bell className="w-5 h-5" />
            <div className="absolute top-2 right-2 w-2 h-2 bg-brand-gold rounded-full border-2 border-black" />
          </button>
          <Button onClick={onLogout} variant="secondary" size="icon" className="rounded-full w-10 h-10 bg-brand-dark-gray border border-brand-border">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="flex-1 px-4 sm:px-8 no-scrollbar overflow-y-auto w-full relative">
        <div className="max-w-4xl mx-auto space-y-12 pb-40 pt-4 overflow-x-hidden">
          
          {/* Welcome Section */}
          <section className="space-y-6">
            <div className="flex items-end justify-between">
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold">Bienvenue</div>
                <h1 className="text-4xl font-bold text-white tracking-tight">Salut, <span className="capitalize text-brand-gold">{user.fullName.split(' ')[0]}</span></h1>
              </div>
              <div className="text-right hidden sm:block">
                <div className="text-[10px] uppercase tracking-[0.2em] opacity-40">Profil Élite</div>
                <div className="flex items-center gap-2 text-brand-gold">
                   <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgb(34,197,94)]" />
                   <span className="text-xs font-black uppercase tracking-widest">{user.role}</span>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
               <Badge className="h-8 bg-brand-gold text-black border-none font-black text-[10px] uppercase tracking-wider px-4">🎯 {user.goals.primary}</Badge>
               <Badge variant="outline" className="h-8 border-white/10 text-white/50 px-4 bg-white/5 font-bold">{user.goals.secondary}</Badge>
               <Badge variant="outline" className="h-8 border-white/10 text-white/50 px-4 bg-white/5 font-bold">{user.goals.tertiary}</Badge>
            </div>
          </section>

          {isAdmin && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Administration System</h2>
              </div>
              <AdminPanel config={config} onUpdate={onUpdateConfig} />
            </section>
          )}

          {user.role === 'support' && (
            <section className="space-y-6">
               <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Portail Assistance</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-brand-dark-gray border-brand-border p-8 rounded-3xl hover:border-brand-gold/30 transition-all cursor-pointer group glass">
                  <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all mb-4">
                    <MessageCircle className="w-6 h-6 text-brand-gold" />
                  </div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tight">Contact Technique</h3>
                  <p className="text-[10px] uppercase opacity-40 font-bold mt-2 leading-relaxed">Signaler un problème ou demander une intervention</p>
                </Card>
                <Card className="bg-brand-dark-gray border-brand-border p-8 rounded-3xl hover:border-brand-gold/30 transition-all cursor-pointer group glass">
                  <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all mb-4">
                    <ClipboardList className="w-6 h-6 text-brand-gold" />
                  </div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tight">FAQ & Base de Connaissances</h3>
                  <p className="text-[10px] uppercase opacity-40 font-bold mt-2 leading-relaxed">Consulter les solutions aux problèmes fréquents</p>
                </Card>
              </div>
            </section>
          )}

          {/* CRM Insights for Management Profiles */}
          {(user.role === 'manager' || user.role === 'admin') && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-brand-gold" />
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold">Ventes & Performance</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-brand-dark-gray border-brand-border p-6 rounded-3xl hover:border-brand-gold/30 transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <TrendingUp className="w-5 h-5 text-brand-gold opacity-50 group-hover:opacity-100 transition-opacity" />
                    <Badge className="bg-green-500/10 text-green-500 border-none text-[8px]">+12.5%</Badge>
                  </div>
                  <p className="text-4xl font-black text-white">42</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] opacity-40 font-bold mt-1">Leads Aujourd'hui</p>
                </Card>
                <Card className="bg-brand-dark-gray border-brand-border p-6 rounded-3xl hover:border-brand-gold/30 transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <Zap className="w-5 h-5 text-brand-gold opacity-50 group-hover:opacity-100 transition-opacity" />
                    <Badge className="bg-brand-gold/10 text-brand-gold border-none text-[8px]">Top</Badge>
                  </div>
                  <p className="text-4xl font-black text-brand-gold">85%</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] opacity-40 font-bold mt-1">Taux Conversion</p>
                </Card>
              </div>
            </section>
          )}

          {/* Special Reward Card (Client only) */}
          {(user.role === 'client' && !isAdmin) && (
            <section className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-gold opacity-60">Récompense Élite</h2>
                <Badge variant="outline" className="text-[8px] border-brand-gold/30 text-brand-gold bg-brand-gold/5 uppercase tracking-tighter">Niveau 1</Badge>
              </div>
              <motion.div 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => window.alert("Coupon activé ! Présentez cet écran au Lounge ONOA.")}
                className="reward-gradient border border-brand-gold/30 rounded-[24px] p-6 sm:p-8 relative overflow-hidden group cursor-pointer shadow-[0_20px_40px_rgba(0,0,0,0.9),0_10px_20px_rgba(199,162,124,0.1)] max-w-[340px] sm:max-w-md mx-auto w-full aspect-[1.586/1] flex flex-col justify-between glass"
              >
                {/* Magnetic Stripe / Tech Aesthetic (Bank Card style) */}
                <div className="absolute top-8 left-0 right-0 h-10 bg-black/40 border-y border-white/5 pointer-events-none" />
                
                <div className="absolute top-0 right-0 bg-brand-gold text-black px-4 py-1.5 text-[8px] font-black uppercase rounded-bl-[16px] shadow-lg z-10 italic">
                  OFFERT
                </div>
                
                <div className="flex flex-col gap-1 relative z-10 mt-12">
                  <div className="flex items-center gap-2 text-[8px] uppercase tracking-[0.4em] text-brand-gold font-black">
                     💳 ONOA BLACK CARD
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white italic tracking-tighter uppercase mt-1">SHAKE <span className="text-brand-gold">SIGNATURE</span></h2>
                </div>
                
                <div className="flex items-end justify-between relative z-10">
                   <div className="flex-1 pr-4">
                     <p className="text-[10px] sm:text-xs text-brand-cream/60 leading-relaxed font-bold font-mono tracking-widest">{user.fullName.toUpperCase()}</p>
                     <div className="mt-2 inline-flex items-center gap-2 text-brand-gold font-black text-[8px] sm:text-[10px] uppercase tracking-[0.3em] group/link">
                        Utiliser maintenant <ChevronRight className="w-3 h-3 group-hover/link:translate-x-1 transition-transform" />
                     </div>
                   </div>
                   <div className="w-12 h-12 sm:w-16 sm:h-16 bg-brand-dark-gray/60 backdrop-blur-2xl rounded-2xl flex items-center justify-center border border-white/10 shadow-2xl relative overflow-hidden">
                      <Zap className="w-6 h-6 sm:w-8 sm:h-8 text-brand-gold fill-brand-gold" />
                   </div>
                </div>
                
                {/* Luxury Reflections */}
                <div className="absolute -top-10 -left-10 w-48 h-48 bg-white/5 rounded-full blur-[60px] group-hover:bg-white/10 transition-all pointer-events-none" />
                <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-brand-gold/10 rounded-full blur-[60px] group-hover:bg-brand-gold/20 transition-all pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-tr from-brand-gold/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-duration-500 pointer-events-none" />
              </motion.div>
            </section>
          )}

          {/* Service Grid */}
          {user.role !== 'support' && (
            <section className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <div className="text-[10px] uppercase tracking-[0.3em] text-white opacity-40 font-black">Expérience ONOA</div>
                <Button variant="link" className="text-[10px] uppercase tracking-widest text-brand-gold p-0 font-black opacity-60 hover:opacity-100">Voir tout</Button>
              </div>
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="grid grid-cols-2 md:grid-cols-4 gap-4"
              >
                {DASHBOARD_ITEMS.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  return (
                    <motion.div 
                      key={item.id} 
                      variants={itemVariants}
                      whileTap={{ scale: 0.95 }}
                      className="group"
                    >
                      <Card 
                        onClick={() => {
                          if (item.id === 'planning') setActiveTab('planning');
                          else if (item.id === 'programs') setActiveTab('planning'); // Or similar
                          else if (item.id === 'social' || item.id === 'instagram') window.open('https://www.instagram.com/onoa_fitness/', '_blank');
                          else if (item.id === 'whatsapp') window.open('https://wa.me/2250172501137', '_blank');
                          else if (item.id === 'website') window.open('https://onoa.fitness', '_blank');
                          else if (item.id === 'tour') {
                            if (config.virtualTourUrl) window.open(config.virtualTourUrl, '_blank');
                            else alert("Visite virtuelle non configurée.");
                          }
                          else window.alert(`Ouverture du module: ${item.title}`);
                        }}
                        className="bg-brand-dark-gray border border-brand-border rounded-[32px] hover:border-brand-gold shadow-xl transition-all cursor-pointer h-full group overflow-hidden relative"
                      >
                        <CardHeader className="p-6 sm:p-8 space-y-6">
                          <div className="w-12 h-12 rounded-2xl bg-black border border-brand-border flex items-center justify-center group-hover:border-brand-gold/30 transition-all shadow-lg">
                            {Icon && <Icon className="w-6 h-6 text-brand-gold" />}
                          </div>
                          <div className="space-y-2">
                            <CardTitle className="text-base font-black text-white leading-tight uppercase tracking-tight">{item.title}</CardTitle>
                            <CardDescription className="text-[10px] opacity-40 leading-relaxed font-medium">{item.description}</CardDescription>
                          </div>
                        </CardHeader>
                        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                           <ChevronRight className="w-4 h-4 text-brand-gold" />
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.div>
            </section>
          )}
        </div>
      </div>

      {/* Navigation Dock */}
      <div className="fixed bottom-8 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
        <nav className="glass py-4 px-8 sm:px-10 rounded-[100px] flex items-center gap-8 sm:gap-12 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 ring-1 ring-white/10 pointer-events-auto">
           <button 
             onClick={() => { setActiveTab('home'); scrollToTop(); }}
             className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'home' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
           >
            <TrendingUp className="w-6 h-6" />
            <span className="text-[8px] uppercase font-black tracking-widest">Dash</span>
           </button>
           <button 
             onClick={() => setActiveTab('planning')}
             className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'planning' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
           >
            <Calendar className="w-6 h-6" />
            <span className="text-[8px] uppercase font-black tracking-widest">Plan</span>
           </button>
           <button 
             onClick={() => setActiveTab('goals')}
             className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'goals' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
           >
            <Target className="w-6 h-6" />
            <span className="text-[8px] uppercase font-black tracking-widest">Focus</span>
           </button>
           <button 
             onClick={() => setActiveTab('profile')}
             className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'profile' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
           >
            <User className="w-6 h-6" />
            <span className="text-[8px] uppercase font-black tracking-widest">Moi</span>
           </button>
           {isAdmin && (
             <button 
               onClick={() => setActiveTab('admin')}
               className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'admin' ? 'text-brand-gold scale-110' : 'text-white/30 hover:text-white'}`}
             >
              <Settings className="w-6 h-6" />
              <span className="text-[8px] uppercase font-black tracking-widest">Config</span>
             </button>
           )}
        </nav>
      </div>

      {/* Decorative BG Blurs */}
      <div className="absolute top-[30%] left-[-20%] w-[350px] h-[350px] bg-brand-gold/5 blur-[120px] rounded-full -z-0 pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-20%] w-[400px] h-[400px] bg-brand-gold/5 blur-[150px] rounded-full -z-0 pointer-events-none" />
    </div>
  );
}
