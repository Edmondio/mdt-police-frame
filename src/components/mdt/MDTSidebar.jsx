import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Radio, 
  Shield, 
  Car,
  AlertTriangle,
  Database,
  Settings,
  LogOut,
  ChevronRight,
  Building2,
  Briefcase,
  Scale,
  Mail,
  FolderOpen,
  FileCheck,
  Mic,
  History,
  UserPlus,
  Target,
  Search,
  Gavel,
  BookUser,
  UserCircle
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Tableau de Bord', page: 'Dashboard' },
  { icon: Radio, label: 'Dispatch', page: 'Dispatch' },
  { icon: Users, label: 'Individus', page: 'Individus' },
  { icon: Car, label: 'Véhicules', page: 'Vehicules' },
  { icon: Building2, label: 'Entreprises', page: 'Entreprises' },
  { icon: FileText, label: 'Rapports', page: 'Rapports' },
  { icon: AlertTriangle, label: 'Plaintes', page: 'Plaintes' },
  { icon: Shield, label: 'Détention', page: 'Detention' },
  { icon: Database, label: 'Code Pénal', page: 'CodePenal' },
  { icon: BookUser, label: 'Annuaire', page: 'Annuaire' },
  { icon: UserCircle, label: 'Mon Profil', page: 'Profil' },
  { icon: Mail, label: 'Messagerie', page: 'Messagerie' },
  { icon: UserPlus, label: 'Comptes MDT', page: 'ComptesMDT' },
  { icon: Settings, label: 'Administration', page: 'Administration' },
];

const panelsMenuItems = [
  { icon: Target, label: 'Panel GND', page: 'PanelGND', division: 'GND' },
  { icon: Search, label: 'Panel DD', page: 'PanelDD', division: 'DD' },
];

const enquetesMenuItems = [
  { icon: Briefcase, label: 'Affaires', page: 'Affaires' },
  { icon: Shield, label: 'Preuves', page: 'Preuves' },
  { icon: FileCheck, label: 'Mandats', page: 'Mandats' },
  { icon: Mic, label: 'Auditions', page: 'Auditions' },
  { icon: Scale, label: 'Décisions', page: 'DecisionsJudiciaires' },
  { icon: Gavel, label: 'Condamnations', page: 'Condamnations' },
  { icon: History, label: 'Historique', page: 'HistoriqueJudiciaire' },
];

const procureurEnquetesMenuItems = [
  { icon: FileCheck, label: 'Mandats', page: 'Mandats' },
  { icon: Gavel, label: 'Condamnations', page: 'Condamnations' },
];

const avocatMenuItems = [
  { icon: Scale, label: 'Espace Avocat', page: 'EspaceAvocat' },
];

const procureurMenuItems = [
  { icon: Scale, label: 'Panel Procureur', page: 'PanelProcureur' },
];

const jugeMenuItems = [
  { icon: Gavel, label: 'Tribunal', page: 'PanelJuge' },
];

export default function MDTSidebar({ currentPage, onPageChange }) {
  const [currentUser, setCurrentUser] = React.useState(null);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setCurrentUser({
              ...compte,
              full_name: `${compte.prenom} ${compte.nom}`
            });
            // Store permissions in sessionStorage for quick access
            sessionStorage.setItem('mdtUserPermissions', JSON.stringify(compte.permissions || {}));
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  const hasAccess = (item) => {
    if (!currentUser) return true; // Show all until loaded
    
    // Avocats - bloquer certaines pages
    if (currentUser.pole === 'AVOCAT') {
      const blockedPages = ['Dashboard', 'Dispatch', 'Vehicules', 'Entreprises', 'Detention'];
      if (blockedPages.includes(item.page)) return false;
    }
    
    // Procureurs - bloquer Dispatch
    if (currentUser.pole === 'PROCUREUR') {
      const blockedPages = ['Dispatch'];
      if (blockedPages.includes(item.page)) return false;
    }
    
    // Administration - for admin role OR users with gerer_grades permission
    if (item.page === 'Administration') {
      if (currentUser.role !== 'admin' && !currentUser.permissions?.gerer_grades) {
        return false;
      }
    }
    
    // Check permissions
    const pagePermissionMap = {
      'Individus': 'voir_profils_civils',
      'Rapports': 'creer_rapports',
      'CodePenal': 'acces_livre_loi',
      'Administration': 'gerer_grades',
      'ComptesMDT': 'gerer_comptes'
    };

    if (pagePermissionMap[item.page] && !currentUser.permissions?.[pagePermissionMap[item.page]]) {
      return false;
    }

    // Plaintes - accessible avec permission
    if (item.page === 'Plaintes') {
      // Avocats ne peuvent pas voir
      if (currentUser.pole === 'AVOCAT') return false;
      
      // Vérifier permission dans grade ou division
      if (currentUser.permissions?.creer_plainte_citoyenne) return true;
      
      // Admin a accès
      if (currentUser.role === 'admin') return true;
      
      // Procureur et Juge ont accès
      if (currentUser.pole === 'PROCUREUR' || currentUser.pole === 'JUGE') return true;
      
      return false;
    }

    // Code Pénal - requires permission
    if (item.page === 'CodePenal' && currentUser.pole === 'POLICE') {
      if (!currentUser.permissions?.acces_livre_loi) return false;
    }

    return true;
  };

  const filteredMenuItems = menuItems.filter(hasAccess);

  // Check which panels user has access to
  const userDivisions = Array.isArray(currentUser?.division_police) 
    ? currentUser.division_police 
    : (currentUser?.division_police ? [currentUser.division_police] : []);

  const hasGNDAccess = userDivisions.includes('GND');
  const hasDDAccess = userDivisions.includes('DD');

  // Check if user has access to panel enquêtes
  const hasEnquetesAccess = 
    currentUser?.permissions?.acces_panel_enquetes || 
    hasGNDAccess ||
    hasDDAccess ||
    currentUser?.pole === 'PROCUREUR' ||
    currentUser?.pole === 'JUGE';

  // Check if user is avocat
  const isAvocat = currentUser?.pole === 'AVOCAT';

  // Check if user is procureur
  const isProcureur = currentUser?.pole === 'PROCUREUR';

  // Check if user is juge
  const isJuge = currentUser?.pole === 'JUGE';

  const filteredPanels = panelsMenuItems.filter(item => {
    if (item.division === 'GND') return hasGNDAccess;
    if (item.division === 'DD') return hasDDAccess;
    return false;
  });

  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="fixed left-0 top-0 h-screen w-64 z-40
        bg-gradient-to-b from-slate-900/95 via-slate-800/95 to-slate-900/95
        backdrop-blur-xl border-r border-cyan-500/20
        flex flex-col"
    >
      {/* Logo Header */}
      <div className="p-6 border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 rounded-xl overflow-hidden shadow-lg shadow-cyan-500/30"
          >
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f605a1d62a0b80de96bb2/12aaee6f2_Hg0h0Ux.png"
              alt="LSPD Logo"
              className="w-full h-full object-contain"
            />
          </motion.div>
          <div>
            <h1 className="text-lg font-black text-white tracking-wide">MDT</h1>
            <p className="text-xs text-cyan-400 font-medium">Centre de Commande</p>
          </div>
        </div>
        {currentUser && (
          <div className="mt-3 pt-3 border-t border-cyan-500/20">
            <div className="text-xs text-slate-400">
              <span className={`px-2 py-1 rounded-md font-bold ${
                currentUser.pole === 'POLICE' ? 'bg-blue-500/20 text-blue-400' :
                currentUser.pole === 'AVOCAT' ? 'bg-purple-500/20 text-purple-400' :
                currentUser.pole === 'PROCUREUR' ? 'bg-amber-500/20 text-amber-400' :
                currentUser.pole === 'JUGE' ? 'bg-purple-600/20 text-purple-300' :
                'bg-red-500/20 text-red-400'
              }`}>
                {currentUser.pole || 'Non assigné'}
              </span>
            </div>
            {currentUser.division_police && currentUser.division_police.length > 0 && (
              <div className="text-xs text-slate-500 mt-1">
                {Array.isArray(currentUser.division_police) 
                  ? currentUser.division_police.join(', ') 
                  : currentUser.division_police}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {filteredMenuItems.map((item, index) => {
          const isActive = currentPage === item.page;
          return (
            <motion.div
              key={item.page}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            >
              <motion.button
                onClick={() => onPageChange && onPageChange(item.page)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl
                  transition-all duration-200 ease-out group relative overflow-hidden
                  ${isActive 
                    ? 'bg-gradient-to-r from-cyan-600/30 to-blue-600/20 border border-cyan-500/40 text-white' 
                    : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                  }
                `}
              >
                {isActive && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent"
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
                
                <item.icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'group-hover:text-cyan-400'} transition-colors`} />
                <span className="font-medium text-sm">{item.label}</span>
                
                {isActive && (
                  <ChevronRight className="w-4 h-4 ml-auto text-cyan-400" />
                )}
              </motion.button>
            </motion.div>
          );
        })}

        {/* Panels GND & DD */}
        {filteredPanels.length > 0 && (
          <>
            <div className="pt-4 pb-2 px-2">
              <div className="flex items-center gap-2 text-green-400 font-black text-xs uppercase tracking-wider">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                PANELS DIVISIONS
              </div>
            </div>
            {filteredPanels.map((item, index) => {
              const isActive = currentPage === item.page;
              return (
                <motion.div
                  key={item.page}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (filteredMenuItems.length + index) * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                  <motion.button
                    onClick={() => onPageChange && onPageChange(item.page)}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-xl
                      transition-all duration-200 ease-out group relative overflow-hidden
                      ${isActive 
                        ? 'bg-gradient-to-r from-green-600/30 to-emerald-600/20 border border-green-500/40 text-white' 
                        : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-transparent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-green-400' : 'group-hover:text-green-400'} transition-colors`} />
                    <span className="font-medium text-sm">{item.label}</span>
                    
                    {isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-green-400" />
                    )}
                  </motion.button>
                </motion.div>
              );
            })}
          </>
        )}

        {/* Panel Enquêtes - GND & DD Only */}
        {hasEnquetesAccess && (
          <>
            <div className="pt-4 pb-2 px-2">
              <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wider">
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                PANEL ENQUÊTES
              </div>
            </div>
            {(isProcureur ? procureurEnquetesMenuItems : enquetesMenuItems).map((item, index) => {
              const isActive = currentPage === item.page;
              return (
                <motion.div
                  key={item.page}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (filteredMenuItems.length + index) * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                  <motion.button
                    onClick={() => onPageChange && onPageChange(item.page)}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-xl
                      transition-all duration-200 ease-out group relative overflow-hidden
                      ${isActive 
                        ? 'bg-gradient-to-r from-amber-600/30 to-orange-600/20 border border-amber-500/40 text-white' 
                        : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-transparent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-amber-400' : 'group-hover:text-amber-400'} transition-colors`} />
                    <span className="font-medium text-sm">{item.label}</span>
                    
                    {isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-amber-400" />
                    )}
                  </motion.button>
                </motion.div>
              );
            })}
          </>
        )}

        {/* Panel Procureur - PROCUREUR Only */}
        {isProcureur && (
          <>
            <div className="pt-4 pb-2 px-2">
              <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wider">
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                PARQUET
              </div>
            </div>
            {procureurMenuItems.map((item, index) => {
              const isActive = currentPage === item.page;
              return (
                <motion.div
                  key={item.page}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (filteredMenuItems.length + index) * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                  <motion.button
                    onClick={() => onPageChange && onPageChange(item.page)}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-xl
                      transition-all duration-200 ease-out group relative overflow-hidden
                      ${isActive 
                        ? 'bg-gradient-to-r from-amber-600/30 to-yellow-600/20 border border-amber-500/40 text-white' 
                        : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-transparent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-amber-400' : 'group-hover:text-amber-400'} transition-colors`} />
                    <span className="font-medium text-sm">{item.label}</span>
                    
                    {isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-amber-400" />
                    )}
                  </motion.button>
                </motion.div>
              );
            })}
          </>
        )}

        {/* Panel Juge - JUGE Only */}
        {isJuge && (
          <>
            <div className="pt-4 pb-2 px-2">
              <div className="flex items-center gap-2 text-purple-400 font-black text-xs uppercase tracking-wider">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
                TRIBUNAL
              </div>
            </div>
            {jugeMenuItems.map((item, index) => {
              const isActive = currentPage === item.page;
              return (
                <motion.div
                  key={item.page}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (filteredMenuItems.length + index) * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                  <motion.button
                    onClick={() => onPageChange && onPageChange(item.page)}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-xl
                      transition-all duration-200 ease-out group relative overflow-hidden
                      ${isActive 
                        ? 'bg-gradient-to-r from-purple-600/30 to-violet-600/20 border border-purple-500/40 text-white' 
                        : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-transparent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-purple-400' : 'group-hover:text-purple-400'} transition-colors`} />
                    <span className="font-medium text-sm">{item.label}</span>
                    
                    {isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-purple-400" />
                    )}
                  </motion.button>
                </motion.div>
              );
            })}
          </>
        )}

        {/* Panel Avocat - AVOCAT Only */}
        {isAvocat && (
          <>
            <div className="pt-4 pb-2 px-2">
              <div className="flex items-center gap-2 text-pink-400 font-black text-xs uppercase tracking-wider">
                <div className="w-2 h-2 bg-pink-400 rounded-full animate-pulse" />
                ESPACE AVOCAT
              </div>
            </div>
            {avocatMenuItems.map((item, index) => {
              const isActive = currentPage === item.page;
              return (
                <motion.div
                  key={item.page}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (filteredMenuItems.length + index) * 0.03, duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                  <motion.button
                    onClick={() => onPageChange && onPageChange(item.page)}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-xl
                      transition-all duration-200 ease-out group relative overflow-hidden
                      ${isActive 
                        ? 'bg-gradient-to-r from-pink-600/30 to-purple-600/20 border border-pink-500/40 text-white' 
                        : 'hover:bg-slate-700/50 text-slate-400 hover:text-white border border-transparent'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-pink-500/10 to-transparent"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-pink-400' : 'group-hover:text-pink-400'} transition-colors`} />
                    <span className="font-medium text-sm">{item.label}</span>
                    
                    {isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-pink-400" />
                    )}
                  </motion.button>
                </motion.div>
              );
            })}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-cyan-500/20">
        <motion.button 
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl
          text-red-400 hover:bg-red-500/10 hover:text-red-300
          transition-all duration-200 ease-out border border-transparent hover:border-red-500/30"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Déconnexion</span>
        </motion.button>
      </div>

      {/* Side glow effect */}
      <div className="absolute right-0 top-1/4 bottom-1/4 w-px bg-gradient-to-b from-transparent via-cyan-500/50 to-transparent" />
    </motion.aside>
  );
}