import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import DocumentGenerateur from '../components/mdt/DocumentGenerateur';
import { 
  Search, X, CheckCircle, XCircle, AlertCircle, FileText, 
  Scale, Shield, User, Send, ArrowLeft, Gavel, Eye, Trash2,
  Edit, Lock, Unlock, Calendar, Mail
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function PanelJuge() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAffaire, setSelectedAffaire] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [user, setUser] = useState(null);
  const [showDocViewer, setShowDocViewer] = useState(false);
  const [docType, setDocType] = useState('');
  const [docData, setDocData] = useState(null);
  const [showVerdictForm, setShowVerdictForm] = useState(false);
  const [selectedIndividu, setSelectedIndividu] = useState(null);
  const [verdictData, setVerdictData] = useState({
    type: 'Condamnation',
    motivation: '',
    peine_detention_mois: 0,
    peine_amende: 0,
    sursis: false,
    sursis_mois: 0,
    probation_mois: 0,
    liberte_conditionnelle: false,
    liberte_conditionnelle_conditions: '',
    sanctions_complementaires: ''
  });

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

  const queryClient = useQueryClient();

  // Affaires transmises au procès
  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires-juge'],
    queryFn: async () => {
      const all = await base44.entities.Affaire.list('-created_date');
      return all.filter(a => 
        a.statut === 'En procès' ||
        a.statut === 'En appel' ||
        a.statut === 'Clôturée'
      );
    },
    enabled: !!user
  });

  const { data: dossiers = [] } = useQuery({
    queryKey: ['dossiers'],
    queryFn: () => base44.entities.DossierEnquete.list('-created_date'),
    enabled: !!user
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date'),
    enabled: !!user
  });

  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes'],
    queryFn: () => base44.entities.Plainte.list('-created_date'),
    enabled: !!user
  });

  const { data: preuves = [] } = useQuery({
    queryKey: ['preuves'],
    queryFn: () => base44.entities.Preuve.list('-created_date'),
    enabled: !!user
  });

  const { data: detentions = [] } = useQuery({
    queryKey: ['detentions'],
    queryFn: () => base44.entities.Detention.list('-created_date'),
    enabled: !!user
  });

  const { data: condamnations = [] } = useQuery({
    queryKey: ['condamnations'],
    queryFn: () => base44.entities.Condamnation.list('-created_date'),
    enabled: !!user
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list('-created_date'),
    enabled: !!user
  });

  const { data: avocats = [] } = useQuery({
    queryKey: ['avocats'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé', pole: 'AVOCAT' }),
    enabled: !!user
  });

  const { data: decisions = [] } = useQuery({
    queryKey: ['decisions'],
    queryFn: () => base44.entities.DecisionJudiciaire.list('-created_date'),
    enabled: !!user
  });

  // Valider l'affaire et permettre le procès
  const validerProcesMutation = useMutation({
    mutationFn: async (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'En procès'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-juge']);
      alert('✅ Affaire validée pour procès');
    }
  });

  // Refuser et renvoyer au procureur
  const refuserProcesMutation = useMutation({
    mutationFn: async ({ affaireId, commentaire }) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'En attente parquet',
        commentaire_refus_parquet: commentaire
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-juge']);
      alert('❌ Affaire renvoyée au procureur');
    }
  });

  // Rendre verdict et créer décision judiciaire
  const rendreVerdictMutation = useMutation({
    mutationFn: async ({ affaireId, verdict }) => {
      // 1. Créer la décision judiciaire
      const decision = await base44.entities.DecisionJudiciaire.create({
        numero: `DEC-${Date.now()}`,
        type: verdict.type,
        affaire_id: affaireId,
        affaire_numero: selectedAffaire.numero,
        juge_email: user.email,
        juge_nom: user.full_name,
        juge_signature: `${user.full_name} - ${new Date().toLocaleDateString('fr-FR')}`,
        procureur_email: selectedAffaire.procureur_email,
        procureur_nom: selectedAffaire.procureur_nom,
        date_decision: new Date().toISOString(),
        infractions_retenues: selectedAffaire.infractions || [],
        peine_detention_mois: verdict.peine_detention_mois,
        peine_amende: verdict.peine_amende,
        sursis: verdict.sursis,
        sursis_mois: verdict.sursis_mois,
        probation_mois: verdict.probation_mois,
        liberte_conditionnelle: verdict.liberte_conditionnelle,
        liberte_conditionnelle_conditions: verdict.liberte_conditionnelle_conditions,
        sanctions_complementaires: verdict.sanctions_complementaires,
        motivation: verdict.motivation,
        statut: 'Rendue',
        verrouille: true
      });

      // 2. Si condamnation, créer condamnation et mettre à jour casier
      if (verdict.type === 'Condamnation') {
        const suspects = selectedAffaire.suspects_ids || [];
        for (const suspectId of suspects) {
          const individu = individus.find(i => i.id === suspectId);
          if (individu) {
            // Créer condamnation
            const condamnation = await base44.entities.Condamnation.create({
              numero: `COND-${Date.now()}-${suspectId.substring(0, 6)}`,
              condamne_id: suspectId,
              condamne_nom: `${individu.prenom} ${individu.nom}`,
              infractions: selectedAffaire.infractions || [],
              peine_totale: verdict.motivation,
              amende_totale: verdict.peine_amende,
              duree_detention_mois: verdict.peine_detention_mois,
              affaire_id: affaireId,
              affaire_numero: selectedAffaire.numero,
              date_condamnation: new Date().toISOString(),
              juge_email: user.email,
              juge_nom: user.full_name,
              verrouille: true
            });

            // Mettre à jour casier individu
            const historique = individu.historique_affaires || [];
            await base44.entities.Individu.update(suspectId, {
              historique_affaires: [...historique, condamnation.id],
              nb_recidives: (individu.nb_recidives || 0) + 1,
              derniere_condamnation: new Date().toISOString()
            });
          }
        }
      }

      // 3. Clôturer l'affaire
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Clôturée',
        date_cloture: new Date().toISOString(),
        verrouille_police: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-juge']);
      queryClient.invalidateQueries(['decisions']);
      queryClient.invalidateQueries(['condamnations']);
      queryClient.invalidateQueries(['individus']);
      setShowVerdictForm(false);
      setVerdictData({
        type: 'Condamnation',
        motivation: '',
        peine_detention_mois: 0,
        peine_amende: 0,
        sursis: false,
        sursis_mois: 0,
        probation_mois: 0,
        liberte_conditionnelle: false,
        liberte_conditionnelle_conditions: '',
        sanctions_complementaires: ''
      });
      alert('⚖️ Verdict rendu et enregistré');
    }
  });

  // Annuler une condamnation
  const annulerCondamnationMutation = useMutation({
    mutationFn: async ({ condamnationId, individuId }) => {
      // Supprimer du casier individu
      const individu = individus.find(i => i.id === individuId);
      if (individu) {
        const historique = (individu.historique_affaires || []).filter(id => id !== condamnationId);
        await base44.entities.Individu.update(individuId, {
          historique_affaires: historique,
          nb_recidives: Math.max(0, (individu.nb_recidives || 0) - 1)
        });
      }
      return base44.entities.Condamnation.delete(condamnationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['condamnations']);
      queryClient.invalidateQueries(['individus']);
      alert('✅ Condamnation annulée');
    }
  });

  // Libérer un détenu
  const libererDetenuMutation = useMutation({
    mutationFn: async (detentionId) => {
      return base44.entities.Detention.update(detentionId, {
        statut: 'Libéré',
        date_liberation: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['detentions']);
      alert('✅ Détenu libéré');
    }
  });

  // Clôturer affaire
  const cloturerAffaireMutation = useMutation({
    mutationFn: async (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Clôturée',
        date_cloture: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-juge']);
      alert('✅ Affaire clôturée');
    }
  });

  const filtered = affaires.filter(a =>
    a.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.titre?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    { 
      key: 'numero', 
      label: 'N° Affaire',
      render: (val) => <span className="font-mono text-purple-400 font-bold">{val}</span>
    },
    { key: 'titre', label: 'Titre' },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'En procès': 'bg-purple-500/20 text-purple-400',
          'En appel': 'bg-amber-500/20 text-amber-400',
          'Clôturée': 'bg-green-500/20 text-green-400'
        };
        return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
      }
    },
    { key: 'procureur_nom', label: 'Procureur' },
    { 
      key: 'date_transmission_proces', 
      label: 'Date Transmission',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    }
  ];

  // Vérifier accès Juge
  if (user?.pole !== 'JUGE') {
    return (
      <div className="p-6 flex items-center justify-center min-h-[80vh]">
        <HolographicCard glowColor="red">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">ACCÈS REFUSÉ</h2>
            <p className="text-slate-400">Ce panel est réservé aux Juges</p>
          </div>
        </HolographicCard>
      </div>
    );
  }

  // Vue détaillée d'une affaire
  if (viewMode === 'detail' && selectedAffaire) {
    const linkedRapports = rapports.filter(r => selectedAffaire.rapports_ids?.includes(r.id));
    const linkedPlaintes = plaintes.filter(p => selectedAffaire.plaintes_ids?.includes(p.id));
    const linkedPreuves = preuves.filter(p => selectedAffaire.preuves_ids?.includes(p.id));
    const linkedDetentions = detentions.filter(d => selectedAffaire.detentions_ids?.includes(d.id));
    const linkedCondamnations = condamnations.filter(c => c.affaire_id === selectedAffaire.id);
    const linkedDecisions = decisions.filter(d => d.affaire_id === selectedAffaire.id);

    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => { setViewMode('list'); setSelectedAffaire(null); }}>
            Retour
          </EnergyButton>
          <div>
            <h1 className="text-3xl font-black text-purple-400">{selectedAffaire.numero}</h1>
            <p className="text-slate-400">{selectedAffaire.titre}</p>
          </div>
        </div>

        {/* Actions Juge */}
        <HolographicCard title="Pouvoirs Judiciaires" icon={Gavel} glowColor="purple">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {selectedAffaire.statut === 'En procès' && (
              <>
                <EnergyButton 
                  variant="success" 
                  icon={Gavel}
                  onClick={() => setShowVerdictForm(true)}
                >
                  Rendre Verdict
                </EnergyButton>
                <EnergyButton 
                  variant="danger" 
                  icon={XCircle}
                  onClick={() => {
                    const commentaire = prompt('Motif de renvoi au procureur :');
                    if (commentaire) {
                      refuserProcesMutation.mutate({ affaireId: selectedAffaire.id, commentaire });
                    }
                  }}
                >
                  Refuser & Renvoyer
                </EnergyButton>
              </>
            )}
            <EnergyButton 
              variant="warning" 
              icon={Calendar}
              onClick={() => alert('🚧 Fonctionnalité en développement')}
            >
              Programmer Audience
            </EnergyButton>
            <EnergyButton 
              variant="primary" 
              icon={FileText}
              onClick={() => alert('🚧 Fonctionnalité en développement')}
            >
              Créer Acte
            </EnergyButton>
            <EnergyButton 
              variant="success" 
              icon={CheckCircle}
              onClick={() => cloturerAffaireMutation.mutate(selectedAffaire.id)}
            >
              Clôturer
            </EnergyButton>
          </div>
        </HolographicCard>

        {/* Formulaire verdict */}
        {showVerdictForm && (
          <HolographicCard title="Rendre Verdict" icon={Gavel} glowColor="purple">
            <div className="space-y-4">
              <div>
                <Label>Type de décision</Label>
                <Select value={verdictData.type} onValueChange={(val) => setVerdictData({...verdictData, type: val})}>
                  <SelectTrigger className="bg-slate-800/50 border-purple-500/30 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Condamnation">Condamnation</SelectItem>
                    <SelectItem value="Relaxe">Relaxe</SelectItem>
                    <SelectItem value="Non-lieu">Non-lieu</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {verdictData.type === 'Condamnation' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Détention (mois)</Label>
                      <Input
                        type="number"
                        value={verdictData.peine_detention_mois}
                        onChange={(e) => setVerdictData({...verdictData, peine_detention_mois: parseInt(e.target.value) || 0})}
                        className="bg-slate-800/50 border-purple-500/30 text-white"
                      />
                    </div>
                    <div>
                      <Label>Amende ($)</Label>
                      <Input
                        type="number"
                        value={verdictData.peine_amende}
                        onChange={(e) => setVerdictData({...verdictData, peine_amende: parseInt(e.target.value) || 0})}
                        className="bg-slate-800/50 border-purple-500/30 text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Probation (mois)</Label>
                      <Input
                        type="number"
                        value={verdictData.probation_mois}
                        onChange={(e) => setVerdictData({...verdictData, probation_mois: parseInt(e.target.value) || 0})}
                        className="bg-slate-800/50 border-purple-500/30 text-white"
                      />
                    </div>
                    <div>
                      <Label>Sursis (mois)</Label>
                      <Input
                        type="number"
                        value={verdictData.sursis_mois}
                        onChange={(e) => setVerdictData({...verdictData, sursis_mois: parseInt(e.target.value) || 0})}
                        className="bg-slate-800/50 border-purple-500/30 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Sanctions complémentaires</Label>
                    <Textarea
                      value={verdictData.sanctions_complementaires}
                      onChange={(e) => setVerdictData({...verdictData, sanctions_complementaires: e.target.value})}
                      className="bg-slate-800/50 border-purple-500/30 text-white"
                      placeholder="Retrait permis, interdictions..."
                    />
                  </div>
                </>
              )}

              <div>
                <Label>Motivation de la décision</Label>
                <Textarea
                  value={verdictData.motivation}
                  onChange={(e) => setVerdictData({...verdictData, motivation: e.target.value})}
                  className="bg-slate-800/50 border-purple-500/30 text-white h-32"
                  placeholder="Motivation détaillée du verdict..."
                  required
                />
              </div>

              <div className="flex gap-3">
                <EnergyButton 
                  variant="success" 
                  icon={Send}
                  onClick={() => {
                    if (!verdictData.motivation.trim()) {
                      alert('La motivation est obligatoire');
                      return;
                    }
                    rendreVerdictMutation.mutate({
                      affaireId: selectedAffaire.id,
                      verdict: verdictData
                    });
                  }}
                >
                  Rendre Verdict
                </EnergyButton>
                <EnergyButton 
                  variant="danger" 
                  icon={X}
                  onClick={() => setShowVerdictForm(false)}
                >
                  Annuler
                </EnergyButton>
              </div>
            </div>
          </HolographicCard>
        )}

        {/* Décisions rendues */}
        {linkedDecisions.length > 0 && (
          <HolographicCard title="Décisions Rendues" icon={Scale} glowColor="gold">
            <div className="space-y-3">
              {linkedDecisions.map(d => (
                <div key={d.id} className="bg-slate-800/50 p-4 rounded-lg border border-amber-500/20">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-mono text-amber-400 font-bold">{d.numero}</p>
                      <p className="text-white font-semibold">{d.type}</p>
                      <p className="text-slate-400 text-sm">{d.motivation}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        {d.date_decision ? new Date(d.date_decision).toLocaleDateString('fr-FR') : ''} — {d.juge_nom}
                      </p>
                    </div>
                    {d.verrouille && <Lock className="w-5 h-5 text-amber-400" />}
                  </div>
                </div>
              ))}
            </div>
          </HolographicCard>
        )}

        {/* Documents */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <HolographicCard title={`Rapports (${linkedRapports.length})`} icon={FileText} glowColor="cyan">
            {linkedRapports.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucun rapport</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {linkedRapports.map(r => (
                  <div key={r.id} className="bg-slate-800/50 p-3 rounded-lg border border-cyan-500/20">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <span className="font-mono text-cyan-400 font-bold text-sm">{r.numero}</span>
                        <p className="text-white text-sm">{r.titre}</p>
                      </div>
                      <EnergyButton 
                        size="sm" 
                        variant="primary" 
                        icon={Eye}
                        onClick={() => {
                          setDocType('rapport');
                          setDocData(r);
                          setShowDocViewer(true);
                        }}
                      >
                        Voir
                      </EnergyButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>

          <HolographicCard title={`Plaintes (${linkedPlaintes.length})`} icon={AlertCircle} glowColor="gold">
            {linkedPlaintes.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucune plainte</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {linkedPlaintes.map(p => (
                  <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-amber-500/20">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <span className="font-mono text-amber-400 font-bold text-sm">{p.numero}</span>
                        <p className="text-white text-sm">{p.plaignant_nom} vs {p.contre_nom}</p>
                      </div>
                      <EnergyButton 
                        size="sm" 
                        variant="warning" 
                        icon={Eye}
                        onClick={() => {
                          setDocType('plainte');
                          setDocData(p);
                          setShowDocViewer(true);
                        }}
                      >
                        Voir
                      </EnergyButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>

          <HolographicCard title={`Preuves (${linkedPreuves.length})`} icon={Shield} glowColor="red">
            {linkedPreuves.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucune preuve</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {linkedPreuves.map(p => (
                  <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-red-500/20">
                    <span className="font-mono text-red-400 font-bold text-sm">{p.numero}</span>
                    <p className="text-white text-sm">{p.type}</p>
                    <p className="text-slate-400 text-xs">{p.description?.substring(0, 60)}...</p>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>

          <HolographicCard title={`Détentions (${linkedDetentions.length})`} icon={Scale} glowColor="purple">
            {linkedDetentions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucune détention</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {linkedDetentions.map(d => (
                  <div key={d.id} className="bg-slate-800/50 p-3 rounded-lg border border-purple-500/20">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <span className="font-mono text-purple-400 font-bold text-sm">{d.numero}</span>
                        <p className="text-white text-sm">{d.individu_nom}</p>
                        <p className="text-slate-400 text-xs">{d.statut} — {d.duree_mois} mois</p>
                      </div>
                      {d.statut !== 'Libéré' && (
                        <EnergyButton 
                          size="sm" 
                          variant="success" 
                          icon={Unlock}
                          onClick={() => {
                            if (confirm(`Libérer ${d.individu_nom} ?`)) {
                              libererDetenuMutation.mutate(d.id);
                            }
                          }}
                        >
                          Libérer
                        </EnergyButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>
        </div>

        {/* Condamnations */}
        {linkedCondamnations.length > 0 && (
          <HolographicCard title={`Condamnations (${linkedCondamnations.length})`} icon={Gavel} glowColor="red">
            <div className="space-y-3">
              {linkedCondamnations.map(cond => (
                <div key={cond.id} className="bg-slate-800/50 p-4 rounded-lg border border-red-500/20">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-mono text-red-400 font-bold">{cond.numero}</p>
                      <p className="text-white font-semibold">{cond.condamne_nom}</p>
                      <p className="text-slate-400 text-sm">
                        {cond.duree_detention_mois} mois — {cond.amende_totale}$ d'amende
                      </p>
                    </div>
                    {cond.verrouille ? (
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4 text-red-400" />
                        <EnergyButton 
                          size="sm" 
                          variant="danger" 
                          icon={Trash2}
                          onClick={() => {
                            if (confirm('⚠️ Annuler cette condamnation ?')) {
                              annulerCondamnationMutation.mutate({
                                condamnationId: cond.id,
                                individuId: cond.condamne_id
                              });
                            }
                          }}
                        >
                          Annuler
                        </EnergyButton>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Non verrouillée</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </HolographicCard>
        )}
      </div>
    );
  }

  // Vue liste principale
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-purple-400">TRIBUNAL</h1>
          <p className="text-slate-400">{affaires.length} affaires au procès</p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher une affaire..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-purple-500/30 text-white"
        />
      </div>

      <HolographicCard title="Affaires au Tribunal" icon={Gavel} glowColor="purple">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune affaire au procès</div>
        ) : (
          <HolographicTable 
            columns={columns} 
            data={filtered} 
            onRowClick={(row) => { setSelectedAffaire(row); setViewMode('detail'); }} 
          />
        )}
      </HolographicCard>

      {/* Document Viewer */}
      {showDocViewer && docData && (
        <DocumentGenerateur
          type={docType}
          data={docData}
          onClose={() => { setShowDocViewer(false); setDocType(''); setDocData(null); }}
        />
      )}
    </div>
  );
}