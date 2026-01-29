import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { 
  Bell, 
  Search, 
  User, 
  Radio, 
  Wifi, 
  Battery, 
  Signal,
  MapPin,
  Clock
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import PanicButton from './PanicButton';

export default function MDTHeader({ officerName = "Agent", badge = "001", status = "disponible", onPanic, activePanicAlerts = [], hideRadio = false }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setCurrentUser({
              ...compte,
              full_name: `${compte.prenom} ${compte.nom}`,
              email: compte.email_genere,
              photo_url: compte.photo_profil_url
            });
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  return (
    <>
      {/* Bannière d'alerte panique */}
      {activePanicAlerts.length > 0 && (
        <motion.div
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          className="fixed top-0 left-64 right-0 h-12 z-40
            bg-gradient-to-r from-red-900 via-red-700 to-red-900
            border-b-4 border-red-500
            shadow-2xl shadow-red-500/50
            overflow-hidden"
        >
          {/* Animation de pulsation */}
          <motion.div
            className="absolute inset-0 bg-red-500"
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          
          {/* Texte défilant */}
          <div className="relative h-full flex items-center overflow-hidden">
            <motion.div
              className="flex gap-12 whitespace-nowrap"
              animate={{ x: [0, -2000] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            >
              {[...Array(10)].map((_, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <motion.div
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    🚨
                  </motion.div>
                  <span className="text-white font-black text-lg uppercase tracking-wider">
                    OFFICER EN DANGER - CALL PRIORITAIRE - {activePanicAlerts.map(a => `${a.officier_nom} (${a.unite})`).join(' • ')}
                  </span>
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      )}

      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{ top: activePanicAlerts.length > 0 ? '48px' : '0' }}
        className="fixed left-64 right-0 h-16 z-30
          bg-gradient-to-r from-slate-900/95 via-slate-800/95 to-slate-900/95
          backdrop-blur-xl border-b border-cyan-500/20
          flex items-center justify-between px-6
          transition-all duration-300"
      >
      {/* Left Section - Search */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="w-64 pl-10 pr-4 py-2 rounded-xl
              bg-slate-800/50 border border-slate-600/50
              text-slate-300 placeholder-slate-500
              focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30
              transition-all duration-300"
          />
        </div>
      </div>

      {/* Center Section - Status */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 text-slate-400">
          <MapPin className="w-4 h-4 text-cyan-400" />
          <span className="text-sm">Los Santos</span>
        </div>
        <div className="w-px h-6 bg-slate-600" />
        <div className="flex items-center gap-2 text-slate-400">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-mono">
            {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Right Section - Officer Info */}
      <div className="flex items-center gap-4">
        {/* System Status */}
        <div className="flex items-center gap-3 mr-4">
          <motion.div
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Wifi className="w-4 h-4 text-emerald-400" />
          </motion.div>
          <Signal className="w-4 h-4 text-emerald-400" />
          <Battery className="w-4 h-4 text-emerald-400" />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-slate-700/50 transition-colors">
          <Bell className="w-5 h-5 text-slate-400" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Radio Status - Hide for avocats */}
        {!hideRadio && (
          <>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50 border border-slate-600/50">
              <Radio className="w-4 h-4 text-cyan-400" />
              <span className="text-xs text-slate-400">CH 1</span>
            </div>

            {/* Panic Button */}
            <div className="scale-75 origin-right">
              <PanicButton onPanic={onPanic} />
            </div>
          </>
        )}

        {/* Logout Button */}
        <button
          onClick={async () => {
            try {
              if (currentUser) {
                await base44.entities.Log.create({
                  type_action: 'Consultation',
                  entite_cible: 'MDT',
                  id_cible: currentUser.id,
                  details: 'Déconnexion MDT',
                  agent_nom: currentUser.full_name,
                  agent_email: currentUser.email,
                  date_action: new Date().toISOString()
                });
              }
              sessionStorage.removeItem('mdt_logged_in');
              sessionStorage.removeItem('mdt_user_compte_id');
              sessionStorage.removeItem('mdt_login_time');
              window.location.reload();
            } catch (err) {
              console.error('Logout error:', err);
              sessionStorage.removeItem('mdt_logged_in');
              sessionStorage.removeItem('mdt_user_compte_id');
              sessionStorage.removeItem('mdt_login_time');
              window.location.reload();
            }
          }}
          className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 text-sm font-bold transition-all duration-300"
        >
          Se déconnecter
        </button>

        {/* Officer Profile */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-600/50">
          <div className="text-right">
            <p className="text-sm font-bold text-white">{currentUser?.full_name || officerName}</p>
            <p className="text-xs text-cyan-400">
              {currentUser?.matricule ? `#${currentUser.matricule}` : `Badge #${badge}`}
              {currentUser?.grade_police && ` • ${currentUser.grade_police}`}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg">
            {currentUser?.photo_url ? (
              <img src={currentUser.photo_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f605a1d62a0b80de96bb2/12aaee6f2_Hg0h0Ux.png"
                alt="LSPD"
                className="w-full h-full object-contain bg-gradient-to-br from-cyan-500 to-blue-600 p-1"
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom glow line */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
    </motion.header>
    </>
  );
}