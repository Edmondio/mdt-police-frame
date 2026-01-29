import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import ParticlesBackground from '../components/mdt/ParticlesBackground';
import MDTSidebar from '../components/mdt/MDTSidebar';
import MDTHeader from '../components/mdt/MDTHeader';

// Import pages
import Dashboard from './Dashboard';
import Dispatch from './Dispatch';
import Individus from './Individus';
import Vehicules from './Vehicules';
import Entreprises from './Entreprises';
import Rapports from './Rapports';
import Plaintes from './Plaintes';

import Affaires from './Affaires';
import Mandats from './Mandats';
import Auditions from './Auditions';
import DecisionsJudiciaires from './DecisionsJudiciaires';
import Condamnations from './Condamnations';
import CodePenal from './CodePenal';
import HistoriqueJudiciaire from './HistoriqueJudiciaire';
import Messagerie from './Messagerie';
import Administration from './Administration';
import ComptesMDT from './ComptesMDT';
import Detention from './Detention';
import PanelGND from './PanelGND';
import PanelDD from './PanelDD';
import EspaceAvocat from './EspaceAvocat';
import Annuaire from './Annuaire';
import Profil from './Profil';
import Preuves from './Preuves';
import PanelProcureur from './PanelProcureur';
import PanelJuge from './PanelJuge';
import MDTLogin from '../components/mdt/MDTLogin';
import Inscription from './Inscription';

export default function MDT() {
  const [currentPage, setCurrentPage] = useState('Dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showInscription, setShowInscription] = useState(false);
  const [activePanicAlerts, setActivePanicAlerts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  // Polling pour les alertes panique actives
  React.useEffect(() => {
    if (!isLoggedIn) return;
    
    const fetchAlerts = async () => {
      try {
        const alerts = await base44.entities.AlertePanique.filter({ statut: 'Actif' });
        setActivePanicAlerts(alerts || []);
      } catch (err) {
        console.error('Error fetching panic alerts:', err);
      }
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, 3000); // Poll toutes les 3 secondes
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const handlePanic = async () => {
    try {
      const compteId = sessionStorage.getItem('mdt_user_compte_id');
      if (!compteId) return;

      const comptes = await base44.entities.DemandeCompte.list();
      const compte = comptes.find(c => c.id === compteId);
      
      if (compte) {
        // Trouver la patrouille de l'officier
        const patrouilles = await base44.entities.Patrouille.list();
        const myPatrouille = patrouilles.find(p => p.agent_email === compte.email_genere);

        await base44.entities.AlertePanique.create({
          officier_email: compte.email_genere,
          officier_nom: `${compte.prenom} ${compte.nom}`,
          matricule: compte.matricule,
          unite: myPatrouille?.unite || 'N/A',
          localisation: myPatrouille?.position_actuelle || 'Position inconnue',
          date_declenchement: new Date().toISOString(),
          statut: 'Actif'
        });

        // Rafraîchir immédiatement
        const alerts = await base44.entities.AlertePanique.filter({ statut: 'Actif' });
        setActivePanicAlerts(alerts || []);
      }
    } catch (err) {
      console.error('Error triggering panic:', err);
    }
  };

  React.useEffect(() => {
    // Check if user is logged in to MDT
    const loggedIn = sessionStorage.getItem('mdt_logged_in');
    setIsLoggedIn(loggedIn === 'true');
    
    // Load user data
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setCurrentUser(compte);
            // Store in sessionStorage for other pages
            sessionStorage.setItem('mdtUser', JSON.stringify(compte));
            // Set default page based on user role
            if (compte.pole === 'AVOCAT') {
              setCurrentPage('EspaceAvocat');
            }
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    
    if (loggedIn === 'true') {
      loadUser();
    }
    
    // Check for page navigation from quick actions
    const targetPage = sessionStorage.getItem('mdt_page');
    if (targetPage) {
      setCurrentPage(targetPage);
      sessionStorage.removeItem('mdt_page');
    }
    
    setCheckingAuth(false);
  }, []);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Vérification d'accès...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    if (showInscription) {
      return <Inscription onBackToLogin={() => setShowInscription(false)} />;
    }
    return <MDTLogin onLoginSuccess={() => setIsLoggedIn(true)} onShowInscription={() => setShowInscription(true)} />;
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'Dashboard':
        return <Dashboard />;
      case 'Dispatch':
        return <Dispatch activePanicAlerts={activePanicAlerts} onAlertsUpdate={() => {
          base44.entities.AlertePanique.filter({ statut: 'Actif' }).then(alerts => {
            setActivePanicAlerts(alerts || []);
          });
        }} />;
      case 'Individus':
        return <Individus />;
      case 'Vehicules':
        return <Vehicules />;
      case 'Entreprises':
        return <Entreprises />;
      case 'Rapports':
        return <Rapports />;
      case 'Plaintes':
        return <Plaintes />;
      case 'PanelGND':
        return <PanelGND />;
      case 'PanelDD':
        return <PanelDD />;
      case 'Affaires':
        return <Affaires />;
      case 'Preuves':
        return <Preuves />;
      case 'Mandats':
        return <Mandats />;
      case 'Auditions':
        return <Auditions />;
      case 'DecisionsJudiciaires':
        return <DecisionsJudiciaires />;
      case 'Condamnations':
        return <Condamnations />;
      case 'CodePenal':
        return <CodePenal />;
      case 'HistoriqueJudiciaire':
        return <HistoriqueJudiciaire />;
      case 'Messagerie':
        return <Messagerie />;
      case 'Administration':
        return <Administration />;
      case 'ComptesMDT':
        return <ComptesMDT />;
      case 'Detention':
        return <Detention />;
      case 'EspaceAvocat':
        return <EspaceAvocat />;
      case 'Annuaire':
        return <Annuaire />;
      case 'Profil':
        return <Profil />;
      case 'PanelProcureur':
        return <PanelProcureur />;
      case 'PanelJuge':
        return <PanelJuge />;
      default:
        return <Dashboard />;
    }
  };



  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 relative overflow-hidden">
      {/* Particles Background */}
      <ParticlesBackground />

      {/* Grid pattern overlay */}
      <div 
        className="fixed inset-0 z-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 245, 255, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 245, 255, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}
      />

      {/* Radial glow effects */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Sidebar */}
      <MDTSidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      {/* Main Content */}
      <div className="ml-64">
        {/* Header */}
        <MDTHeader 
          officerName="Agent Smith" 
          badge="001" 
          status="disponible"
          onPanic={handlePanic}
          activePanicAlerts={activePanicAlerts}
          hideRadio={currentUser?.pole === 'AVOCAT'}
        />

        {/* Content Area */}
        <main className="pt-16 min-h-screen">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}