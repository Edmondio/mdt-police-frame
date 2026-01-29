import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { FileText, Plus, Search, X, CheckCircle, Calendar, User, MapPin, Link as LinkIcon, Image as ImageIcon, Trash2, Shield } from 'lucide-react';
import PhotoUploader from '../components/mdt/PhotoUploader';
import DocumentGenerateur from '../components/mdt/DocumentGenerateur';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Rapports() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showOfficiel, setShowOfficiel] = useState(false);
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

  const { data: rapports = [], isLoading } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date', 100)
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 100)
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list('-created_date', 200)
  });

  const [selectedIndividus, setSelectedIndividus] = useState([]);

  const { data: dossiers = [] } = useQuery({
    queryKey: ['dossiers'],
    queryFn: () => base44.entities.DossierEnquete.list('-created_date')
  });

  const { data: comptes = [] } = useQuery({
    queryKey: ['comptes'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé', pole: 'AVOCAT' })
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `RAP-${Date.now()}`;
      const rapport = await base44.entities.Rapport.create({
        ...data,
        numero,
        agent_redacteur: user?.email,
        agent_nom: user?.full_name,
        personnes_impliquees: selectedIndividus
      });

      // Si liaison avec affaire
      if (data.affaire_id) {
        const affaire = affaires.find(a => a.id === data.affaire_id);
        if (affaire) {
          const rapports_ids = [...(affaire.rapports_ids || []), rapport.id];
          await base44.entities.Affaire.update(data.affaire_id, { rapports_ids });
        }
      }

      // Si liaison avec dossier d'enquête
      if (data.dossier_enquete_id) {
        const dossier = dossiers.find(d => d.id === data.dossier_enquete_id);
        if (dossier) {
          const rapports_ids = [...(dossier.rapports_ids || []), rapport.id];
          await base44.entities.DossierEnquete.update(data.dossier_enquete_id, { rapports_ids });
        }
      }

      return rapport;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rapports'] });
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // Log modification
      await base44.entities.Log.create({
        type_action: 'Modification',
        entite_cible: 'Rapport',
        id_cible: id,
        details: `Rapport ${data.numero || id} modifié`,
        agent_nom: user?.full_name,
        agent_email: user?.email,
        date_action: new Date().toISOString()
      });
      return base44.entities.Rapport.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rapports'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      // Log suppression
      await base44.entities.Log.create({
        type_action: 'Suppression',
        entite_cible: 'Rapport',
        id_cible: id,
        details: `Rapport supprimé`,
        agent_nom: user?.full_name,
        agent_email: user?.email,
        date_action: new Date().toISOString()
      });
      return base44.entities.Rapport.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rapports'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = rapports.filter(r =>
    r.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.agent_nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Bloquer si verrouillé
    if (selected && (selected.statut === 'Validé' || selected.statut === 'Archivé')) {
      alert('⚠️ Ce rapport est verrouillé et ne peut plus être modifié.');
      return;
    }
    
    const dataWithIndividus = {
      ...formData,
      personnes_impliquees: selectedIndividus
    };
    
    if (selected) {
      updateMutation.mutate({ id: selected.id, data: dataWithIndividus });
    } else {
      createMutation.mutate(dataWithIndividus);
    }
  };

  const handleDelete = () => {
    if (!selected) return;
    if (selected.statut === 'Validé' || selected.statut === 'Archivé') {
      alert('⚠️ Ce rapport est verrouillé et ne peut pas être supprimé.');
      return;
    }
    if (confirm(`Êtes-vous sûr de vouloir supprimer le rapport ${selected.numero} ?`)) {
      deleteMutation.mutate(selected.id);
    }
  };

  const openForm = (item = null) => {
    if (item) {
      setSelected(item);
      setFormData(item);
      setSelectedIndividus(item.personnes_impliquees || []);
    } else {
      // Check for quick creation
      const quickData = sessionStorage.getItem('quick_rapport');
      if (quickData) {
        const data = JSON.parse(quickData);
        setFormData(data);
        setSelectedIndividus(data.personnes_impliquees || []);
        sessionStorage.removeItem('quick_rapport');
      } else {
        setFormData({ type: 'Intervention', statut: 'Brouillon', date_intervention: new Date().toISOString() });
        setSelectedIndividus([]);
      }
      setSelected(null);
    }
    setShowForm(true);
  };

  React.useEffect(() => {
    const quickData = sessionStorage.getItem('quick_rapport');
    if (quickData) {
      openForm();
    }
  }, []);

  const viewOfficiel = (item) => {
    setSelected(item);
    setShowOfficiel(true);
  };

  const columns = [
    { 
      key: 'numero', 
      label: 'N° Rapport',
      render: (val, row) => (
        <button onClick={(e) => { e.stopPropagation(); viewOfficiel(row); }} className="font-mono text-cyan-400 font-bold hover:text-cyan-300 underline">
          {val}
        </button>
      )
    },
    { 
      key: 'type', 
      label: 'Type',
      render: (val) => (
        <span className="px-2 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/50">
          {val}
        </span>
      )
    },
    { key: 'titre', label: 'Titre' },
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
      key: 'date_intervention',
      label: 'Date',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Brouillon': 'bg-slate-500/20 text-slate-400 border-slate-500/50',
          'Soumis': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
          'Validé': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Archivé': 'bg-amber-500/20 text-amber-400 border-amber-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Brouillon']}`}>
            {val}
          </span>
        );
      }
    }
  ];

  return (
    <div className="min-h-screen p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              RAPPORTS D'INTERVENTION
            </h1>
            <p className="text-slate-400">{rapports.length} rapports enregistrés</p>
          </div>
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Nouveau Rapport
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

        <HolographicCard title="Registre des Rapports" icon={FileText} glowColor="cyan">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucun rapport trouvé</p>
            </div>
          ) : (
            <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
          )}
        </HolographicCard>

        {showOfficiel && selected && (
          <DocumentGenerateur 
            type="rapport"
            data={selected} 
            onClose={() => { setShowOfficiel(false); setSelected(null); }}
            isLocked={selected.statut === 'Validé' || selected.statut === 'Archivé'}
          />
        )}

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={selected ? `Rapport ${selected.numero}` : 'Nouveau Rapport'}
                icon={FileText}
                glowColor="cyan"
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="type">Type de Rapport *</Label>
                      <Select value={formData.type || 'Intervention'} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Intervention">Intervention</SelectItem>
                          <SelectItem value="Arrestation">Arrestation</SelectItem>
                          <SelectItem value="Accident">Accident</SelectItem>
                          <SelectItem value="Contrôle routier">Contrôle routier</SelectItem>
                          <SelectItem value="Enquête">Enquête</SelectItem>
                          <SelectItem value="Autre">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="date_intervention">Date Intervention *</Label>
                      <Input
                        id="date_intervention"
                        type="datetime-local"
                        value={formData.date_intervention?.slice(0, 16) || ''}
                        onChange={(e) => setFormData({ ...formData, date_intervention: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="titre">Titre *</Label>
                      <Input
                        id="titre"
                        value={formData.titre || ''}
                        onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label>Personnes Impliquées</Label>
                      <div className="space-y-2">
                        <Select
                          value=""
                          onValueChange={(individuId) => {
                            if (individuId && !selectedIndividus.includes(individuId)) {
                              setSelectedIndividus([...selectedIndividus, individuId]);
                            }
                          }}
                        >
                          <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                            <SelectValue placeholder="Ajouter une personne..." />
                          </SelectTrigger>
                          <SelectContent>
                            {individus.map(ind => (
                              <SelectItem key={ind.id} value={ind.id}>
                                {ind.prenom} {ind.nom} - {new Date(ind.date_naissance).toLocaleDateString('fr-FR')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedIndividus.length > 0 && (
                          <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-slate-900/50 border border-cyan-500/20">
                            {selectedIndividus.map(indId => {
                              const ind = individus.find(i => i.id === indId);
                              return ind ? (
                                <div key={indId} className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/50">
                                  <span className="text-sm text-white">{ind.prenom} {ind.nom}</span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedIndividus(selectedIndividus.filter(id => id !== indId))}
                                    className="text-cyan-400 hover:text-red-400"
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
                    <div className="md:col-span-2">
                      <Label htmlFor="lieu">Lieu de l'Intervention</Label>
                      <Input
                        id="lieu"
                        value={formData.lieu || ''}
                        onChange={(e) => setFormData({ ...formData, lieu: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    {(user?.division_police === 'GND' || user?.division_police === 'DD') && (
                      <div className="md:col-span-2 p-4 rounded-lg bg-cyan-500/5 border border-cyan-500/20">
                        <Label htmlFor="dossier_enquete_id" className="flex items-center gap-2 mb-2">
                          <LinkIcon className="w-4 h-4 text-cyan-400" />
                          <span className="text-cyan-300">Rattacher à un Dossier d'Enquête</span>
                        </Label>
                        <Select value={formData.dossier_enquete_id || ''} onValueChange={(val) => setFormData({ ...formData, dossier_enquete_id: val || null })}>
                          <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                            <SelectValue placeholder="Aucun dossier" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>Aucun dossier</SelectItem>
                            {dossiers.filter(d => d.assigned_to_panel === user?.division_police).map(d => (
                              <SelectItem key={d.id} value={d.id}>
                                {d.numero} - {d.titre}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-slate-500 mt-2">
                          Ce rapport sera automatiquement ajouté au dossier d'enquête sélectionné
                        </p>
                      </div>
                    )}
                    <div className="md:col-span-2 p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                      <Label htmlFor="affaire_id" className="flex items-center gap-2 mb-2">
                        <LinkIcon className="w-4 h-4 text-purple-400" />
                        <span className="text-purple-300">Rattacher à une Affaire Judiciaire</span>
                      </Label>
                      <Select value={formData.affaire_id || ''} onValueChange={(val) => setFormData({ ...formData, affaire_id: val || null })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Aucune affaire" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Aucune affaire</SelectItem>
                          {affaires.map(a => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.numero} - {a.titre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-slate-500 mt-2">
                        Ce rapport sera automatiquement ajouté au dossier de l'affaire sélectionnée
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Brouillon'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Brouillon">Brouillon</SelectItem>
                          <SelectItem value="Soumis">Soumis</SelectItem>
                          <SelectItem value="Validé">Validé</SelectItem>
                          <SelectItem value="Archivé">Archivé</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Affectation Avocats */}
                  <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                    <Label className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-purple-400" />
                      <span className="text-purple-300">Avocats Assignés</span>
                    </Label>
                    <div className="space-y-2">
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
                  </div>

                  <div>
                    <Label htmlFor="description">Description Détaillée des Faits *</Label>
                    <Textarea
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes Additionnelles</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                    {selected && (selected.statut === 'Brouillon' || selected.statut === 'Soumis') && (
                      <EnergyButton type="button" variant="danger" icon={Trash2} onClick={handleDelete}>
                        Supprimer
                      </EnergyButton>
                    )}
                    <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                      Annuler
                    </EnergyButton>
                    <EnergyButton 
                      type="submit" 
                      variant="success" 
                      icon={CheckCircle} 
                      disabled={createMutation.isLoading || (selected && (selected.statut === 'Validé' || selected.statut === 'Archivé'))}
                    >
                      {selected ? 'Mettre à Jour' : 'Enregistrer'}
                    </EnergyButton>
                  </div>
                </form>
              </HolographicCard>
            </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  );
}