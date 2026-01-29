import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Building2, Plus, Search, X, CheckCircle, AlertTriangle, User, FileText } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Entreprises() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});

  const queryClient = useQueryClient();

  const { data: entreprises = [], isLoading } = useQuery({
    queryKey: ['entreprises'],
    queryFn: () => base44.entities.Entreprise.list('-created_date', 100)
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date', 200)
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Entreprise.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['entreprises']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Entreprise.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['entreprises']);
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = entreprises.filter(e =>
    e.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.numero_siret?.includes(searchTerm) ||
    e.dirigeant_nom?.toLowerCase().includes(searchTerm.toLowerCase())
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
      setSelected(null);
      setFormData({});
    }
    setShowForm(true);
  };

  const columns = [
    { 
      key: 'nom', 
      label: 'Entreprise',
      render: (val, row) => (
        <div>
          <p className="font-bold text-white">{val}</p>
          <p className="text-xs text-slate-400">{row.type_activite || 'Non défini'}</p>
        </div>
      )
    },
    { 
      key: 'numero_siret', 
      label: 'SIRET',
      render: (val) => <span className="font-mono text-cyan-400">{val || '-'}</span>
    },
    { 
      key: 'dirigeant_nom', 
      label: 'Dirigeant',
      render: (val) => (
        <span className="flex items-center gap-1">
          <User className="w-4 h-4 text-slate-400" />
          {val || <span className="text-slate-500">Non défini</span>}
        </span>
      )
    },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Active': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Suspendue': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Fermée': 'bg-slate-500/20 text-slate-400 border-slate-500/50',
          'Sous enquête': 'bg-red-500/20 text-red-400 border-red-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Active']}`}>
            {val}
          </span>
        );
      }
    },
    {
      key: 'licence',
      label: 'Licence',
      render: (val) => (
        val === 'Valide' ? (
          <CheckCircle className="w-5 h-5 text-emerald-400" />
        ) : (
          <X className="w-5 h-5 text-red-400" />
        )
      )
    }
  ];

  return (
    <div className="min-h-screen p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              REGISTRE ENTREPRISES
            </h1>
            <p className="text-slate-400">{entreprises.length} entreprises enregistrées</p>
          </div>
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Nouvelle Entreprise
          </EnergyButton>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par nom, SIRET ou dirigeant..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white text-lg"
            />
          </div>
        </div>

        <HolographicCard title="Fichier Entreprises" icon={Building2} glowColor="purple">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucune entreprise trouvée</p>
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
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={selected ? 'Fiche Entreprise' : 'Nouvelle Entreprise'}
                icon={Building2}
                glowColor="purple"
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="nom">Nom de l'Entreprise *</Label>
                      <Input
                        id="nom"
                        value={formData.nom || ''}
                        onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="numero_siret">Numéro SIRET</Label>
                      <Input
                        id="numero_siret"
                        value={formData.numero_siret || ''}
                        onChange={(e) => setFormData({ ...formData, numero_siret: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="type_activite">Secteur d'Activité</Label>
                      <Input
                        id="type_activite"
                        value={formData.type_activite || ''}
                        onChange={(e) => setFormData({ ...formData, type_activite: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="adresse">Adresse</Label>
                      <Input
                        id="adresse"
                        value={formData.adresse || ''}
                        onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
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
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email || ''}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="dirigeant_nom">Nom du Dirigeant</Label>
                      <Input
                        id="dirigeant_nom"
                        value={formData.dirigeant_nom || ''}
                        onChange={(e) => setFormData({ ...formData, dirigeant_nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Active'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Active">Active</SelectItem>
                          <SelectItem value="Suspendue">Suspendue</SelectItem>
                          <SelectItem value="Fermée">Fermée</SelectItem>
                          <SelectItem value="Sous enquête">Sous enquête</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="licence">Licence</Label>
                      <Select value={formData.licence || 'Aucune'} onValueChange={(val) => setFormData({ ...formData, licence: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aucune">Aucune</SelectItem>
                          <SelectItem value="Valide">Valide</SelectItem>
                          <SelectItem value="Expirée">Expirée</SelectItem>
                          <SelectItem value="Révoquée">Révoquée</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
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

                  <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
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