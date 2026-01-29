import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import { Scale, FileText, AlertCircle, Briefcase, Users, MessageSquare } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function EspaceAvocat() {
  const [currentUser, setCurrentUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAffaire, setSelectedAffaire] = useState(null);
  const [selectedRapport, setSelectedRapport] = useState(null);
  const [selectedPlainte, setSelectedPlainte] = useState(null);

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

  // Charger les affaires assignées à l'avocat
  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires', currentUser?.email],
    queryFn: async () => {
      if (!currentUser?.email) return [];
      const allAffaires = await base44.entities.Affaire.list('-created_date');
      return allAffaires.filter(a => 
        a.avocats_emails?.includes(currentUser.email)
      );
    },
    enabled: !!currentUser?.email
  });

  // Charger les rapports liés aux affaires de l'avocat
  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports', currentUser?.email, affaires],
    queryFn: async () => {
      if (!currentUser?.email) return [];
      const allRapports = await base44.entities.Rapport.list('-created_date');
      const affairesIds = affaires.map(a => a.id);
      return allRapports.filter(r => 
        r.avocats_emails?.includes(currentUser.email) ||
        (r.affaire_id && affairesIds.includes(r.affaire_id))
      );
    },
    enabled: !!currentUser?.email
  });

  // Charger les plaintes liées aux affaires de l'avocat
  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes', currentUser?.email, affaires],
    queryFn: async () => {
      if (!currentUser?.email) return [];
      const allPlaintes = await base44.entities.Plainte.list('-created_date');
      const affairesIds = affaires.map(a => a.id);
      return allPlaintes.filter(p => 
        p.avocats_emails?.includes(currentUser.email) ||
        (p.affaire_id && affairesIds.includes(p.affaire_id))
      );
    },
    enabled: !!currentUser?.email
  });

  // Charger les individus
  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list('-created_date', 100)
  });

  const filteredAffaires = affaires.filter(a =>
    a.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.titre?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const affaireColumns = [
    {
      key: 'numero',
      label: 'N° Affaire',
      render: (val) => <span className="font-mono text-cyan-400">{val}</span>
    },
    { 
      key: 'titre', 
      label: 'Titre',
      render: (val) => <span className="font-bold text-white">{val}</span>
    },
    {
      key: 'statut',
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Ouverte': 'bg-amber-500/20 text-amber-400',
          'En cours': 'bg-blue-500/20 text-blue-400',
          'Clôturée': 'bg-emerald-500/20 text-emerald-400',
          'Classée': 'bg-slate-500/20 text-slate-400'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[val] || colors['Ouverte']}`}>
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
          'Urgente': 'text-red-400',
          'Élevée': 'text-orange-400',
          'Moyenne': 'text-yellow-400',
          'Faible': 'text-green-400'
        };
        return <span className={`text-xs font-bold ${colors[val]}`}>{val}</span>;
      }
    },
    {
      key: 'date_ouverture',
      label: 'Date',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-white mb-2 text-glow-gold flex items-center gap-3">
            <Scale className="w-10 h-10 text-amber-400" />
            ESPACE AVOCAT
          </h1>
          <p className="text-slate-400">
            Bienvenue {currentUser?.full_name || 'Chargement...'} — {affaires.length} dossier(s) assigné(s)
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        <HolographicCard title="Affaires" icon={Briefcase} glowColor="gold">
          <div className="text-center py-4">
            <div className="text-4xl font-black text-white mb-2">{affaires.length}</div>
            <div className="text-xs text-slate-400">Dossiers assignés</div>
          </div>
        </HolographicCard>

        <HolographicCard title="Rapports" icon={FileText} glowColor="cyan">
          <div className="text-center py-4">
            <div className="text-4xl font-black text-white mb-2">{rapports.length}</div>
            <div className="text-xs text-slate-400">Rapports accessibles</div>
          </div>
        </HolographicCard>

        <HolographicCard title="Plaintes" icon={AlertCircle} glowColor="red">
          <div className="text-center py-4">
            <div className="text-4xl font-black text-white mb-2">{plaintes.length}</div>
            <div className="text-xs text-slate-400">Plaintes liées</div>
          </div>
        </HolographicCard>
      </div>

      {/* Search */}
      <div className="relative">
        <Input
          type="text"
          placeholder="Rechercher une affaire..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-4 h-12 bg-slate-800/50 border-amber-500/30 text-white"
        />
      </div>

      {/* Affaires Table */}
      <HolographicCard title="Mes Dossiers" icon={Scale} glowColor="gold">
        {affaires.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Scale className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-bold mb-2">Aucun dossier assigné</p>
            <p className="text-sm">Vous serez notifié lorsqu'une affaire vous sera confiée</p>
          </div>
        ) : (
          <HolographicTable
            columns={affaireColumns}
            data={filteredAffaires}
            onRowClick={(row) => setSelectedAffaire(row)}
          />
        )}
      </HolographicCard>

      {/* Rapports Table */}
      <HolographicCard title="Rapports Accessibles" icon={FileText} glowColor="cyan">
        {rapports.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-bold mb-2">Aucun rapport accessible</p>
          </div>
        ) : (
          <HolographicTable
            columns={[
              {
                key: 'numero',
                label: 'N° Rapport',
                render: (val) => <span className="font-mono text-cyan-400">{val}</span>
              },
              { 
                key: 'titre', 
                label: 'Titre',
                render: (val) => <span className="font-bold text-white">{val}</span>
              },
              {
                key: 'type',
                label: 'Type',
                render: (val) => <span className="text-xs text-slate-300">{val}</span>
              },
              {
                key: 'date_intervention',
                label: 'Date',
                render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
              },
              {
                key: 'statut',
                label: 'Statut',
                render: (val) => {
                  const colors = {
                    'Brouillon': 'bg-slate-500/20 text-slate-400',
                    'Soumis': 'bg-blue-500/20 text-blue-400',
                    'Validé': 'bg-emerald-500/20 text-emerald-400',
                    'Archivé': 'bg-slate-500/20 text-slate-400'
                  };
                  return (
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[val] || colors['Brouillon']}`}>
                      {val}
                    </span>
                  );
                }
              }
            ]}
            data={rapports}
            onRowClick={(row) => setSelectedRapport(row)}
          />
        )}
      </HolographicCard>

      {/* Plaintes Table */}
      <HolographicCard title="Plaintes Accessibles" icon={AlertCircle} glowColor="red">
        {plaintes.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-bold mb-2">Aucune plainte accessible</p>
          </div>
        ) : (
          <HolographicTable
            columns={[
              {
                key: 'numero',
                label: 'N° Plainte',
                render: (val) => <span className="font-mono text-red-400">{val}</span>
              },
              { 
                key: 'plaignant_nom', 
                label: 'Plaignant',
                render: (val) => <span className="font-bold text-white">{val}</span>
              },
              {
                key: 'type',
                label: 'Type',
                render: (val) => <span className="text-xs text-slate-300">{val}</span>
              },
              {
                key: 'date_depot',
                label: 'Date',
                render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
              },
              {
                key: 'statut',
                label: 'Statut',
                render: (val) => {
                  const colors = {
                    'À traiter — DD': 'bg-amber-500/20 text-amber-400',
                    'En traitement DD': 'bg-blue-500/20 text-blue-400',
                    'Enquête ouverte': 'bg-purple-500/20 text-purple-400',
                    'Classée': 'bg-slate-500/20 text-slate-400',
                    'Affaire créée': 'bg-emerald-500/20 text-emerald-400'
                  };
                  return (
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[val] || colors['À traiter — DD']}`}>
                      {val}
                    </span>
                  );
                }
              }
            ]}
            data={plaintes}
            onRowClick={(row) => setSelectedPlainte(row)}
          />
        )}
      </HolographicCard>

      {/* Modal détails affaire */}
      {selectedAffaire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
          >
            <HolographicCard title={`Affaire ${selectedAffaire.numero}`} icon={Scale} glowColor="gold">
              <div className="space-y-6">
                {/* Informations générales */}
                <div>
                  <h3 className="text-lg font-bold text-white mb-3">{selectedAffaire.titre}</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">Statut:</span>
                      <span className="ml-2 text-white font-bold">{selectedAffaire.statut}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Type:</span>
                      <span className="ml-2 text-white font-bold">{selectedAffaire.type}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Priorité:</span>
                      <span className="ml-2 text-white font-bold">{selectedAffaire.priorite}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Date ouverture:</span>
                      <span className="ml-2 text-white font-bold">
                        {selectedAffaire.date_ouverture ? new Date(selectedAffaire.date_ouverture).toLocaleDateString('fr-FR') : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {selectedAffaire.description && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Description</h4>
                    <p className="text-slate-400 text-sm">{selectedAffaire.description}</p>
                  </div>
                )}

                {/* Suspects */}
                {selectedAffaire.suspects_ids?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Suspects
                    </h4>
                    <div className="space-y-2">
                      {selectedAffaire.suspects_ids.map(suspectId => {
                        const suspect = individus.find(i => i.id === suspectId);
                        return suspect ? (
                          <div key={suspectId} className="p-2 rounded bg-red-500/10 border border-red-500/30 text-sm">
                            <span className="text-white font-bold">{suspect.prenom} {suspect.nom}</span>
                            <span className="text-slate-400 ml-2">
                              ({new Date(suspect.date_naissance).toLocaleDateString('fr-FR')})
                            </span>
                          </div>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}

                {/* Infractions */}
                {selectedAffaire.infractions?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Infractions</h4>
                    <div className="space-y-2">
                      {selectedAffaire.infractions.map((inf, idx) => (
                        <div key={idx} className="p-3 rounded bg-slate-800/50 border border-amber-500/30">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-xs font-mono text-amber-400">{inf.code}</span>
                              <p className="text-sm text-white font-bold mt-1">{inf.libelle}</p>
                            </div>
                            <div className="text-right text-xs">
                              {inf.detention > 0 && (
                                <div className="text-purple-400">🔒 {inf.detention} mois</div>
                              )}
                              {inf.amende > 0 && (
                                <div className="text-green-400">💰 {inf.amende.toLocaleString()}$</div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rapports liés */}
                <div>
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Rapports liés ({rapports.filter(r => r.affaire_id === selectedAffaire.id).length})
                  </h4>
                  {rapports.filter(r => r.affaire_id === selectedAffaire.id).map(rapport => (
                    <div key={rapport.id} className="p-3 mb-2 rounded bg-slate-800/50 border border-cyan-500/30 text-sm">
                      <span className="font-mono text-cyan-400">{rapport.numero}</span>
                      <span className="text-white ml-2">{rapport.titre}</span>
                    </div>
                  ))}
                </div>

                {/* Plaintes liées */}
                <div>
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Plaintes liées ({plaintes.filter(p => p.affaire_id === selectedAffaire.id).length})
                  </h4>
                  {plaintes.filter(p => p.affaire_id === selectedAffaire.id).map(plainte => (
                    <div key={plainte.id} className="p-3 mb-2 rounded bg-slate-800/50 border border-red-500/30 text-sm">
                      <span className="font-mono text-red-400">{plainte.numero}</span>
                      <span className="text-white ml-2">{plainte.description?.substring(0, 80)}...</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-amber-500/20">
                  <button
                    onClick={() => setSelectedAffaire(null)}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-amber-600 to-yellow-700 hover:from-amber-500 hover:to-yellow-600 rounded-lg font-bold text-white transition-all"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </HolographicCard>
          </motion.div>
        </div>
      )}

      {/* Modal détails rapport */}
      {selectedRapport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
          >
            <HolographicCard title={`Rapport ${selectedRapport.numero}`} icon={FileText} glowColor="cyan">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-white mb-3">{selectedRapport.titre}</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">Type:</span>
                      <span className="ml-2 text-white font-bold">{selectedRapport.type}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Statut:</span>
                      <span className="ml-2 text-white font-bold">{selectedRapport.statut}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Date intervention:</span>
                      <span className="ml-2 text-white font-bold">
                        {selectedRapport.date_intervention ? new Date(selectedRapport.date_intervention).toLocaleDateString('fr-FR') : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Lieu:</span>
                      <span className="ml-2 text-white font-bold">{selectedRapport.lieu || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Agent rédacteur:</span>
                      <span className="ml-2 text-white font-bold">{selectedRapport.agent_nom || '-'}</span>
                    </div>
                  </div>
                </div>

                {selectedRapport.description && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Description</h4>
                    <p className="text-slate-400 text-sm whitespace-pre-wrap">{selectedRapport.description}</p>
                  </div>
                )}

                {selectedRapport.notes && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Notes</h4>
                    <p className="text-slate-400 text-sm whitespace-pre-wrap">{selectedRapport.notes}</p>
                  </div>
                )}

                {selectedRapport.photos?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Photos</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedRapport.photos.map((photo, idx) => (
                        <img key={idx} src={photo.url} alt={photo.description} className="w-full h-32 object-cover rounded border border-cyan-500/30" />
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-cyan-500/20">
                  <button
                    onClick={() => setSelectedRapport(null)}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 rounded-lg font-bold text-white transition-all"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </HolographicCard>
          </motion.div>
        </div>
      )}

      {/* Modal détails plainte */}
      {selectedPlainte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
          >
            <HolographicCard title={`Plainte ${selectedPlainte.numero}`} icon={AlertCircle} glowColor="red">
              <div className="space-y-6">
                <div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">Plaignant:</span>
                      <span className="ml-2 text-white font-bold">{selectedPlainte.plaignant_nom}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Contre:</span>
                      <span className="ml-2 text-white font-bold">{selectedPlainte.contre_nom || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Type:</span>
                      <span className="ml-2 text-white font-bold">{selectedPlainte.type}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Statut:</span>
                      <span className="ml-2 text-white font-bold">{selectedPlainte.statut}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Date des faits:</span>
                      <span className="ml-2 text-white font-bold">
                        {selectedPlainte.date_faits ? new Date(selectedPlainte.date_faits).toLocaleDateString('fr-FR') : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Lieu:</span>
                      <span className="ml-2 text-white font-bold">{selectedPlainte.lieu_faits || '-'}</span>
                    </div>
                  </div>
                </div>

                {selectedPlainte.description && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Description des faits</h4>
                    <p className="text-slate-400 text-sm whitespace-pre-wrap">{selectedPlainte.description}</p>
                  </div>
                )}

                {selectedPlainte.preuves_fournies && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Preuves fournies</h4>
                    <p className="text-slate-400 text-sm whitespace-pre-wrap">{selectedPlainte.preuves_fournies}</p>
                  </div>
                )}

                {selectedPlainte.photos?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 mb-2">Photos</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedPlainte.photos.map((photo, idx) => (
                        <img key={idx} src={photo.url} alt={photo.description} className="w-full h-32 object-cover rounded border border-red-500/30" />
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-red-500/20">
                  <button
                    onClick={() => setSelectedPlainte(null)}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 rounded-lg font-bold text-white transition-all"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </HolographicCard>
          </motion.div>
        </div>
      )}
    </div>
  );
}