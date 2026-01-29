import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Shield, Plus, Search, X, CheckCircle, Image as ImageIcon, AlertCircle } from 'lucide-react';
import PhotoUploader from '../components/mdt/PhotoUploader';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Preuves() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});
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

  const queryClient = useQueryClient();

  const { data: preuves = [], isLoading } = useQuery({
    queryKey: ['preuves'],
    queryFn: () => base44.entities.Preuve.list('-created_date', 100)
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 100)
  });

  const { data: dossiers = [] } = useQuery({
    queryKey: ['dossiers'],
    queryFn: () => base44.entities.DossierEnquete.list('-created_date')
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date', 100)
  });

  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes'],
    queryFn: () => base44.entities.Plainte.list('-created_date', 100)
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `PRV-${Date.now()}`;
      const preuve = await base44.entities.Preuve.create({
        ...data,
        numero,
        agent_collecteur: user?.full_name,
        date_collecte: new Date().toISOString()
      });

      // Link to rapport if selected
      if (data.rapport_id) {
        const rapport = rapports.find(r => r.id === data.rapport_id);
        if (rapport) {
          const preuves_ids = [...(rapport.preuves_ids || []), preuve.id];
          await base44.entities.Rapport.update(data.rapport_id, { preuves_ids });
        }
      }

      // Link to plainte if selected
      if (data.plainte_id) {
        const plainte = plaintes.find(p => p.id === data.plainte_id);
        if (plainte) {
          const preuves_ids = [...(plainte.preuves_ids || []), preuve.id];
          await base44.entities.Plainte.update(data.plainte_id, { preuves_ids });
        }
      }

      // Link to dossier if selected
      if (data.dossier_enquete_id) {
        const dossier = dossiers.find(d => d.id === data.dossier_enquete_id);
        if (dossier) {
          const preuves_ids = [...(dossier.preuves_ids || []), preuve.id];
          await base44.entities.DossierEnquete.update(data.dossier_enquete_id, { preuves_ids });
        }
      }

      // Link to affaire if selected
      if (data.affaire_id) {
        const affaire = affaires.find(a => a.id === data.affaire_id);
        if (affaire) {
          const preuves_ids = [...(affaire.preuves_ids || []), preuve.id];
          await base44.entities.Affaire.update(data.affaire_id, { preuves_ids });
        }
      }

      return preuve;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preuves'] });
      queryClient.invalidateQueries({ queryKey: ['rapports'] });
      queryClient.invalidateQueries({ queryKey: ['plaintes'] });
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // Remove from old affaire if changed
      if (selected?.affaire_id && selected.affaire_id !== data.affaire_id) {
        const oldAffaire = affaires.find(a => a.id === selected.affaire_id);
        if (oldAffaire) {
          const preuves_ids = (oldAffaire.preuves_ids || []).filter(pid => pid !== id);
          await base44.entities.Affaire.update(selected.affaire_id, { preuves_ids });
        }
      }

      // Add to new affaire if selected
      if (data.affaire_id) {
        const affaire = affaires.find(a => a.id === data.affaire_id);
        if (affaire) {
          const preuves_ids = [...(affaire.preuves_ids || [])];
          if (!preuves_ids.includes(id)) {
            preuves_ids.push(id);
            await base44.entities.Affaire.update(data.affaire_id, { preuves_ids });
          }
        }
      }

      // Update the preuve itself
      return base44.entities.Preuve.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preuves'] });
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['rapports'] });
      queryClient.invalidateQueries({ queryKey: ['plaintes'] });
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = preuves.filter(p =>
    p.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selected) {
      updateMutation.mutate({ id: selected.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openForm = (item = null) => {
    if (item) {
      setSelected(item);
      setFormData(item);
    } else {
      setFormData({ type: 'Photo', statut: 'Collectée', assigned_to_panel: 'Aucun' });
      setSelected(null);
    }
    setShowForm(true);
  };

  const columns = [
    { key: 'numero', label: 'N° Preuve', render: (val) => <span className="font-mono text-red-400 font-bold">{val}</span> },
    { 
      key: 'type', 
      label: 'Type',
      render: (val) => (
        <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/50">
          {val}
        </span>
      )
    },
    { key: 'description', label: 'Description', render: (val) => val?.substring(0, 50) + (val?.length > 50 ? '...' : '') },
    { key: 'agent_collecteur', label: 'Collecteur' },
    { 
      key: 'assigned_to_panel', 
      label: 'Panel',
      render: (val) => {
        const colors = {
          'GND': 'bg-amber-500/20 text-amber-400',
          'DD': 'bg-cyan-500/20 text-cyan-400',
          'Aucun': 'bg-slate-500/20 text-slate-400'
        };
        return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
      }
    },
    {
      key: 'date_collecte',
      label: 'Date',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Collectée': 'bg-blue-500/20 text-blue-400',
          'Analysée': 'bg-cyan-500/20 text-cyan-400',
          'Validée': 'bg-emerald-500/20 text-emerald-400',
          'Rejetée': 'bg-red-500/20 text-red-400'
        };
        return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val]}`}>{val}</span>;
      }
    }
  ];

  // Check access
  const userDivisions = Array.isArray(user?.division_police) 
    ? user.division_police 
    : (user?.division_police ? [user.division_police] : []);
  
  // Check if user has access through permissions or division
  const hasEnquetesPermission = user?.permissions?.acces_panel_enquetes;
  const isInEnquetesDivision = userDivisions.some(div => ['GND', 'DD'].includes(div));
  const isJudicialRole = ['PROCUREUR', 'JUGE'].includes(user?.pole);
  
  const hasAccess = hasEnquetesPermission || isInEnquetesDivision || isJudicialRole;

  if (!hasAccess) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[80vh]">
        <HolographicCard glowColor="red">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">ACCÈS REFUSÉ</h2>
            <p className="text-slate-400">Cette section est réservée aux panels enquêtes (GND, DD), procureurs et juges</p>
          </div>
        </HolographicCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-red">
              GESTION DES PREUVES
            </h1>
            <p className="text-slate-400">{preuves.length} preuves enregistrées</p>
          </div>
          <EnergyButton variant="danger" icon={Plus} onClick={() => openForm()}>
            Nouvelle Preuve
          </EnergyButton>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par numéro ou description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-red-500/30 text-white text-lg"
            />
          </div>
        </div>

        <HolographicCard title="Registre des Preuves" icon={Shield} glowColor="red">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucune preuve trouvée</p>
            </div>
          ) : (
            <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
          )}
        </HolographicCard>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={selected ? `Preuve ${selected.numero}` : 'Nouvelle Preuve'}
                icon={Shield}
                glowColor="red"
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="type">Type de Preuve *</Label>
                      <Select value={formData.type || 'Photo'} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Photo">Photo</SelectItem>
                          <SelectItem value="Vidéo">Vidéo</SelectItem>
                          <SelectItem value="Document">Document</SelectItem>
                          <SelectItem value="Objet">Objet</SelectItem>
                          <SelectItem value="Témoignage">Témoignage</SelectItem>
                          <SelectItem value="ADN">ADN</SelectItem>
                          <SelectItem value="Empreintes">Empreintes</SelectItem>
                          <SelectItem value="Autre">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Collectée'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Collectée">Collectée</SelectItem>
                          <SelectItem value="Analysée">Analysée</SelectItem>
                          <SelectItem value="Validée">Validée</SelectItem>
                          <SelectItem value="Rejetée">Rejetée</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="assigned_to_panel">Panel Assigné</Label>
                      <Select value={formData.assigned_to_panel || 'Aucun'} onValueChange={(val) => setFormData({ ...formData, assigned_to_panel: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aucun">Aucun</SelectItem>
                          <SelectItem value="GND">GND</SelectItem>
                          <SelectItem value="DD">DD</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="lieu_collecte">Lieu de Collecte</Label>
                      <Input
                        id="lieu_collecte"
                        value={formData.lieu_collecte || ''}
                        onChange={(e) => setFormData({ ...formData, lieu_collecte: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="rapport_id">Rattacher à un Rapport</Label>
                      <Select value={formData.rapport_id || ''} onValueChange={(val) => setFormData({ ...formData, rapport_id: val || null })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Aucun rapport" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Aucun rapport</SelectItem>
                          {rapports.map(r => (
                            <SelectItem key={r.id} value={r.id}>
                              {r.numero} - {r.titre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="plainte_id">Rattacher à une Plainte</Label>
                      <Select value={formData.plainte_id || ''} onValueChange={(val) => setFormData({ ...formData, plainte_id: val || null })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Aucune plainte" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Aucune plainte</SelectItem>
                          {plaintes.map(p => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.numero} - {p.plaignant_nom}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="dossier_enquete_id">Rattacher à un Dossier d'Enquête</Label>
                      <Select value={formData.dossier_enquete_id || ''} onValueChange={(val) => setFormData({ ...formData, dossier_enquete_id: val || null })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Aucun dossier" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Aucun dossier</SelectItem>
                          {dossiers.map(d => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.numero} - {d.titre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="affaire_id">Rattacher à une Affaire</Label>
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
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <Label className="flex items-center gap-2 mb-3">
                      <ImageIcon className="w-4 h-4 text-red-400" />
                      Photos de la Preuve
                    </Label>
                    <PhotoUploader
                      photos={formData.photos || []}
                      onChange={(photos) => setFormData({ ...formData, photos })}
                      maxPhotos={20}
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-red-500/20">
                    <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                      Annuler
                    </EnergyButton>
                    <EnergyButton type="submit" variant="success" icon={CheckCircle}>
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