import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Briefcase, Plus, Search, X, CheckCircle, FileText, User, Shield, AlertTriangle, Link as LinkIcon, Send } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Affaires() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});

  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);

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

  const { data: affaires = [], isLoading } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 100)
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date', 200)
  });

  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes'],
    queryFn: () => base44.entities.Plainte.list('-created_date', 200)
  });

  const { data: preuves = [] } = useQuery({
    queryKey: ['preuves'],
    queryFn: () => base44.entities.Preuve.list('-created_date', 200)
  });

  const { data: comptes = [] } = useQuery({
    queryKey: ['comptes'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé', pole: 'AVOCAT' })
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list('-created_date', 200)
  });

  const [selectedSuspects, setSelectedSuspects] = useState([]);
  const [selectedVictimes, setSelectedVictimes] = useState([]);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `AFF-${Date.now()}`;
      const affaire = await base44.entities.Affaire.create({
        ...data,
        numero,
        date_ouverture: new Date().toISOString(),
        agent_responsable: user?.email,
        agent_nom: user?.full_name
      });
      
      // Check for recidive
      if (data.suspects_ids && data.suspects_ids.length > 0) {
        for (const suspectId of data.suspects_ids) {
          const individu = await base44.entities.Individu.list().then(list => 
            list.find(i => i.id === suspectId)
          );
          
          if (individu && individu.historique_affaires && individu.historique_affaires.length > 0) {
            // Récidive détectée
            await base44.entities.Individu.update(suspectId, {
              nb_recidives: (individu.nb_recidives || 0) + 1,
              historique_affaires: [...(individu.historique_affaires || []), affaire.id]
            });
            
            // Log recidive
            await base44.entities.Log.create({
              type_action: 'Création',
              entite_cible: 'Affaire',
              id_cible: affaire.id,
              details: `RÉCIDIVE DÉTECTÉE - Individu ${individu.prenom} ${individu.nom} (${individu.nb_recidives + 1} récidives)`,
              agent_nom: user?.full_name,
              agent_email: user?.email,
              date_action: new Date().toISOString()
            });
          } else if (individu) {
            // First offense
            await base44.entities.Individu.update(suspectId, {
              historique_affaires: [affaire.id]
            });
          }
        }
      }
      
      return affaire;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['individus'] });
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Affaire.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['affaires-procureur'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const transmettreAuProcureurMutation = useMutation({
    mutationFn: (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Transmis Procureur',
        date_transmission_procureur: new Date().toISOString(),
        verrouille_police: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['affaires-procureur'] });
      setSelected(null);
      alert('📤 Affaire transmise au Procureur');
    }
  });

  const filtered = affaires.filter(a =>
    a.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.agent_nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataWithIndividus = {
      ...formData,
      suspects_ids: selectedSuspects,
      victimes_ids: selectedVictimes
    };
    if (selected) {
      updateMutation.mutate({ id: selected.id, data: dataWithIndividus });
    } else {
      createMutation.mutate(dataWithIndividus);
    }
  };

  const openForm = (item = null) => {
    if (item) {
      setSelected(item);
      setFormData(item);
      setSelectedSuspects(item.suspects_ids || []);
      setSelectedVictimes(item.victimes_ids || []);
    } else {
      setSelected(null);
      setFormData({ 
        statut: 'Ouverte', 
        priorite: 'Moyenne', 
        type: 'Délit',
        suspects_ids: [],
        victimes_ids: [],
        rapports_ids: [],
        plaintes_ids: [],
        preuves_ids: [],
        detentions_ids: []
      });
      setSelectedSuspects([]);
      setSelectedVictimes([]);
    }
    setShowForm(true);
  };

  const columns = [
    { 
      key: 'numero', 
      label: 'N° Affaire',
      render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span>
    },
    { key: 'titre', label: 'Titre' },
    { 
      key: 'type', 
      label: 'Type',
      render: (val) => {
        const colors = {
          'Criminel': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Délit': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Contravention': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
          'Administrative': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Délit']}`}>
            {val}
          </span>
        );
      }
    },
    { 
      key: 'priorite', 
      label: 'Priorité',
      render: (val) => {
        const colors = {
          'Urgente': 'bg-red-500/20 text-red-400',
          'Élevée': 'bg-amber-500/20 text-amber-400',
          'Moyenne': 'bg-blue-500/20 text-blue-400',
          'Faible': 'bg-slate-500/20 text-slate-400'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[val] || colors['Moyenne']}`}>
            {val}
          </span>
        );
      }
    },
    { key: 'agent_nom', label: 'Agent' },
    {
      key: 'avocats_noms',
      label: 'Avocats',
      render: (val) => val && val.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {val.map((nom, i) => (
            <span key={i} className="px-2 py-0.5 rounded-full text-xs bg-purple-500/20 text-purple-400 border border-purple-500/50">
              {nom}
            </span>
          ))}
        </div>
      ) : <span className="text-slate-500 text-xs">Aucun</span>
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Ouverte': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
          'En cours': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
          'Clôturée': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Classée': 'bg-slate-500/20 text-slate-400 border-slate-500/50',
          'En appel': 'bg-purple-500/20 text-purple-400 border-purple-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Ouverte']}`}>
            {val}
          </span>
        );
      }
    }
  ];

  return (
    <div className="min-h-screen p-6">
      <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              AFFAIRES JUDICIAIRES
            </h1>
            <p className="text-slate-400">{affaires.length} affaires enregistrées</p>
          </div>
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Nouvelle Affaire
          </EnergyButton>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par numéro, titre ou agent..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white text-lg"
            />
          </div>
        </div>

        <HolographicCard title="Registre des Affaires" icon={Briefcase} glowColor="purple">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucune affaire trouvée</p>
            </div>
          ) : (
            <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
          )}
        </HolographicCard>

        {showForm && (() => {
          // Get fresh data for selected affaire
          const currentAffaire = selected ? affaires.find(a => a.id === selected.id) || selected : null;
          
          return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-5xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={currentAffaire ? `Affaire ${currentAffaire.numero}` : 'Nouvelle Affaire'}
                icon={Briefcase}
                glowColor="purple"
              >
                {currentAffaire && (
                  <div className="mb-6 space-y-4">
                    {/* Bouton Transmettre au Procureur */}
                    {currentAffaire.statut !== 'Transmis Procureur' && currentAffaire.statut !== 'En attente parquet' && currentAffaire.statut !== 'En procès' && !currentAffaire.verrouille_police && (
                      <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                        <h3 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2">
                          <Send className="w-4 h-4" />
                          Transmission au Parquet
                        </h3>
                        <p className="text-slate-300 text-sm mb-3">
                          Cette action transmettra l'affaire au Procureur et verrouillera les modifications.
                        </p>
                        <EnergyButton 
                          variant="warning" 
                          icon={Send}
                          onClick={() => {
                            if (confirm('📤 Transmettre cette affaire au Procureur ?\n\nVous ne pourrez plus la modifier.')) {
                              transmettreAuProcureurMutation.mutate(currentAffaire.id);
                            }
                          }}
                        >
                          Transmettre au Procureur
                        </EnergyButton>
                      </div>
                    )}

                    {/* Statut affaire */}
                    {currentAffaire.verrouille_police && (
                      <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                        <p className="text-red-400 font-bold text-sm">
                          🔒 Affaire verrouillée — Transmise au Parquet
                        </p>
                        <p className="text-slate-400 text-xs mt-1">
                          Modifications réservées au Procureur
                        </p>
                      </div>
                    )}

                    {currentAffaire.statut === 'Refusé par le parquet' && currentAffaire.commentaire_refus_parquet && (
                      <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                        <h3 className="text-red-400 font-bold text-sm mb-2">❌ Refusé par le Parquet</h3>
                        <p className="text-white text-sm">{currentAffaire.commentaire_refus_parquet}</p>
                        <p className="text-xs text-slate-500 mt-2">Refusé par : {currentAffaire.procureur_nom}</p>
                      </div>
                    )}

                    {/* Avocats assignés */}
                    {currentAffaire.avocats_noms && currentAffaire.avocats_noms.length > 0 && (
                      <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/30">
                        <h3 className="text-sm font-bold text-purple-400 mb-3 flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Avocats Assignés ({currentAffaire.avocats_noms.length})
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {currentAffaire.avocats_noms.map((nom, i) => (
                            <div key={i} className="px-3 py-2 rounded bg-slate-800/50 border border-purple-500/50">
                              <p className="text-sm text-purple-300 font-semibold">{nom}</p>
                              <p className="text-xs text-slate-400">{currentAffaire.avocats_emails?.[i]}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 rounded-lg bg-slate-800/50 border border-cyan-500/20">
                        <p className="text-xs text-slate-400 mb-1">Rapports liés</p>
                        <p className="text-2xl font-bold text-cyan-400">{currentAffaire.rapports_ids?.length || 0}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-slate-800/50 border border-amber-500/20">
                        <p className="text-xs text-slate-400 mb-1">Plaintes liées</p>
                        <p className="text-2xl font-bold text-amber-400">{currentAffaire.plaintes_ids?.length || 0}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-slate-800/50 border border-red-500/20">
                        <p className="text-xs text-slate-400 mb-1">Preuves</p>
                        <p className="text-2xl font-bold text-red-400">{currentAffaire.preuves_ids?.length || 0}</p>
                      </div>
                    </div>

                    {/* Rapports liés */}
                    {currentAffaire.rapports_ids && currentAffaire.rapports_ids.length > 0 && (
                      <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                        <h3 className="text-sm font-bold text-cyan-400 mb-3 flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Rapports Liés ({currentAffaire.rapports_ids.length})
                        </h3>
                        <div className="space-y-2">
                          {rapports
                            .filter(r => currentAffaire.rapports_ids.includes(r.id))
                            .map(r => (
                              <div key={r.id} className="p-3 rounded bg-slate-800/50 border border-slate-700/50">
                                <p className="font-mono text-cyan-400 text-xs">{r.numero}</p>
                                <p className="text-sm text-white">{r.titre}</p>
                                <p className="text-xs text-slate-400 mt-1">{r.type} — {r.agent_nom}</p>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Plaintes liées */}
                    {currentAffaire.plaintes_ids && currentAffaire.plaintes_ids.length > 0 && (
                      <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                        <h3 className="text-sm font-bold text-amber-400 mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />
                          Plaintes Liées ({currentAffaire.plaintes_ids.length})
                        </h3>
                        <div className="space-y-2">
                          {plaintes
                            .filter(p => currentAffaire.plaintes_ids.includes(p.id))
                            .map(p => (
                              <div key={p.id} className="p-3 rounded bg-slate-800/50 border border-slate-700/50">
                                <p className="font-mono text-amber-400 text-xs">{p.numero}</p>
                                <p className="text-sm text-white">{p.plaignant_nom} vs {p.contre_nom || 'Inconnu'}</p>
                                <p className="text-xs text-slate-400 mt-1">{p.type}</p>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Preuves liées */}
                    {currentAffaire.preuves_ids && currentAffaire.preuves_ids.length > 0 && (
                      <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                        <h3 className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Preuves Liées ({currentAffaire.preuves_ids.length})
                        </h3>
                        <div className="space-y-2">
                          {preuves
                            .filter(pr => currentAffaire.preuves_ids.includes(pr.id))
                            .map(pr => (
                              <div key={pr.id} className="p-3 rounded bg-slate-800/50 border border-slate-700/50">
                                <p className="font-mono text-red-400 text-xs">{pr.numero}</p>
                                <p className="text-sm text-white">{pr.type} - {pr.description?.substring(0, 80)}{pr.description?.length > 80 ? '...' : ''}</p>
                                <p className="text-xs text-slate-400 mt-1">Collectée par : {pr.agent_collecteur}</p>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {(!currentAffaire.rapports_ids?.length && !currentAffaire.plaintes_ids?.length) && (
                      <div className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50 text-center">
                        <LinkIcon className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                        <p className="text-sm text-slate-400">
                          Aucun rapport ni plainte rattaché à cette affaire. 
                          <br />Utilisez les formulaires de création de rapport/plainte pour les lier.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {currentAffaire?.verrouille_police && (
                    <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-center">
                      <p className="text-red-400 font-bold">🔒 Dossier verrouillé</p>
                      <p className="text-slate-400 text-sm">Modifications interdites - Affaire au Parquet</p>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="titre">Titre de l'Affaire *</Label>
                      <Input
                        id="titre"
                        value={formData.titre || ''}
                        onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="type">Type</Label>
                      <Select value={formData.type || 'Délit'} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Criminel">Criminel</SelectItem>
                          <SelectItem value="Délit">Délit</SelectItem>
                          <SelectItem value="Contravention">Contravention</SelectItem>
                          <SelectItem value="Administrative">Administrative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="priorite">Priorité</Label>
                      <Select value={formData.priorite || 'Moyenne'} onValueChange={(val) => setFormData({ ...formData, priorite: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Urgente">Urgente</SelectItem>
                          <SelectItem value="Élevée">Élevée</SelectItem>
                          <SelectItem value="Moyenne">Moyenne</SelectItem>
                          <SelectItem value="Faible">Faible</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Ouverte'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Ouverte">Ouverte</SelectItem>
                          <SelectItem value="En cours">En cours</SelectItem>
                          <SelectItem value="Clôturée">Clôturée</SelectItem>
                          <SelectItem value="Classée">Classée</SelectItem>
                          <SelectItem value="En appel">En appel</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Suspects */}
                  <div className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
                   <Label className="flex items-center gap-2 mb-3">
                     <AlertTriangle className="w-4 h-4 text-red-400" />
                     <span className="text-red-300">Suspects</span>
                   </Label>
                   <div className="space-y-2">
                     <Select
                       value=""
                       onValueChange={(individuId) => {
                         if (individuId && !selectedSuspects.includes(individuId)) {
                           setSelectedSuspects([...selectedSuspects, individuId]);
                         }
                       }}
                     >
                       <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                         <SelectValue placeholder="Ajouter un suspect..." />
                       </SelectTrigger>
                       <SelectContent>
                         {individus.map(ind => (
                           <SelectItem key={ind.id} value={ind.id}>
                             {ind.prenom} {ind.nom} - {new Date(ind.date_naissance).toLocaleDateString('fr-FR')}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                     {selectedSuspects.length > 0 && (
                       <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-900/50 border border-red-500/20">
                         {selectedSuspects.map(indId => {
                           const ind = individus.find(i => i.id === indId);
                           return ind ? (
                             <div key={indId} className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/50">
                               <span className="text-sm text-white">{ind.prenom} {ind.nom}</span>
                               <button
                                 type="button"
                                 onClick={() => setSelectedSuspects(selectedSuspects.filter(id => id !== indId))}
                                 className="text-red-400 hover:text-red-300"
                               >
                                 <X className="w-3 h-3" />
                               </button>
                             </div>
                           ) : null;
                         })}
                       </div>
                     )}
                   </div>
                  </div>

                  {/* Victimes */}
                  <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                   <Label className="flex items-center gap-2 mb-3">
                     <Shield className="w-4 h-4 text-emerald-400" />
                     <span className="text-emerald-300">Victimes</span>
                   </Label>
                   <div className="space-y-2">
                     <Select
                       value=""
                       onValueChange={(individuId) => {
                         if (individuId && !selectedVictimes.includes(individuId)) {
                           setSelectedVictimes([...selectedVictimes, individuId]);
                         }
                       }}
                     >
                       <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                         <SelectValue placeholder="Ajouter une victime..." />
                       </SelectTrigger>
                       <SelectContent>
                         {individus.map(ind => (
                           <SelectItem key={ind.id} value={ind.id}>
                             {ind.prenom} {ind.nom} - {new Date(ind.date_naissance).toLocaleDateString('fr-FR')}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                     {selectedVictimes.length > 0 && (
                       <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-900/50 border border-emerald-500/20">
                         {selectedVictimes.map(indId => {
                           const ind = individus.find(i => i.id === indId);
                           return ind ? (
                             <div key={indId} className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/50">
                               <span className="text-sm text-white">{ind.prenom} {ind.nom}</span>
                               <button
                                 type="button"
                                 onClick={() => setSelectedVictimes(selectedVictimes.filter(id => id !== indId))}
                                 className="text-emerald-400 hover:text-emerald-300"
                               >
                                 <X className="w-3 h-3" />
                               </button>
                             </div>
                           ) : null;
                         })}
                       </div>
                     )}
                   </div>
                  </div>

                  {/* Affectation Avocats */}
                  <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                   <Label className="flex items-center gap-2 mb-2">
                     <User className="w-4 h-4 text-purple-400" />
                     <span className="text-purple-300">Avocats Assignés</span>
                   </Label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {comptes.map(avocat => (
                        <label key={avocat.id} className="flex items-center gap-2 p-2 rounded hover:bg-slate-800/50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.avocats_emails?.includes(avocat.email_genere) || false}
                            onChange={(e) => {
                              const emails = formData.avocats_emails || [];
                              const noms = formData.avocats_noms || [];
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  avocats_emails: [...emails, avocat.email_genere],
                                  avocats_noms: [...noms, `${avocat.prenom} ${avocat.nom}`]
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  avocats_emails: emails.filter(e => e !== avocat.email_genere),
                                  avocats_noms: noms.filter((_, i) => emails[i] !== avocat.email_genere)
                                });
                              }
                            }}
                            className="rounded border-purple-500/50"
                          />
                          <span className="text-sm text-white">{avocat.prenom} {avocat.nom}</span>
                        </label>
                      ))}
                      {comptes.length === 0 && (
                        <p className="text-xs text-slate-500">Aucun avocat enregistré</p>
                      )}
                    </div>
                    {formData.avocats_emails?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-purple-500/20">
                        <p className="text-xs text-slate-400">
                          {formData.avocats_emails.length} avocat(s) assigné(s)
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="description">Description de l'Affaire *</Label>
                    <Textarea
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      required
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                    <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                      Annuler
                    </EnergyButton>
                    {!currentAffaire?.verrouille_police && (
                      <EnergyButton type="submit" variant="success" icon={CheckCircle} disabled={createMutation.isLoading}>
                        {currentAffaire ? 'Mettre à Jour' : 'Créer l\'Affaire'}
                      </EnergyButton>
                    )}
                  </div>
                </form>
              </HolographicCard>
            </motion.div>
          </div>
        );
        })()}
      </motion.div>
    </div>
  );
}