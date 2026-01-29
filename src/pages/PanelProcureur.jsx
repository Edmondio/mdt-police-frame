import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import DocumentGenerateur from '../components/mdt/DocumentGenerateur';
import { 
  Search, X, CheckCircle, XCircle, AlertCircle, FileText, 
  Scale, Shield, User, Send, ArrowLeft, Gavel, Eye, Trash2
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';

export default function PanelProcureur() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAffaire, setSelectedAffaire] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [user, setUser] = useState(null);
  const [showRefusForm, setShowRefusForm] = useState(false);
  const [commentaireRefus, setCommentaireRefus] = useState('');
  const [showDocViewer, setShowDocViewer] = useState(false);
  const [docType, setDocType] = useState('');
  const [docData, setDocData] = useState(null);
  const [selectedIndividu, setSelectedIndividu] = useState(null);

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

  // Affaires transmises au procureur
  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires-procureur'],
    queryFn: async () => {
      const all = await base44.entities.Affaire.list('-created_date');
      return all.filter(a => 
        a.statut === 'Transmis Procureur' || 
        a.statut === 'En attente parquet' ||
        a.statut === 'En procès'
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

  const validerAffaireMutation = useMutation({
    mutationFn: async (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'En attente parquet',
        procureur_email: user?.email,
        procureur_nom: user?.full_name,
        commentaire_refus_parquet: null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      alert('✅ Affaire validée');
    }
  });

  const refuserAffaireMutation = useMutation({
    mutationFn: async ({ affaireId, commentaire }) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Refusé par le parquet',
        verrouille_police: false,
        commentaire_refus_parquet: commentaire,
        procureur_email: user?.email,
        procureur_nom: user?.full_name
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      setShowRefusForm(false);
      setCommentaireRefus('');
      setSelectedAffaire(null);
      alert('❌ Affaire refusée et renvoyée à la police');
    }
  });

  const transmettreProcesMutation = useMutation({
    mutationFn: async (affaireId) => {
      const affaire = affaires.find(a => a.id === affaireId);
      
      // Vérifier qu'un avocat est assigné
      if (!affaire.avocats_emails || affaire.avocats_emails.length === 0) {
        throw new Error('IMPOSSIBLE : Aucun avocat assigné. Assignez au moins un avocat avant de transmettre au procès.');
      }

      // Logger
      await base44.entities.Log.create({
        type_action: 'Transmission',
        entite_cible: 'Affaire',
        id_cible: affaireId,
        numero_cible: affaire.numero,
        details: 'Transmission au procès (Tribunal)',
        agent_nom: user?.full_name,
        agent_email: user?.email,
        agent_pole: 'PROCUREUR',
        date_action: new Date().toISOString()
      });

      return base44.entities.Affaire.update(affaireId, {
        statut: 'En procès',
        date_transmission_proces: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      alert('⚖️ Affaire transmise au procès');
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const assignerAvocatsMutation = useMutation({
    mutationFn: async ({ affaireId, avocatsEmails, avocatsNoms }) => {
      // Logger l'assignation
      await base44.entities.Log.create({
        type_action: 'Assignation',
        entite_cible: 'Affaire',
        id_cible: affaireId,
        numero_cible: selectedAffaire.numero,
        details: `Assignation de ${avocatsNoms.join(', ')} comme avocat(s) de la défense`,
        agent_nom: user?.full_name,
        agent_email: user?.email,
        agent_pole: 'PROCUREUR',
        date_action: new Date().toISOString()
      });

      return base44.entities.Affaire.update(affaireId, {
        avocats_emails: avocatsEmails,
        avocats_noms: avocatsNoms,
        date_assignation_avocats: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      setViewMode('detail');
      alert('✅ Avocats assignés et notifiés');
    }
  });

  const cloturerAffaireMutation = useMutation({
    mutationFn: async (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Clôturée',
        date_cloture: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      alert('✅ Affaire clôturée');
    }
  });

  const classerAffaireMutation = useMutation({
    mutationFn: async (affaireId) => {
      return base44.entities.Affaire.update(affaireId, {
        statut: 'Classée',
        date_cloture: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['affaires-procureur']);
      alert('📁 Affaire classée sans suite');
    }
  });

  const supprimerLigneCasierMutation = useMutation({
    mutationFn: async ({ individuId, condamnationId }) => {
      const individu = individus.find(i => i.id === individuId);
      if (individu) {
        const historique = (individu.historique_affaires || []).filter(id => id !== condamnationId);
        await base44.entities.Individu.update(individuId, {
          historique_affaires: historique
        });
      }
      return base44.entities.Condamnation.delete(condamnationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['individus']);
      queryClient.invalidateQueries(['condamnations']);
      alert('✅ Ligne du casier supprimée');
    }
  });

  const purgerCasierMutation = useMutation({
    mutationFn: async (individuId) => {
      const individu = individus.find(i => i.id === individuId);
      if (individu) {
        await base44.entities.Individu.update(individuId, {
          historique_affaires: [],
          nb_recidives: 0,
          derniere_condamnation: null
        });

        // Supprimer toutes les condamnations
        const condamnsToDelete = condamnations.filter(c => c.condamne_id === individuId);
        for (const cond of condamnsToDelete) {
          await base44.entities.Condamnation.delete(cond.id);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['individus']);
      queryClient.invalidateQueries(['condamnations']);
      alert('✅ Casier judiciaire purgé');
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
      render: (val) => <span className="font-mono text-amber-400 font-bold">{val}</span>
    },
    { key: 'titre', label: 'Titre' },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Transmis Procureur': 'bg-amber-500/20 text-amber-400',
          'En attente parquet': 'bg-blue-500/20 text-blue-400',
          'En procès': 'bg-purple-500/20 text-purple-400',
          'Refusé par le parquet': 'bg-red-500/20 text-red-400'
        };
        return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
      }
    },
    { key: 'agent_nom', label: 'Agent Police' },
    { 
      key: 'date_transmission_procureur', 
      label: 'Date Transmission',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    }
  ];

  // Vérifier accès Procureur
  if (user?.pole !== 'PROCUREUR') {
    return (
      <div className="p-6 flex items-center justify-center min-h-[80vh]">
        <HolographicCard glowColor="red">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">ACCÈS REFUSÉ</h2>
            <p className="text-slate-400">Ce panel est réservé aux Procureurs</p>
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

    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => { setViewMode('list'); setSelectedAffaire(null); }}>
            Retour
          </EnergyButton>
          <div>
            <h1 className="text-3xl font-black text-amber-400">{selectedAffaire.numero}</h1>
            <p className="text-slate-400">{selectedAffaire.titre}</p>
          </div>
        </div>

        {/* Actions Procureur */}
        <HolographicCard title="Actions Procureur" icon={Scale} glowColor="gold">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {selectedAffaire.statut === 'Transmis Procureur' && (
              <>
                <EnergyButton 
                  variant="success" 
                  icon={CheckCircle}
                  onClick={() => validerAffaireMutation.mutate(selectedAffaire.id)}
                >
                  Valider
                </EnergyButton>
                <EnergyButton 
                  variant="danger" 
                  icon={XCircle}
                  onClick={() => setShowRefusForm(true)}
                >
                  Refuser
                </EnergyButton>
              </>
            )}
            {selectedAffaire.statut === 'En attente parquet' && (
              <EnergyButton 
                variant="primary" 
                icon={Gavel}
                onClick={() => {
                  if (!selectedAffaire.avocats_emails || selectedAffaire.avocats_emails.length === 0) {
                    alert('⚠️ IMPOSSIBLE : Assignez au moins un avocat avant de transmettre au procès.');
                    return;
                  }
                  transmettreProcesMutation.mutate(selectedAffaire.id);
                }}
              >
                Transmettre au Procès
              </EnergyButton>
            )}
            <EnergyButton 
              variant="warning" 
              icon={User}
              onClick={() => setViewMode('assign-avocats')}
            >
              Assigner Avocats
            </EnergyButton>
            <EnergyButton 
              variant="success" 
              icon={CheckCircle}
              onClick={() => cloturerAffaireMutation.mutate(selectedAffaire.id)}
            >
              Clôturer
            </EnergyButton>
            <EnergyButton 
              variant="danger" 
              icon={XCircle}
              onClick={() => classerAffaireMutation.mutate(selectedAffaire.id)}
            >
              Classer sans suite
            </EnergyButton>
          </div>
        </HolographicCard>

        {/* Formulaire de refus */}
        {showRefusForm && (
          <HolographicCard title="Refus Motivé" icon={AlertCircle} glowColor="red">
            <div className="space-y-4">
              <Label>Commentaire de refus (obligatoire)</Label>
              <Textarea
                value={commentaireRefus}
                onChange={(e) => setCommentaireRefus(e.target.value)}
                className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                placeholder="Indiquez les raisons du refus..."
                required
              />
              <div className="flex gap-3">
                <EnergyButton 
                  variant="danger" 
                  icon={Send}
                  onClick={() => {
                    if (!commentaireRefus.trim()) {
                      alert('Le commentaire est obligatoire');
                      return;
                    }
                    refuserAffaireMutation.mutate({
                      affaireId: selectedAffaire.id,
                      commentaire: commentaireRefus
                    });
                  }}
                >
                  Confirmer Refus
                </EnergyButton>
                <EnergyButton 
                  variant="primary" 
                  icon={X}
                  onClick={() => { setShowRefusForm(false); setCommentaireRefus(''); }}
                >
                  Annuler
                </EnergyButton>
              </div>
            </div>
          </HolographicCard>
        )}

        {/* Avocats assignés */}
        {selectedAffaire.avocats_emails && selectedAffaire.avocats_emails.length > 0 && (
          <HolographicCard title="Avocats de la Défense" icon={User} glowColor="purple">
            <div className="space-y-2">
              {selectedAffaire.avocats_noms.map((nom, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
                  <p className="text-white font-bold">{nom}</p>
                  <p className="text-xs text-slate-400">{selectedAffaire.avocats_emails[idx]}</p>
                </div>
              ))}
            </div>
          </HolographicCard>
        )}

        {/* Alerte si pas d'avocat */}
        {(!selectedAffaire.avocats_emails || selectedAffaire.avocats_emails.length === 0) && (
          <HolographicCard title="⚠️ Aucun Avocat Assigné" icon={AlertCircle} glowColor="red">
            <div className="text-center py-6">
              <p className="text-red-400 font-bold mb-3">
                ATTENTION : Aucun avocat n'a été assigné à cette affaire
              </p>
              <p className="text-slate-400 text-sm mb-4">
                Vous devez assigner au moins un avocat avant de pouvoir transmettre l'affaire au procès.
              </p>
              <EnergyButton variant="warning" icon={User} onClick={() => setViewMode('assign-avocats')}>
                Assigner Maintenant
              </EnergyButton>
            </div>
          </HolographicCard>
        )}

        {/* Documents */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <HolographicCard title={`Rapports (${linkedRapports.length})`} icon={FileText} glowColor="cyan">
            {linkedRapports.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucun rapport</div>
            ) : (
              <div className="space-y-2">
                {linkedRapports.map(r => (
                  <div key={r.id} className="bg-slate-800/50 p-3 rounded-lg border border-cyan-500/20">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <span className="font-mono text-cyan-400 font-bold text-sm">{r.numero}</span>
                        <p className="text-white">{r.titre}</p>
                        <p className="text-slate-400 text-xs">{r.type} — {r.agent_nom}</p>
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
              <div className="space-y-2">
                {linkedPlaintes.map(p => (
                  <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-amber-500/20">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <span className="font-mono text-amber-400 font-bold text-sm">{p.numero}</span>
                        <p className="text-white">{p.plaignant_nom} vs {p.contre_nom}</p>
                        <p className="text-slate-400 text-xs">{p.type}</p>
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
              <div className="space-y-2">
                {linkedPreuves.map(p => (
                  <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-red-500/20">
                    <span className="font-mono text-red-400 font-bold text-sm">{p.numero}</span>
                    <p className="text-white">{p.type}</p>
                    <p className="text-slate-400 text-xs">{p.description?.substring(0, 80)}...</p>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>

          <HolographicCard title={`Détentions (${linkedDetentions.length})`} icon={Scale} glowColor="purple">
            {linkedDetentions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">Aucune détention</div>
            ) : (
              <div className="space-y-2">
                {linkedDetentions.map(d => (
                  <div key={d.id} className="bg-slate-800/50 p-3 rounded-lg border border-purple-500/20">
                    <span className="font-mono text-purple-400 font-bold text-sm">{d.numero}</span>
                    <p className="text-white">{d.individu_nom}</p>
                    <p className="text-slate-400 text-xs">{d.motif} — {d.duree_mois} mois</p>
                  </div>
                ))}
              </div>
            )}
          </HolographicCard>
        </div>
      </div>
    );
  }

  // Vue assignation avocats
  if (viewMode === 'assign-avocats' && selectedAffaire) {
    const [selectedAvocats, setSelectedAvocats] = useState(selectedAffaire.avocats_emails || []);

    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => setViewMode('detail')}>
            Retour
          </EnergyButton>
          <div>
            <h1 className="text-2xl font-black text-white">Assigner Avocats</h1>
            <p className="text-slate-400">{selectedAffaire.numero} — {selectedAffaire.titre}</p>
          </div>
        </div>

        <HolographicCard title="Sélectionner les Avocats" icon={User} glowColor="purple">
          <div className="space-y-3">
            {avocats.map(avocat => (
              <label key={avocat.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedAvocats.includes(avocat.email_genere)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedAvocats([...selectedAvocats, avocat.email_genere]);
                    } else {
                      setSelectedAvocats(selectedAvocats.filter(email => email !== avocat.email_genere));
                    }
                  }}
                  className="rounded border-purple-500/50"
                />
                <div>
                  <p className="text-white font-semibold">{avocat.prenom} {avocat.nom}</p>
                  <p className="text-slate-400 text-xs">{avocat.email_genere}</p>
                </div>
              </label>
            ))}
            {avocats.length === 0 && (
              <p className="text-center py-8 text-slate-400">Aucun avocat enregistré</p>
            )}
          </div>
          <div className="mt-6 flex gap-3">
            <EnergyButton 
              variant="success" 
              icon={CheckCircle}
              onClick={() => {
                const noms = selectedAvocats.map(email => {
                  const av = avocats.find(a => a.email_genere === email);
                  return av ? `${av.prenom} ${av.nom}` : '';
                }).filter(Boolean);
                assignerAvocatsMutation.mutate({
                  affaireId: selectedAffaire.id,
                  avocatsEmails: selectedAvocats,
                  avocatsNoms: noms
                });
                setViewMode('detail');
              }}
            >
              Confirmer ({selectedAvocats.length})
            </EnergyButton>
            <EnergyButton variant="danger" icon={X} onClick={() => setViewMode('detail')}>
              Annuler
            </EnergyButton>
          </div>
        </HolographicCard>
      </div>
    );
  }

  // Vue gestion citoyens
  if (viewMode === 'citoyens') {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => setViewMode('list')}>
            Retour au Panel
          </EnergyButton>
          <div>
            <h1 className="text-3xl font-black text-white">Gestion des Citoyens</h1>
            <p className="text-slate-400">{individus.length} citoyens recensés</p>
          </div>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            type="text"
            placeholder="Rechercher un citoyen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 h-14 bg-slate-800/50 border-amber-500/30 text-white"
          />
        </div>

        <HolographicCard title="Liste des Citoyens" icon={User} glowColor="gold">
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {individus
              .filter(ind => 
                `${ind.prenom} ${ind.nom}`.toLowerCase().includes(searchTerm.toLowerCase())
              )
              .map(ind => {
                const casier = condamnations.filter(c => c.condamne_id === ind.id);
                return (
                  <div 
                    key={ind.id} 
                    className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50 hover:border-amber-500/50 cursor-pointer transition-all"
                    onClick={() => {
                      setSelectedIndividu(ind);
                      setViewMode('casier-detail');
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-white font-bold">{ind.prenom} {ind.nom}</p>
                        <p className="text-slate-400 text-sm">
                          {ind.date_naissance ? new Date(ind.date_naissance).toLocaleDateString('fr-FR') : 'Date inconnue'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          📋 {casier.length} condamnation(s) • {ind.nb_recidives || 0} récidive(s)
                        </p>
                      </div>
                      <EnergyButton size="sm" variant="primary" icon={Eye}>
                        Voir Casier
                      </EnergyButton>
                    </div>
                  </div>
                );
              })}
          </div>
        </HolographicCard>
      </div>
    );
  }

  // Vue détail casier
  if (viewMode === 'casier-detail' && selectedIndividu) {
    const casier = condamnations.filter(c => c.condamne_id === selectedIndividu.id);

    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => { setViewMode('citoyens'); setSelectedIndividu(null); }}>
            Retour
          </EnergyButton>
          <div>
            <h1 className="text-3xl font-black text-white">{selectedIndividu.prenom} {selectedIndividu.nom}</h1>
            <p className="text-slate-400">Casier Judiciaire</p>
          </div>
        </div>

        <HolographicCard title="Actions Casier" icon={Scale} glowColor="red">
          <div className="flex gap-3">
            <EnergyButton 
              variant="danger" 
              icon={Trash2}
              onClick={() => {
                if (confirm(`⚠️ PURGER TOTALEMENT le casier de ${selectedIndividu.prenom} ${selectedIndividu.nom} ?`)) {
                  purgerCasierMutation.mutate(selectedIndividu.id);
                  setViewMode('citoyens');
                }
              }}
            >
              Purger Casier Complet
            </EnergyButton>
          </div>
        </HolographicCard>

        <HolographicCard title={`Condamnations (${casier.length})`} icon={FileText} glowColor="gold">
          {casier.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Casier vierge</div>
          ) : (
            <div className="space-y-3">
              {casier.map(cond => (
                <div key={cond.id} className="bg-slate-800/50 p-4 rounded-lg border border-amber-500/20">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-mono text-amber-400 font-bold">{cond.numero}</p>
                      <p className="text-white font-semibold">{cond.peine_totale}</p>
                      <p className="text-slate-400 text-sm">
                        {cond.duree_detention_mois} mois — {cond.amende_totale}$ d'amende
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {cond.date_condamnation ? new Date(cond.date_condamnation).toLocaleDateString('fr-FR') : 'Date inconnue'}
                      </p>
                    </div>
                    <EnergyButton 
                      size="sm" 
                      variant="danger" 
                      icon={Trash2}
                      onClick={() => {
                        if (confirm('Supprimer cette condamnation du casier ?')) {
                          supprimerLigneCasierMutation.mutate({
                            individuId: selectedIndividu.id,
                            condamnationId: cond.id
                          });
                        }
                      }}
                    >
                      Supprimer
                    </EnergyButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HolographicCard>
      </div>
    );
  }

  // Vue liste principale
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-amber-400">PANEL PROCUREUR</h1>
          <p className="text-slate-400">{affaires.length} affaires au parquet</p>
        </div>
        <EnergyButton variant="primary" icon={User} onClick={() => setViewMode('citoyens')}>
          Gestion Citoyens
        </EnergyButton>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher une affaire..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-amber-500/30 text-white"
        />
      </div>

      <HolographicCard title="Affaires Transmises" icon={Scale} glowColor="gold">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune affaire transmise</div>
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