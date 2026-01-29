import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Shield, Plus, Search, X, CheckCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Detention() {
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

  const { data: detentions = [] } = useQuery({
    queryKey: ['detentions'],
    queryFn: () => base44.entities.Detention.list('-created_date')
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list()
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list()
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `DET-${Date.now()}`;
      const detention = await base44.entities.Detention.create({
        ...data,
        numero,
        date_debut: new Date().toISOString(),
        agent_responsable: user?.email,
        statut: 'En cours'
      });

      // Log
      await base44.entities.Log.create({
        type_action: 'Création',
        entite_cible: 'Detention',
        id_cible: detention.id,
        details: `Détention créée pour ${data.individu_nom} - ${data.motif}`,
        agent_nom: user?.full_name,
        agent_email: user?.email,
        date_action: new Date().toISOString()
      });

      return detention;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['detentions']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Detention.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['detentions']);
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = detentions.filter(d =>
    d.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.individu_nom?.toLowerCase().includes(searchTerm.toLowerCase())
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
      const quickData = sessionStorage.getItem('quick_detention');
      if (quickData) {
        setFormData(JSON.parse(quickData));
        sessionStorage.removeItem('quick_detention');
      } else {
        setFormData({ statut: 'En cours' });
      }
      setSelected(null);
    }
    setShowForm(true);
  };

  React.useEffect(() => {
    const quickData = sessionStorage.getItem('quick_detention');
    if (quickData) {
      openForm();
    }
  }, []);

  const columns = [
    { key: 'numero', label: 'N° Détention', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'individu_nom', label: 'Détenu' },
    { key: 'motif', label: 'Motif' },
    { key: 'duree_mois', label: 'Durée', render: (val) => `${val || 0} mois` },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'En cours': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Libéré': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Transféré': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
          'Évadé': 'bg-amber-500/20 text-amber-400 border-amber-500/50'
        };
        return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val]}`}>{val}</span>;
      }
    },
    { key: 'date_debut', label: 'Début', render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-' }
  ];

  const canCreate = user?.permissions?.creer_detention || user?.role === 'admin';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">DÉTENTIONS</h1>
          <p className="text-slate-400">{detentions.length} détentions — {detentions.filter(d => d.statut === 'En cours').length} en cours</p>
        </div>
        {canCreate && (
          <EnergyButton variant="danger" icon={Plus} onClick={() => openForm()}>
            Nouvelle Détention
          </EnergyButton>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher par numéro ou nom du détenu..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white"
        />
      </div>

      <HolographicCard title="Liste des Détentions" icon={Shield} glowColor="red">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune détention trouvée</div>
        ) : (
          <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <HolographicCard title={selected ? `Détention ${selected.numero}` : 'Nouvelle Détention'} icon={Shield} glowColor="red">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Nom du Détenu *</Label>
                    <Select 
                      value={formData.individu_id || ''} 
                      onValueChange={(val) => {
                        const individu = individus.find(i => i.id === val);
                        setFormData({...formData, individu_id: val, individu_nom: individu ? `${individu.prenom} ${individu.nom}` : ''});
                      }}
                    >
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        {individus.map(i => (
                          <SelectItem key={i.id} value={i.id}>{i.prenom} {i.nom}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Affaire Liée</Label>
                    <Select 
                      value={formData.affaire_id || ''} 
                      onValueChange={(val) => {
                        const affaire = affaires.find(a => a.id === val);
                        setFormData({...formData, affaire_id: val, affaire_numero: affaire?.numero});
                      }}
                    >
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        {affaires.map(a => (
                          <SelectItem key={a.id} value={a.id}>{a.numero} - {a.titre}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label>Motif *</Label>
                    <Input
                      value={formData.motif || ''}
                      onChange={(e) => setFormData({...formData, motif: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label>Durée (mois) *</Label>
                    <Input
                      type="number"
                      value={formData.duree_mois || 0}
                      onChange={(e) => setFormData({...formData, duree_mois: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label>Cellule</Label>
                    <Input
                      value={formData.cellule || ''}
                      onChange={(e) => setFormData({...formData, cellule: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Caution ($)</Label>
                    <Input
                      type="number"
                      value={formData.caution || 0}
                      onChange={(e) => setFormData({...formData, caution: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  {selected && (
                    <div>
                      <Label>Statut</Label>
                      <Select value={formData.statut} onValueChange={(val) => setFormData({...formData, statut: val})}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="En cours">En cours</SelectItem>
                          <SelectItem value="Libéré">Libéré</SelectItem>
                          <SelectItem value="Transféré">Transféré</SelectItem>
                          <SelectItem value="Évadé">Évadé</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="col-span-2">
                    <Label>Notes</Label>
                    <Textarea
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                  <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                    Annuler
                  </EnergyButton>
                  <EnergyButton type="submit" variant="success" icon={CheckCircle}>
                    {selected ? 'Mettre à Jour' : 'Créer'}
                  </EnergyButton>
                </div>
              </form>
            </HolographicCard>
          </motion.div>
        </div>
      )}
    </div>
  );
}