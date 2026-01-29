import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import EnergyButton from '../components/mdt/EnergyButton';
import UniteCard from '../components/mdt/UniteCard';
import StatusSelector from '../components/mdt/StatusSelector';
import PatrouilleSelfManager from '../components/mdt/PatrouilleSelfManager';
import PatrouilleBoard from '../components/mdt/PatrouilleBoard';
import PanicButton from '../components/mdt/PanicButton';
import {
  Radio,
  Plus,
  AlertTriangle,
  MapPin,
  Users,
  X,
  CheckCircle,
  AlertCircle,
  Link as LinkIcon,
  Headphones,
  UserCircle,
  Navigation
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Dispatch({ activePanicAlerts = [], onAlertsUpdate }) {
  const [uniteFormData, setUniteFormData] = useState({});
  const [user, setUser] = useState(null);
  const [modeDispatcher, setModeDispatcher] = useState(false);
  const [myPatrouille, setMyPatrouille] = useState(null);
  const [showCreatePatrouilleModal, setShowCreatePatrouilleModal] = useState(false);
  const [selectedOfficier, setSelectedOfficier] = useState(null);
  const [showPanicPanel, setShowPanicPanel] = useState(false);

  const queryClient = useQueryClient();

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setUser({
              ...compte,
              full_name: `${compte.prenom} ${compte.nom}`,
              email: compte.email_genere
            });
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  // Fetch data
  const { data: unites = [] } = useQuery({
    queryKey: ['unites'],
    queryFn: () => base44.entities.Unite.list('-created_date')
  });

  const { data: patrouilles = [] } = useQuery({
    queryKey: ['patrouilles'],
    queryFn: () => base44.entities.Patrouille.list('-created_date')
  });



  const { data: comptes = [] } = useQuery({
    queryKey: ['comptes'],
    queryFn: () => base44.entities.DemandeCompte.list()
  });

  const { data: demandesPatrouille = [] } = useQuery({
    queryKey: ['demandes-patrouille'],
    queryFn: () => base44.entities.DemandePatrouille.list('-created_date')
  });

  // Trouver ma patrouille
  React.useEffect(() => {
    if (user && patrouilles.length > 0) {
      const maPatrouille = patrouilles.find(p => 
        !p.heure_fin && (
          p.agent_email === user.email || 
          p.partenaire_email === user.email ||
          (p.membres && p.membres.some(m => m.email === user.email))
        )
      );
      setMyPatrouille(maPatrouille);
    }
  }, [user, patrouilles]);

  // Mutations patrouilles
  const createPatrouilleMutation = useMutation({
    mutationFn: (data) => base44.entities.Patrouille.create({
      ...data,
      heure_debut: new Date().toISOString(),
      activites: [{
        heure: new Date().toISOString(),
        type: 'Prise de service',
        description: 'Début de patrouille',
        lieu: data.position_actuelle || 'Base'
      }]
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patrouilles'] });
    }
  });

  const updatePatrouilleMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Patrouille.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patrouilles'] });
    }
  });

  const deletePatrouilleMutation = useMutation({
    mutationFn: (id) => base44.entities.Patrouille.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patrouilles'] });
    }
  });

  const createDemandePatrouilleMutation = useMutation({
    mutationFn: (data) => base44.entities.DemandePatrouille.create({
      ...data,
      date_demande: new Date().toISOString(),
      statut: 'En attente'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demandes-patrouille'] });
    }
  });

  const deleteDemandePatrouilleMutation = useMutation({
    mutationFn: (id) => base44.entities.DemandePatrouille.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demandes-patrouille'] });
    }
  });



  const changePatrouilleStatusMutation = useMutation({
    mutationFn: async ({ patrouilleId, newStatus }) => {
      const patrouille = patrouilles.find(p => p.id === patrouilleId);
      return base44.entities.Patrouille.update(patrouilleId, {
        statut: newStatus,
        activites: [
          ...(patrouille.activites || []),
          {
            heure: new Date().toISOString(),
            type: 'Changement de statut',
            description: `Statut changé vers: ${newStatus}`,
            lieu: patrouille.position_actuelle || 'N/A'
          }
        ]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patrouilles'] });
    }
  });

  // Filtres
  const patrouillesActives = patrouilles.filter(p => !p.heure_fin);
  const patrouillesDisponibles = patrouillesActives.filter(p => p.statut === 'Disponible');
  
  // Demandes de patrouille en attente
  const demandesEnAttente = demandesPatrouille.filter(d => d.statut === 'En attente');
  
  // Ma demande active
  const maDemande = user ? demandesEnAttente.find(d => d.officier_email === user.email) : null;

  // Officiers disponibles pour partenaire (sans patrouille et sans demande en cours)
  const officiersPourPartenaire = comptes.filter(compte => {
    if (compte.statut !== 'Validé' || compte.pole !== 'POLICE') return false;
    const aPatrouille = patrouillesActives.some(p => 
      p.agent_email === compte.email_genere || 
      p.partenaire_email === compte.email_genere ||
      (p.membres && p.membres.some(m => m.email === compte.email_genere))
    );
    const aDemande = demandesEnAttente.some(d => d.officier_email === compte.email_genere);
    return !aPatrouille && !aDemande;
  });

  const handlePanic = () => {
    // Mettre toutes les patrouilles en alerte
    patrouillesActives.forEach(patrouille => {
      if (patrouille.id !== myPatrouille?.id) {
        changePatrouilleStatusMutation.mutate({
          patrouilleId: patrouille.id,
          newStatus: 'En renfort'
        });
      }
    });
  };

  const handlePatrouilleStatusChange = (patrouilleId, newStatus) => {
    changePatrouilleStatusMutation.mutate({ patrouilleId, newStatus });
  };

  const handleCreatePatrouilleForOfficier = (e) => {
    e.preventDefault();
    if (!selectedOfficier) return;
    
    // Membres de la patrouille
    const membres = [
      {
        email: selectedOfficier.officier_email,
        nom: selectedOfficier.officier_nom,
        role: 'Chef'
      }
    ];

    // Ajouter le partenaire si sélectionné
    if (uniteFormData.partenaire_email) {
      const partenaire = comptes.find(c => c.email_genere === uniteFormData.partenaire_email);
      if (partenaire) {
        membres.push({
          email: partenaire.email_genere,
          nom: `${partenaire.prenom} ${partenaire.nom}`,
          role: 'Équipier'
        });
      }
    }
    
    createPatrouilleMutation.mutate({
      unite: uniteFormData.unite || `UNIT-${selectedOfficier.matricule}`,
      agent_email: selectedOfficier.officier_email,
      agent_nom: selectedOfficier.officier_nom,
      partenaire_email: uniteFormData.partenaire_email || null,
      partenaire_nom: uniteFormData.partenaire_email ? comptes.find(c => c.email_genere === uniteFormData.partenaire_email)?.prenom + ' ' + comptes.find(c => c.email_genere === uniteFormData.partenaire_email)?.nom : null,
      membres: membres,
      statut: 'Disponible',
      position_actuelle: uniteFormData.position_actuelle || 'Base',
      secteur: uniteFormData.secteur || 'Centre-ville',
      vehicule_plaque: uniteFormData.vehicule_plaque || ''
    });

    // Supprimer la demande
    if (selectedOfficier.id) {
      deleteDemandePatrouilleMutation.mutate(selectedOfficier.id);
    }
    
    setShowCreatePatrouilleModal(false);
    setSelectedOfficier(null);
    setUniteFormData({});
  };

  const handleDeletePatrouille = (patrouilleId) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette patrouille ?')) {
      deletePatrouilleMutation.mutate(patrouilleId);
    }
  };

  const handleDemanderPatrouille = () => {
    if (!user) return;
    
    const division = Array.isArray(user.division_police) 
      ? user.division_police.join(', ') 
      : (user.division_police || 'LSPD');
    
    createDemandePatrouilleMutation.mutate({
      officier_email: user.email,
      officier_nom: user.full_name,
      matricule: user.matricule,
      division: division,
      grade: user.grade_police || 'Officier'
    });
  };

  const handleAnnulerDemande = () => {
    if (maDemande) {
      deleteDemandePatrouilleMutation.mutate(maDemande.id);
    }
  };

  const openCreatePatrouilleModal = (demande) => {
    setSelectedOfficier(demande);
    setUniteFormData({
      unite: `UNIT-${demande.matricule}`,
      position_actuelle: 'Base',
      secteur: 'Centre-ville'
    });
    setShowCreatePatrouilleModal(true);
  };

  const handleAccepterDemande = (demande) => {
    openCreatePatrouilleModal(demande);
  };

  const handleMyStatusChange = (newStatus) => {
    if (myPatrouille) {
      updatePatrouilleMutation.mutate({
        id: myPatrouille.id,
        data: { statut: newStatus }
      });
    }
  };

  const handleUpdatePatrouilleInfo = (data) => {
    if (myPatrouille) {
      updatePatrouilleMutation.mutate({
        id: myPatrouille.id,
        data: data
      });
    }
  };

  const isDispatcher = user?.pole === 'DISPATCHER' || modeDispatcher;

  // Vue Officier (mon statut + ma patrouille)
  if (!modeDispatcher) {
    return (
      <div className="min-h-screen p-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
                MON STATUT DE PATROUILLE
              </h1>
              <p className="text-slate-400">Gérez votre statut et position en temps réel</p>
            </div>
            <div className="flex gap-3 items-center">
              {myPatrouille && (
                <StatusSelector
                  currentStatus={myPatrouille.statut}
                  onStatusChange={handleMyStatusChange}
                />
              )}
              <EnergyButton
                variant="gold"
                icon={Headphones}
                onClick={() => setModeDispatcher(true)}
              >
                Mode Dispatcher
              </EnergyButton>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Mon statut actuel */}
            <HolographicCard title="Mon Statut" icon={UserCircle} glowColor="cyan">
              <div className="space-y-4">
                <div className="p-4 bg-slate-800/30 rounded-lg border border-cyan-500/20">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="text-lg font-bold text-white">{user?.full_name}</span>
                  </div>
                  <div className="text-sm text-slate-300 space-y-1">
                    <p><span className="text-slate-500">Matricule:</span> {user?.matricule}</p>
                    <p><span className="text-slate-500">Division:</span> {user?.division_police || 'LSPD'}</p>
                    <p><span className="text-slate-500">Grade:</span> {user?.grade_police || 'Officier'}</p>
                  </div>
                </div>

                {myPatrouille ? (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                    <p className="text-xs text-slate-400 uppercase font-bold mb-2">Statut Actuel</p>
                    <p className="text-2xl font-black text-emerald-400">{myPatrouille.statut}</p>
                    {myPatrouille.statut === 'Disponible' && (
                      <p className="text-xs text-emerald-300 mt-2">✓ Vous êtes dans la file d'attente dispatch</p>
                    )}
                  </div>
                ) : maDemande ? (
                  <div className="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                    <p className="text-xs text-cyan-400 uppercase font-bold mb-2">⏳ Demande En Attente</p>
                    <p className="text-sm text-cyan-300 mb-3">Votre demande de patrouille a été envoyée au dispatcher.</p>
                    <EnergyButton
                      variant="danger"
                      size="sm"
                      icon={X}
                      onClick={handleAnnulerDemande}
                      className="w-full"
                    >
                      Annuler la demande
                    </EnergyButton>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                    <p className="text-xs text-amber-400 uppercase font-bold mb-2">⚠️ Aucune Patrouille Active</p>
                    <p className="text-sm text-amber-300 mb-3">Demandez une patrouille au dispatcher pour prendre votre service.</p>
                    <EnergyButton
                      variant="success"
                      size="sm"
                      icon={Plus}
                      onClick={handleDemanderPatrouille}
                      className="w-full"
                    >
                      Demander une patrouille
                    </EnergyButton>
                  </div>
                )}
              </div>
            </HolographicCard>

            {/* Gestion de ma patrouille */}
            <HolographicCard title="Ma Patrouille" icon={Navigation} glowColor="cyan">
              {myPatrouille ? (
                <PatrouilleSelfManager
                  patrouille={myPatrouille}
                  onUpdate={handleUpdatePatrouilleInfo}
                />
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <Navigation className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Vous n'avez pas de patrouille active</p>
                  <p className="text-xs mt-2">Le dispatcher doit créer votre unité</p>
                </div>
              )}
            </HolographicCard>
          </div>

          {myPatrouille && (
            <div className="mt-6">
              <h2 className="text-2xl font-black text-white mb-4 tracking-tight">
                📋 Mon Tableau de Bord
              </h2>
              <PatrouilleBoard
                patrouilles={patrouilles.filter(p => !p.heure_fin)}
                onStatusChange={handlePatrouilleStatusChange}
                readOnly={false}
              />
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  // Vue Dispatcher (gestion complète)
  return (
    <div className="min-h-screen p-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              🎧 MODE DISPATCHER
            </h1>
            <p className="text-slate-400">
              {patrouillesActives.length} patrouilles actives • {patrouillesDisponibles.length} en attente
            </p>
          </div>
          <div className="flex gap-3 items-center">
            {activePanicAlerts.length > 0 && (
              <motion.button
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.5, repeat: Infinity }}
                onClick={() => setShowPanicPanel(true)}
                className="relative px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 to-red-800
                  border-2 border-red-500 shadow-xl shadow-red-500/50
                  text-white font-black uppercase tracking-wider
                  flex items-center gap-3"
              >
                <AlertTriangle className="w-6 h-6" />
                {activePanicAlerts.length} Alerte{activePanicAlerts.length > 1 ? 's' : ''} Panique
                <span className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full
                  flex items-center justify-center text-white font-bold text-sm
                  animate-pulse">
                  {activePanicAlerts.length}
                </span>
              </motion.button>
            )}
            <EnergyButton variant="danger" icon={X} onClick={() => setModeDispatcher(false)}>
              Quitter Mode Dispatcher
            </EnergyButton>
          </div>
        </div>



        {/* Officiers en attente - À dispatcher en patrouille */}
        <div className="mt-6">
          <HolographicCard title="👮 Officiers en Attente - À Organiser en Patrouille" icon={Users} glowColor="purple">
            <div className="mb-3 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <p className="text-xs text-purple-300">
                ℹ️ Créez des patrouilles pour les officiers disponibles en file d'attente.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {patrouillesDisponibles.map(patrouille => (
                <motion.div
                  key={patrouille.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="p-4 rounded-xl bg-gradient-to-br from-purple-900/40 to-purple-800/40 border-2 border-purple-500/30 shadow-lg relative"
                >
                  <button
                    onClick={() => handleDeletePatrouille(patrouille.id)}
                    className="absolute top-2 right-2 p-1 rounded bg-red-500/20 hover:bg-red-500/40 text-red-400 transition-colors"
                    title="Supprimer patrouille"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="flex items-center justify-between mb-3 pr-8">
                    <div className="flex items-center gap-2">
                      <UserCircle className="w-5 h-5 text-purple-400" />
                      <span className="font-bold text-white">{patrouille.agent_nom}</span>
                    </div>
                    <span className="font-mono text-xs text-purple-300">{patrouille.unite}</span>
                  </div>
                  {patrouille.partenaire_nom && (
                    <div className="flex items-center gap-2 mb-2 text-xs text-purple-300">
                      <Users className="w-3 h-3" />
                      <span>+ {patrouille.partenaire_nom}</span>
                    </div>
                  )}
                  {patrouille.membres && patrouille.membres.length > 1 && (
                    <div className="mb-2 text-xs text-purple-300">
                      <Users className="w-3 h-3 inline mr-1" />
                      {patrouille.membres.length} membres
                    </div>
                  )}
                  <div className="space-y-1 text-xs text-slate-400 mb-3">
                    {patrouille.position_actuelle && <p>📍 {patrouille.position_actuelle}</p>}
                    {patrouille.secteur && <p>🗺️ {patrouille.secteur}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs text-emerald-400 font-bold">Disponible</span>
                  </div>
                </motion.div>
              ))}
              
              {demandesEnAttente.map(demande => (
                <motion.div
                  key={demande.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="p-4 rounded-xl bg-gradient-to-br from-amber-900/40 to-amber-800/40 border-2 border-amber-500/30 shadow-lg relative"
                >
                  <button
                    onClick={() => deleteDemandePatrouilleMutation.mutate(demande.id)}
                    className="absolute top-2 right-2 p-1 rounded bg-red-500/20 hover:bg-red-500/40 text-red-400 transition-colors"
                    title="Refuser la demande"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-2 mb-3 pr-8">
                    <UserCircle className="w-5 h-5 text-amber-400" />
                    <span className="font-bold text-white">{demande.officier_nom}</span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-400 mb-3">
                    <p>📛 {demande.matricule}</p>
                    <p>🏢 {demande.division}</p>
                    <p>⭐ {demande.grade}</p>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-xs text-amber-400 font-bold">En attente dispatch</span>
                  </div>
                  <EnergyButton
                    variant="success"
                    icon={CheckCircle}
                    onClick={() => handleAccepterDemande(demande)}
                    className="w-full"
                    size="sm"
                  >
                    Créer Patrouille
                  </EnergyButton>
                </motion.div>
              ))}

              {patrouillesDisponibles.length === 0 && demandesEnAttente.length === 0 && (
                <div className="col-span-3 text-center py-8 text-slate-400">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Aucune demande de patrouille en attente</p>
                  <p className="text-xs mt-2">Les officiers doivent demander une patrouille depuis leur interface</p>
                </div>
              )}
            </div>
          </HolographicCard>
        </div>



        {/* Board Patrouilles (Trello) - Vue Dispatcher (lecture seule) */}
        <div className="mt-6">
          <div className="mb-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-xs text-amber-300">
              ℹ️ Les officiers gèrent eux-mêmes leur statut. Vous pouvez uniquement visualiser les cartes.
            </p>
          </div>
          <PatrouilleBoard
            patrouilles={patrouilles}
            onStatusChange={handlePatrouilleStatusChange}
            readOnly={true}
          />
        </div>

        {/* Modals */}
        {showCreatePatrouilleModal && selectedOfficier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl">
              <HolographicCard title={`Créer Patrouille - ${selectedOfficier.prenom} ${selectedOfficier.nom}`} icon={Radio} glowColor="cyan">
                <form onSubmit={handleCreatePatrouilleForOfficier} className="space-y-4">
                  <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg mb-4">
                    <div className="text-sm text-cyan-300 space-y-1">
                      <p><span className="font-bold">Officier:</span> {selectedOfficier.officier_nom}</p>
                      <p><span className="font-bold">Matricule:</span> {selectedOfficier.matricule}</p>
                      <p><span className="font-bold">Division:</span> {selectedOfficier.division}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                   <div>
                     <Label>Indicatif Radio *</Label>
                     <Input
                       value={uniteFormData.unite || ''}
                       onChange={(e) => setUniteFormData({...uniteFormData, unite: e.target.value})}
                       className="bg-slate-800/50 border-slate-600/50 text-white"
                       placeholder="ADAM-12"
                       required
                     />
                   </div>
                   <div>
                     <Label>Véhicule (Plaque)</Label>
                     <Input
                       value={uniteFormData.vehicule_plaque || ''}
                       onChange={(e) => setUniteFormData({...uniteFormData, vehicule_plaque: e.target.value})}
                       className="bg-slate-800/50 border-slate-600/50 text-white"
                       placeholder="ABC123"
                     />
                   </div>
                   <div className="col-span-2">
                     <Label>Partenaire (Optionnel)</Label>
                     <Select 
                       value={uniteFormData.partenaire_email || ''} 
                       onValueChange={(val) => setUniteFormData({...uniteFormData, partenaire_email: val})}
                     >
                       <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                         <SelectValue placeholder="Aucun partenaire" />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value={null}>Aucun</SelectItem>
                         {officiersPourPartenaire.map(officier => (
                           <SelectItem key={officier.id} value={officier.email_genere}>
                             {officier.prenom} {officier.nom} ({officier.matricule})
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                   <div>
                     <Label>Position Initiale *</Label>
                     <Input
                       value={uniteFormData.position_actuelle || ''}
                       onChange={(e) => setUniteFormData({...uniteFormData, position_actuelle: e.target.value})}
                       className="bg-slate-800/50 border-slate-600/50 text-white"
                       placeholder="Base LSPD"
                       required
                     />
                   </div>
                   <div>
                     <Label>Secteur *</Label>
                     <Input
                       value={uniteFormData.secteur || ''}
                       onChange={(e) => setUniteFormData({...uniteFormData, secteur: e.target.value})}
                       className="bg-slate-800/50 border-slate-600/50 text-white"
                       placeholder="Centre-ville"
                       required
                     />
                   </div>
                  </div>

                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300">
                    <p>✓ La patrouille sera créée avec le statut "Disponible" et apparaîtra dans la file d'attente dispatch.</p>
                  </div>

                  <div className="flex gap-3 justify-end pt-4">
                    <EnergyButton 
                      type="button" 
                      variant="danger" 
                      icon={X} 
                      onClick={() => {
                        setShowCreatePatrouilleModal(false);
                        setSelectedOfficier(null);
                        setUniteFormData({});
                      }}
                    >
                      Annuler
                    </EnergyButton>
                    <EnergyButton type="submit" variant="success" icon={CheckCircle}>
                      Créer Patrouille
                    </EnergyButton>
                  </div>
                </form>
              </HolographicCard>
            </motion.div>
          </div>
        )}

        {/* Panel des alertes panique - DISPATCHER SEULEMENT */}
        {showPanicPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900
                rounded-2xl border-2 border-red-500/50 shadow-2xl shadow-red-500/30
                max-w-4xl w-full max-h-[80vh] overflow-y-auto p-8"
            >
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-red-500/30">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                  <h2 className="text-3xl font-black text-red-500 uppercase tracking-wider">
                    Alertes Panique Actives
                  </h2>
                </div>
                <button
                  onClick={() => setShowPanicPanel(false)}
                  className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              {activePanicAlerts.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  Aucune alerte panique active
                </div>
              ) : (
                <div className="space-y-4">
                  {activePanicAlerts.map((alert) => (
                    <motion.div
                      key={alert.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="bg-gradient-to-r from-red-900/30 to-red-800/30
                        border-2 border-red-500/50 rounded-xl p-6
                        shadow-lg shadow-red-500/20"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-2xl font-bold text-white mb-2">
                            {alert.officier_nom}
                          </h3>
                          <div className="flex gap-4 text-sm text-slate-300">
                            <span>Matricule: {alert.matricule}</span>
                            <span>Unité: {alert.unite}</span>
                          </div>
                        </div>
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                          className="text-red-500 text-4xl"
                        >
                          🚨
                        </motion.div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-slate-800/50 rounded-lg p-3">
                          <div className="text-xs text-slate-400 mb-1">Localisation</div>
                          <div className="text-white font-bold">{alert.localisation}</div>
                        </div>
                        <div className="bg-slate-800/50 rounded-lg p-3">
                          <div className="text-xs text-slate-400 mb-1">Déclenchement</div>
                          <div className="text-white font-bold">
                            {new Date(alert.date_declenchement).toLocaleString('fr-FR')}
                          </div>
                        </div>
                      </div>

                      <EnergyButton
                        variant="success"
                        icon={CheckCircle}
                        onClick={async () => {
                          try {
                            const compteId = sessionStorage.getItem('mdt_user_compte_id');
                            const comptes = await base44.entities.DemandeCompte.list();
                            const compte = comptes.find(c => c.id === compteId);

                            await base44.entities.AlertePanique.update(alert.id, {
                              statut: 'Résolu',
                              resolu_par: compte ? `${compte.prenom} ${compte.nom}` : 'Dispatcher',
                              date_resolution: new Date().toISOString()
                            });

                            if (onAlertsUpdate) onAlertsUpdate();
                            setShowPanicPanel(false);
                          } catch (err) {
                            console.error('Error resolving panic alert:', err);
                          }
                        }}
                        className="w-full"
                      >
                        Résoudre l'alerte
                      </EnergyButton>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}

      </motion.div>
    </div>
  );
}