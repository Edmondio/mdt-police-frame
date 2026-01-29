import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { AlertCircle, Plus, Search, X, CheckCircle, Link as LinkIcon, Image as ImageIcon, FolderOpen, User } from 'lucide-react';
import PhotoUploader from '../components/mdt/PhotoUploader';
import DocumentGenerateur from '../components/mdt/DocumentGenerateur';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Plaintes() {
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

  const { data: plaintes = [], isLoading } = useQuery({
    queryKey: ['plaintes'],
    queryFn: async () => {
      return await base44.entities.Plainte.list('-created_date', 100);
    }
  });

  const { data: affairesUser = [] } = useQuery({
    queryKey: ['affairesUser', user?.email],
    queryFn: () => base44.entities.Affaire.filter({ avocat_email: user?.email }),
    enabled: user?.pole === 'AVOCAT'
  });

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => base44.entities.DivisionTemplate.list()
  });

  // Visibilité : tout le monde (police, proc, juge)
  const visiblePlaintes = React.useMemo(() => {
    if (!user) return plaintes;
    
    // Avocats : uniquement plaintes attribuées ou liées à leurs affaires
    if (user.pole === 'AVOCAT') {
      const affairesIds = affairesUser.map(a => a.id);
      return plaintes.filter(p => 
        p.avocat_email === user.email || 
        (p.affaire_id && affairesIds.includes(p.affaire_id))
      );
    }
    
    // Tous les autres : accès total
    return plaintes;
  }, [plaintes, user, affairesUser]);

  // Création : accessible selon permissions
  const canCreatePlaintes = React.useMemo(() => {
    if (!user) return false;
    if (user.pole === 'AVOCAT') return false;
    
    // Vérifier si l'utilisateur a la permission de créer des plaintes
    if (user.permissions?.creer_plainte_citoyenne) return true;
    
    // Vérifier les permissions de division
    if (user.division_police && divisions.length > 0) {
      const division = divisions.find(d => d.code === user.division_police);
      if (division?.permissions_supplementaires?.creer_plainte_citoyenne) return true;
    }
    
    // Admin toujours accès
    if (user.role === 'admin') return true;
    
    return false;
  }, [user]);

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 100)
  });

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
      const numero = `PLA-${Date.now()}`;
      const plainte = await base44.entities.Plainte.create({
        ...data,
        numero,
        date_depot: new Date().toISOString(),
        agent_receveur: user?.full_name
      });

      // Si liaison avec affaire
      if (data.affaire_id) {
        const affaire = affaires.find(a => a.id === data.affaire_id);
        if (affaire) {
          const plaintes_ids = [...(affaire.plaintes_ids || []), plainte.id];
          await base44.entities.Affaire.update(data.affaire_id, { plaintes_ids });
        }
      }

      // Si liaison avec dossier d'enquête
      if (data.dossier_enquete_id) {
        const dossier = dossiers.find(d => d.id === data.dossier_enquete_id);
        if (dossier) {
          const plaintes_ids = [...(dossier.plaintes_ids || []), plainte.id];
          await base44.entities.DossierEnquete.update(data.dossier_enquete_id, { plaintes_ids });
        }
      }

      return plainte;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plaintes'] });
      queryClient.invalidateQueries({ queryKey: ['affaires'] });
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Plainte.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plaintes'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const recupererPourEnqueteMutation = useMutation({
    mutationFn: async (plainte) => {
      // Créer un dossier d'enquête
      const numero = `DOS-${Date.now()}`;
      const dossier = await base44.entities.DossierEnquete.create({
        numero,
        titre: `Enquête - Plainte ${plainte.numero}`,
        description: `Enquête ouverte suite à la plainte ${plainte.numero} déposée par ${plainte.plaignant_nom}`,
        statut: 'En cours',
        priorite: 'Moyenne',
        enqueteur_principal: user?.email,
        enqueteur_nom: user?.full_name,
        plaintes_ids: [plainte.id],
        date_ouverture: new Date().toISOString(),
        historique: [{
          date: new Date().toISOString(),
          agent: user?.full_name,
          action: 'Création',
          details: `Dossier créé suite à récupération de la plainte ${plainte.numero}`
        }]
      });

      // Mettre à jour la plainte
      await base44.entities.Plainte.update(plainte.id, {
        statut: 'Enquête ouverte',
        dossier_enquete_id: dossier.id
      });

      return dossier;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plaintes'] });
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      alert('✅ Plainte récupérée avec succès ! Dossier d\'enquête créé.');
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = visiblePlaintes.filter(p =>
    p.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.plaignant_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.contre_nom?.toLowerCase().includes(searchTerm.toLowerCase())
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
      // Check for quick creation
      const quickData = sessionStorage.getItem('quick_plainte');
      if (quickData) {
        setFormData({ ...JSON.parse(quickData), date_faits: new Date().toISOString() });
        sessionStorage.removeItem('quick_plainte');
      } else {
        setFormData({ type: 'Autre', statut: 'À traiter — DD', date_faits: new Date().toISOString() });
      }
      setSelected(null);
    }
    setShowForm(true);
  };

  React.useEffect(() => {
    const quickData = sessionStorage.getItem('quick_plainte');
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
      label: 'N° Plainte',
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
        <span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/50">
          {val}
        </span>
      )
    },
    { key: 'plaignant_nom', label: 'Plaignant' },
    { key: 'contre_nom', label: 'Mis en cause' },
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
      key: 'date_depot',
      label: 'Date dépôt',
      render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-'
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'À traiter — DD': 'bg-red-500/20 text-red-400 border-red-500/50',
          'En traitement DD': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
          'Enquête ouverte': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Classée': 'bg-slate-500/20 text-slate-400 border-slate-500/50',
          'Affaire créée': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['À traiter — DD']}`}>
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
              PLAINTES CITOYENNES
            </h1>
            <p className="text-slate-400">{visiblePlaintes.length} plaintes enregistrées</p>
          </div>
          {canCreatePlaintes && (
            <EnergyButton variant="warning" icon={Plus} onClick={() => openForm()}>
              Nouvelle Plainte
            </EnergyButton>
          )}
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par numéro, plaignant ou mis en cause..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white text-lg"
            />
          </div>
        </div>

        <HolographicCard title="Registre des Plaintes" icon={AlertCircle} glowColor="amber">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucune plainte trouvée</p>
            </div>
          ) : (
            <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
          )}
        </HolographicCard>

        {showOfficiel && selected && (
          <DocumentGenerateur 
            type="plainte"
            data={selected} 
            onClose={() => { setShowOfficiel(false); setSelected(null); }}
            isLocked={selected.statut === 'Affaire créée'}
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
                title={selected ? `Plainte ${selected.numero}` : 'Nouvelle Plainte'}
                icon={AlertCircle}
                glowColor="amber"
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="type">Type de Plainte *</Label>
                      <Select value={formData.type || 'Autre'} onValueChange={(val) => setFormData({ ...formData, type: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Vol">Vol</SelectItem>
                          <SelectItem value="Agression">Agression</SelectItem>
                          <SelectItem value="Vandalisme">Vandalisme</SelectItem>
                          <SelectItem value="Escroquerie">Escroquerie</SelectItem>
                          <SelectItem value="Menaces">Menaces</SelectItem>
                          <SelectItem value="Autre">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="date_faits">Date des Faits *</Label>
                      <Input
                        id="date_faits"
                        type="datetime-local"
                        value={formData.date_faits?.slice(0, 16) || ''}
                        onChange={(e) => setFormData({ ...formData, date_faits: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="plaignant_nom">Nom du Plaignant *</Label>
                      <Input
                        id="plaignant_nom"
                        value={formData.plaignant_nom || ''}
                        onChange={(e) => setFormData({ ...formData, plaignant_nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="contre_nom">Personne Mise en Cause</Label>
                      <Input
                        id="contre_nom"
                        value={formData.contre_nom || ''}
                        onChange={(e) => setFormData({ ...formData, contre_nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="lieu_faits">Lieu des Faits</Label>
                      <Input
                        id="lieu_faits"
                        value={formData.lieu_faits || ''}
                        onChange={(e) => setFormData({ ...formData, lieu_faits: e.target.value })}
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
                          Cette plainte sera automatiquement ajoutée au dossier d'enquête sélectionné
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
                        Cette plainte sera automatiquement ajoutée au dossier de l'affaire sélectionnée
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Déposée'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="À traiter — DD">À traiter — DD</SelectItem>
                          <SelectItem value="En traitement DD">En traitement DD</SelectItem>
                          <SelectItem value="Enquête ouverte">Enquête ouverte</SelectItem>
                          <SelectItem value="Classée">Classée</SelectItem>
                          <SelectItem value="Affaire créée">Affaire créée</SelectItem>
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

                      {/* Récupération pour enquête DD/GND */}
                      {selected && (user?.division_police === 'DD' || user?.division_police === 'GND') && selected.statut !== 'Enquête ouverte' && selected.statut !== 'Affaire créée' && (
                      <div className="md:col-span-2 p-4 rounded-lg bg-purple-500/10 border border-purple-500/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-purple-400 mb-1 flex items-center gap-2">
                            <FolderOpen className="w-5 h-5" />
                            Récupérer cette plainte pour enquête
                          </h4>
                          <p className="text-xs text-slate-400">
                            Créer automatiquement un dossier d'enquête {user?.division_police} et changer le statut
                          </p>
                        </div>
                        <EnergyButton 
                          type="button" 
                          variant="primary" 
                          icon={FolderOpen}
                          onClick={() => {
                            if (confirm(`Récupérer la plainte ${selected.numero} pour enquête ?`)) {
                              recupererPourEnqueteMutation.mutate(selected);
                            }
                          }}
                        >
                          Récupérer
                        </EnergyButton>
                      </div>
                      </div>
                      )}

                      <div>
                    <Label htmlFor="description">Description des Faits *</Label>
                    <Textarea
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="preuves_fournies">Preuves Fournies (description)</Label>
                    <Textarea
                      id="preuves_fournies"
                      value={formData.preuves_fournies || ''}
                      onChange={(e) => setFormData({ ...formData, preuves_fournies: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                    <p className="text-xs text-slate-500 mt-2">
                      💡 Les preuves doivent être créées dans la section "Preuves" du panel enquêtes
                    </p>
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                    <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                      Annuler
                    </EnergyButton>
                    <EnergyButton type="submit" variant="success" icon={CheckCircle} disabled={createMutation.isLoading}>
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