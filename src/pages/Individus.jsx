import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import DocumentGenerateur from '../components/mdt/DocumentGenerateur';
import {
  Users,
  Plus,
  Search,
  UserCheck,
  AlertTriangle,
  FileText,
  Calendar,
  MapPin,
  Phone,
  Shield,
  X,
  Upload
} from 'lucide-react';
import { Image as ImageIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Individus() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedIndividu, setSelectedIndividu] = useState(null);
  const [formData, setFormData] = useState({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showCasierDoc, setShowCasierDoc] = useState(false);

  const queryClient = useQueryClient();

  const { data: individus = [], isLoading } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list('-created_date', 100)
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 200)
  });

  const { data: decisions = [] } = useQuery({
    queryKey: ['decisions'],
    queryFn: () => base44.entities.DecisionJudiciaire.list('-created_date', 200)
  });

  const { data: detentions = [] } = useQuery({
    queryKey: ['detentions'],
    queryFn: () => base44.entities.Detention.list('-created_date', 200)
  });

  const { data: condamnations = [] } = useQuery({
    queryKey: ['condamnations'],
    queryFn: () => base44.entities.Condamnation.list('-created_date', 200)
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date', 200)
  });

  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes'],
    queryFn: () => base44.entities.Plainte.list('-created_date', 200)
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Individu.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['individus']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Individu.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['individus']);
      setSelectedIndividu(null);
      setShowForm(false);
    }
  });

  const filteredIndividus = individus.filter(i =>
    `${i.prenom} ${i.nom}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.telephone?.includes(searchTerm)
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedIndividu) {
      updateMutation.mutate({ id: selectedIndividu.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openForm = (individu = null) => {
    if (individu) {
      setSelectedIndividu(individu);
      setFormData(individu);
    } else {
      setSelectedIndividu(null);
      setFormData({});
    }
    setShowForm(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, photo_url: result.file_url });
    } catch (error) {
      alert('Erreur lors de l\'upload de la photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const individuColumns = [
    { 
      key: 'nom', 
      label: 'Identité',
      render: (val, row) => (
        <div>
          <p className="font-bold text-white">{row.prenom} {val}</p>
          <p className="text-xs text-slate-400">Né(e) le {new Date(row.date_naissance).toLocaleDateString('fr-FR')}</p>
        </div>
      )
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Recherché': 'bg-red-500/20 text-red-400 border-red-500/50',
          'En détention': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Probation': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
          'Libéré': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Aucun': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Aucun']}`}>
            {val}
          </span>
        );
      }
    },
    {
      key: 'dangereux',
      label: 'Menace',
      render: (val, row) => val ? (
        <div className="flex items-center gap-1">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <span className="text-xs text-red-400">{row.niveau_menace}</span>
        </div>
      ) : <span className="text-xs text-emerald-400">Aucune</span>
    },
    { 
      key: 'telephone', 
      label: 'Contact',
      render: (val) => val || <span className="text-slate-500">-</span>
    },
    { 
      key: 'permis_conduire', 
      label: 'Permis',
      render: (val) => (
        <span className={`text-xs ${val === 'Valide' ? 'text-emerald-400' : 'text-slate-400'}`}>
          {val}
        </span>
      )
    }
  ];

  // Calculer les affaires liées à l'individu sélectionné
  const getAffairesIndividu = (individuId) => {
    return affaires.filter(a => 
      a.suspects_ids?.includes(individuId) || 
      a.victimes_ids?.includes(individuId)
    );
  };

  // Calculer les rapports et plaintes liés
  const getRapportsIndividu = (individuId) => {
    return rapports.filter(r => 
      r.personnes_impliquees?.includes(individuId)
    );
  };

  const getPlaintesIndividu = (individuId) => {
    return plaintes.filter(p => 
      p.plaignant_id === individuId || 
      p.contre_id === individuId
    );
  };

  // Calculer le casier judiciaire
  const getCasierJudiciaire = (individuId) => {
    const affairesLiees = affaires.filter(a => a.suspects_ids?.includes(individuId));
    const decisionsLiees = decisions.filter(d => d.accuse_id === individuId);
    const detentionsLiees = detentions.filter(d => d.individu_id === individuId);
    const condamnationsLiees = condamnations.filter(c => c.condamne_id === individuId);
    const rapportsLies = getRapportsIndividu(individuId);
    const plaintesLiees = getPlaintesIndividu(individuId);
    
    return {
      affaires: affairesLiees,
      decisions: decisionsLiees,
      detentions: detentionsLiees,
      condamnations: condamnationsLiees,
      rapports: rapportsLies,
      plaintes: plaintesLiees,
      totalAffaires: affairesLiees.length,
      totalCondamnations: decisionsLiees.filter(d => d.type === 'Condamnation').length + condamnationsLiees.length,
      totalPeineDetention: decisionsLiees.reduce((sum, d) => sum + (d.peine_detention_mois || 0), 0) + condamnationsLiees.reduce((sum, c) => sum + (c.duree_detention_mois || 0), 0),
      totalAmendes: decisionsLiees.reduce((sum, d) => sum + (d.peine_amende || 0), 0) + condamnationsLiees.reduce((sum, c) => sum + (c.amende_totale || 0), 0),
      enDetention: detentionsLiees.some(d => d.statut === 'En cours')
    };
  };

  return (
    <div className="min-h-screen p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              BASE INDIVIDUS
            </h1>
            <p className="text-slate-400">{individus.length} individus recensés</p>
          </div>
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Nouveau Recensement
          </EnergyButton>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par nom, prénom ou téléphone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white text-lg"
            />
          </div>
        </div>

        {/* Table */}
        <HolographicCard title="Fichier Central" icon={Users} glowColor="cyan">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filteredIndividus.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucun individu trouvé</p>
            </div>
          ) : (
            <HolographicTable
              columns={individuColumns}
              data={filteredIndividus}
              onRowClick={(row) => openForm(row)}
            />
          )}
        </HolographicCard>

        {/* Modal Form/Détails */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={selectedIndividu ? 'Profil Individu' : 'Nouveau Recensement'}
                icon={UserCheck}
                glowColor="gold"
              >
                {selectedIndividu && (
                  <div className="mb-6 p-4 rounded-lg bg-slate-800/50 border border-cyan-500/20">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">
                          {selectedIndividu.prenom} {selectedIndividu.nom}
                        </h3>
                        <div className="flex gap-4 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(selectedIndividu.date_naissance).toLocaleDateString('fr-FR')}
                          </span>
                          {selectedIndividu.telephone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-4 h-4" />
                              {selectedIndividu.telephone}
                            </span>
                          )}
                        </div>
                      </div>
                      {selectedIndividu.dangereux && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/20 border border-red-500/50">
                          <AlertTriangle className="w-5 h-5 text-red-400" />
                          <div>
                            <p className="text-xs text-red-400 font-bold">INDIVIDU DANGEREUX</p>
                            <p className="text-xs text-red-300">{selectedIndividu.niveau_menace}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Casier Judiciaire */}
                    {selectedIndividu && (
                      <div className="mt-4 pt-4 border-t border-red-500/20">
                        <h4 className="text-sm font-bold text-red-400 mb-3 flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          CASIER JUDICIAIRE
                        </h4>
                        
                        {getCasierJudiciaire(selectedIndividu.id).totalAffaires === 0 && 
                         getCasierJudiciaire(selectedIndividu.id).totalCondamnations === 0 ? (
                          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
                            <p className="text-sm text-emerald-400 font-bold">✓ CASIER VIERGE</p>
                            <p className="text-xs text-slate-400 mt-1">Aucun antécédent judiciaire</p>
                          </div>
                        ) : (
                          <>
                        
                        {/* Stats du casier */}
                        <div className="grid grid-cols-4 gap-3 mb-4">
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                            <p className="text-xs text-red-400">Affaires</p>
                            <p className="text-2xl font-black text-white">{getCasierJudiciaire(selectedIndividu.id).totalAffaires}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                            <p className="text-xs text-amber-400">Condamnations</p>
                            <p className="text-2xl font-black text-white">{getCasierJudiciaire(selectedIndividu.id).totalCondamnations}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
                            <p className="text-xs text-purple-400">Peines (mois)</p>
                            <p className="text-2xl font-black text-white">{getCasierJudiciaire(selectedIndividu.id).totalPeineDetention}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                            <p className="text-xs text-green-400">Amendes ($)</p>
                            <p className="text-2xl font-black text-white">{getCasierJudiciaire(selectedIndividu.id).totalAmendes.toLocaleString()}</p>
                          </div>
                        </div>

                        {/* Récidive */}
                        {selectedIndividu.nb_recidives > 0 && (
                          <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 mb-4">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="w-5 h-5 text-red-400" />
                              <div>
                                <p className="text-sm font-bold text-red-400">RÉCIDIVISTE</p>
                                <p className="text-xs text-red-300">{selectedIndividu.nb_recidives} récidive(s) détectée(s)</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Détention en cours */}
                        {getCasierJudiciaire(selectedIndividu.id).enDetention && (
                          <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-500/50 mb-4">
                            <div className="flex items-center gap-2">
                              <Shield className="w-5 h-5 text-amber-400" />
                              <p className="text-sm font-bold text-amber-400">EN DÉTENTION ACTUELLEMENT</p>
                            </div>
                          </div>
                        )}

                        {/* Condamnations */}
                        {getCasierJudiciaire(selectedIndividu.id).condamnations.length > 0 && (
                          <div className="mb-4">
                            <h5 className="text-xs font-bold text-slate-400 mb-2 uppercase">Condamnations</h5>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {getCasierJudiciaire(selectedIndividu.id).condamnations.map(condamnation => (
                                <div key={condamnation.id} className="p-3 rounded-lg bg-red-900/20 border border-red-500/50">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-xs font-mono text-red-400">{condamnation.numero}</p>
                                      <p className="text-sm font-bold text-white mt-1">CONDAMNATION</p>
                                      {condamnation.infractions && condamnation.infractions.length > 0 && (
                                        <div className="mt-2 space-y-1">
                                          {condamnation.infractions.slice(0, 3).map((inf, idx) => (
                                            <p key={idx} className="text-xs text-slate-400">• {inf.libelle}</p>
                                          ))}
                                        </div>
                                      )}
                                      <div className="flex gap-3 mt-2 text-xs">
                                        {condamnation.duree_detention_mois > 0 && (
                                          <span className="text-purple-400">🔒 {condamnation.duree_detention_mois} mois</span>
                                        )}
                                        {condamnation.amende_totale > 0 && (
                                          <span className="text-green-400">💰 {condamnation.amende_totale.toLocaleString()}$</span>
                                        )}
                                      </div>
                                    </div>
                                    <span className="px-2 py-1 rounded text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/50">
                                      VERROUILLÉ
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-2">
                                    {new Date(condamnation.date_condamnation).toLocaleDateString('fr-FR')} — Juge {condamnation.juge_nom}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Décisions judiciaires */}
                        {getCasierJudiciaire(selectedIndividu.id).decisions.length > 0 && (
                          <div className="mb-4">
                            <h5 className="text-xs font-bold text-slate-400 mb-2 uppercase">Décisions Judiciaires</h5>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {getCasierJudiciaire(selectedIndividu.id).decisions.map(decision => (
                                <div key={decision.id} className="p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-xs font-mono text-cyan-400">{decision.numero}</p>
                                      <p className="text-sm font-bold text-white mt-1">{decision.type}</p>
                                      {decision.infractions_retenues && decision.infractions_retenues.length > 0 && (
                                        <div className="mt-2 space-y-1">
                                          {decision.infractions_retenues.slice(0, 2).map((inf, idx) => (
                                            <p key={idx} className="text-xs text-slate-400">• {inf.libelle}</p>
                                          ))}
                                        </div>
                                      )}
                                      <div className="flex gap-3 mt-2 text-xs">
                                        {decision.peine_detention_mois > 0 && (
                                          <span className="text-purple-400">🔒 {decision.peine_detention_mois} mois</span>
                                        )}
                                        {decision.peine_amende > 0 && (
                                          <span className="text-green-400">💰 {decision.peine_amende.toLocaleString()}$</span>
                                        )}
                                      </div>
                                    </div>
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                                      decision.type === 'Condamnation' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
                                    }`}>
                                      {decision.statut}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-2">
                                    {new Date(decision.date_decision).toLocaleDateString('fr-FR')} — Juge {decision.juge_nom}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Rapports */}
                        {getCasierJudiciaire(selectedIndividu.id).rapports.length > 0 && (
                          <div className="mb-4">
                            <h5 className="text-xs font-bold text-slate-400 mb-2 uppercase">Rapports ({getCasierJudiciaire(selectedIndividu.id).rapports.length})</h5>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {getCasierJudiciaire(selectedIndividu.id).rapports.map(rapport => (
                                <div key={rapport.id} className={`p-3 rounded-lg ${
                                  rapport.type === 'Arrestation' ? 'bg-red-900/20 border border-red-500/30' : 'bg-blue-900/20 border border-blue-500/30'
                                }`}>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className={`text-xs font-mono ${rapport.type === 'Arrestation' ? 'text-red-400' : 'text-blue-400'}`}>
                                        {rapport.numero}
                                      </p>
                                      <p className="text-sm font-bold text-white mt-1">{rapport.type}</p>
                                      <p className="text-xs text-slate-300 mt-1">{rapport.titre}</p>
                                    </div>
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                                      rapport.type === 'Arrestation' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'
                                    }`}>
                                      {rapport.statut}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-2">
                                    {new Date(rapport.date_intervention).toLocaleDateString('fr-FR')} — {rapport.agent_nom}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Plaintes */}
                        {getCasierJudiciaire(selectedIndividu.id).plaintes.length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold text-slate-400 mb-2 uppercase">Plaintes ({getCasierJudiciaire(selectedIndividu.id).plaintes.length})</h5>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {getCasierJudiciaire(selectedIndividu.id).plaintes.map(plainte => (
                                <div key={plainte.id} className="p-3 rounded-lg bg-amber-900/20 border border-amber-500/30">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <p className="text-xs font-mono text-amber-400">{plainte.numero}</p>
                                      <p className="text-sm font-bold text-white mt-1">{plainte.type}</p>
                                      <p className="text-xs text-slate-400 mt-1">
                                        {plainte.plaignant_id === selectedIndividu.id ? '📝 Plaignant' : '⚠️ Mis en cause'}
                                      </p>
                                    </div>
                                    <span className="px-2 py-1 rounded text-xs font-bold bg-amber-500/20 text-amber-400">
                                      {plainte.statut}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-2">
                                    {new Date(plainte.date_depot).toLocaleDateString('fr-FR')}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        </>
                        )}
                      </div>
                    )}

                    {/* Actions Rapides */}
                    {selectedIndividu && (
                      <div className="mt-4 pt-4 border-t border-cyan-500/20">
                        <h4 className="text-sm font-bold text-slate-300 mb-3">Actions Rapides</h4>
                        <div className="mb-2">
                          <EnergyButton 
                            variant="gold" 
                            size="sm"
                            onClick={() => setShowCasierDoc(true)}
                            className="w-full"
                          >
                            📄 Générer Casier Judiciaire
                          </EnergyButton>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <EnergyButton 
                            variant="primary" 
                            size="sm"
                            onClick={() => {
                              const rapport = {
                                type: 'Arrestation',
                                titre: `Arrestation - ${selectedIndividu.prenom} ${selectedIndividu.nom}`,
                                description: `Arrestation de ${selectedIndividu.prenom} ${selectedIndividu.nom}`,
                                date_intervention: new Date().toISOString(),
                                personnes_impliquees: [selectedIndividu.id],
                                statut: 'Brouillon'
                              };
                              sessionStorage.setItem('quick_rapport', JSON.stringify(rapport));
                              sessionStorage.setItem('mdt_page', 'Rapports');
                              window.dispatchEvent(new Event('storage'));
                              window.location.reload();
                            }}
                          >
                            📋 Rapport Arrestation
                          </EnergyButton>
                          <EnergyButton 
                            variant="danger" 
                            size="sm"
                            onClick={() => {
                              const detention = {
                                individu_id: selectedIndividu.id,
                                individu_nom: `${selectedIndividu.prenom} ${selectedIndividu.nom}`,
                                motif: '',
                                date_debut: new Date().toISOString(),
                                statut: 'En cours'
                              };
                              sessionStorage.setItem('quick_detention', JSON.stringify(detention));
                              sessionStorage.setItem('mdt_page', 'Detention');
                              window.dispatchEvent(new Event('storage'));
                              window.location.reload();
                            }}
                          >
                            🔒 Placer en Détention
                          </EnergyButton>
                          <EnergyButton 
                            variant="warning" 
                            size="sm"
                            onClick={() => {
                              const plainte = {
                                contre_id: selectedIndividu.id,
                                contre_nom: `${selectedIndividu.prenom} ${selectedIndividu.nom}`,
                                type: 'Autre',
                                date_faits: new Date().toISOString(),
                                statut: 'À traiter — DD'
                              };
                              sessionStorage.setItem('quick_plainte', JSON.stringify(plainte));
                              sessionStorage.setItem('mdt_page', 'Plaintes');
                              window.dispatchEvent(new Event('storage'));
                              window.location.reload();
                            }}
                          >
                            ⚠️ Déposer Plainte
                          </EnergyButton>
                          <EnergyButton 
                            variant="success" 
                            size="sm"
                            onClick={() => {
                              const audition = {
                                personne_id: selectedIndividu.id,
                                personne_nom: `${selectedIndividu.prenom} ${selectedIndividu.nom}`,
                                type: 'Suspect',
                                date_audition: new Date().toISOString(),
                                statut: 'Programmée',
                                lieu: 'Commissariat'
                              };
                              sessionStorage.setItem('quick_audition', JSON.stringify(audition));
                              sessionStorage.setItem('mdt_page', 'Auditions');
                              window.dispatchEvent(new Event('storage'));
                              window.location.reload();
                            }}
                          >
                            🎤 Auditionner
                          </EnergyButton>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Photo Upload Section */}
                  <div className="p-4 rounded-lg bg-slate-800/30 border border-cyan-500/20">
                    <Label className="flex items-center gap-2 mb-3">
                      <ImageIcon className="w-4 h-4 text-cyan-400" />
                      Photo d'Identité
                    </Label>
                    <div className="flex items-center gap-4">
                      {formData.photo_url ? (
                        <div className="relative">
                          <img 
                            src={formData.photo_url} 
                            alt="Photo" 
                            className="w-32 h-32 object-cover rounded-lg border-2 border-cyan-500/30"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setFormData({ ...formData, photo_url: '' });
                            }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="w-32 h-32 border-2 border-dashed border-slate-600 rounded-lg flex items-center justify-center bg-slate-900/50">
                          <ImageIcon className="w-8 h-8 text-slate-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          type="file"
                          id="photo-upload"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            document.getElementById('photo-upload').click();
                          }}
                          disabled={uploadingPhoto}
                          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 text-white rounded-lg font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                        >
                          <Upload className="w-4 h-4" />
                          {uploadingPhoto ? 'Upload en cours...' : 'Uploader une photo'}
                        </button>
                        <p className="text-xs text-slate-500 mt-2">
                          Format: JPG, PNG, GIF (Max 10MB)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="prenom">Prénom *</Label>
                      <Input
                        id="prenom"
                        value={formData.prenom || ''}
                        onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="nom">Nom *</Label>
                      <Input
                        id="nom"
                        value={formData.nom || ''}
                        onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="date_naissance">Date de Naissance *</Label>
                      <Input
                        id="date_naissance"
                        type="date"
                        value={formData.date_naissance || ''}
                        onChange={(e) => setFormData({ ...formData, date_naissance: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sexe">Sexe</Label>
                      <Select value={formData.sexe || ''} onValueChange={(val) => setFormData({ ...formData, sexe: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Masculin">Masculin</SelectItem>
                          <SelectItem value="Féminin">Féminin</SelectItem>
                          <SelectItem value="Autre">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="telephone">Téléphone</Label>
                      <Input
                        id="telephone"
                        value={formData.telephone || ''}
                        onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="adresse">Adresse</Label>
                      <Input
                        id="adresse"
                        value={formData.adresse || ''}
                        onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="permis_conduire">Permis de Conduire</Label>
                      <Select value={formData.permis_conduire || 'Aucun'} onValueChange={(val) => setFormData({ ...formData, permis_conduire: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aucun">Aucun</SelectItem>
                          <SelectItem value="Valide">Valide</SelectItem>
                          <SelectItem value="Suspendu">Suspendu</SelectItem>
                          <SelectItem value="Révoqué">Révoqué</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Aucun'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aucun">Aucun</SelectItem>
                          <SelectItem value="Recherché">Recherché</SelectItem>
                          <SelectItem value="En détention">En détention</SelectItem>
                          <SelectItem value="Libéré">Libéré</SelectItem>
                          <SelectItem value="Probation">Probation</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="niveau_menace">Niveau de Menace</Label>
                      <Select value={formData.niveau_menace || 'Faible'} onValueChange={(val) => setFormData({ ...formData, niveau_menace: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Faible">Faible</SelectItem>
                          <SelectItem value="Moyen">Moyen</SelectItem>
                          <SelectItem value="Élevé">Élevé</SelectItem>
                          <SelectItem value="Extrême">Extrême</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        id="dangereux"
                        checked={formData.dangereux || false}
                        onChange={(e) => setFormData({ ...formData, dangereux: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="dangereux" className="flex items-center gap-2 cursor-pointer">
                        <Shield className="w-4 h-4 text-red-400" />
                        Individu Dangereux
                      </Label>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes / Observations</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                    <EnergyButton
                      type="button"
                      variant="danger"
                      icon={X}
                      onClick={() => {
                        setShowForm(false);
                        setSelectedIndividu(null);
                      }}
                    >
                      Annuler
                    </EnergyButton>
                    <EnergyButton
                      type="submit"
                      variant="success"
                      icon={UserCheck}
                      disabled={createMutation.isLoading || updateMutation.isLoading}
                    >
                      {selectedIndividu ? 'Mettre à Jour' : 'Enregistrer'}
                    </EnergyButton>
                  </div>
                </form>
              </HolographicCard>
            </motion.div>
          </div>
        )}

        {/* Document Casier Judiciaire */}
        {showCasierDoc && selectedIndividu && (
          <DocumentGenerateur
            type="casier"
            data={{
              ...selectedIndividu,
              casier: getCasierJudiciaire(selectedIndividu.id)
            }}
            onClose={() => setShowCasierDoc(false)}
          />
        )}
      </motion.div>
    </div>
  );
}