import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import {
  Car,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle,
  X,
  User
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Vehicules() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedVehicule, setSelectedVehicule] = useState(null);
  const [formData, setFormData] = useState({});

  const queryClient = useQueryClient();

  const { data: vehicules = [], isLoading } = useQuery({
    queryKey: ['vehicules'],
    queryFn: () => base44.entities.Vehicule.list('-created_date', 100)
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Vehicule.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['vehicules']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Vehicule.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['vehicules']);
      setSelectedVehicule(null);
      setShowForm(false);
    }
  });

  const filteredVehicules = vehicules.filter(v =>
    v.plaque?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.marque?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.modele?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.proprietaire_nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedVehicule) {
      updateMutation.mutate({ id: selectedVehicule.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openForm = (vehicule = null) => {
    if (vehicule) {
      setSelectedVehicule(vehicule);
      setFormData(vehicule);
    } else {
      setSelectedVehicule(null);
      setFormData({});
    }
    setShowForm(true);
  };

  const vehiculeColumns = [
    { 
      key: 'plaque', 
      label: 'Plaque',
      render: (val) => (
        <span className="font-mono font-bold text-cyan-400 text-lg">{val}</span>
      )
    },
    { 
      key: 'marque', 
      label: 'Véhicule',
      render: (val, row) => (
        <div>
          <p className="font-bold text-white">{val} {row.modele}</p>
          <p className="text-xs text-slate-400">{row.couleur} • {row.annee}</p>
        </div>
      )
    },
    { 
      key: 'proprietaire_nom', 
      label: 'Propriétaire',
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
          'Normal': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Recherché': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Volé': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Saisi': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Détruit': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
        };
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['Normal']}`}>
            {val}
          </span>
        );
      }
    },
    {
      key: 'assurance',
      label: 'Assurance',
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
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
              BASE VÉHICULES
            </h1>
            <p className="text-slate-400">{vehicules.length} véhicules enregistrés</p>
          </div>
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Nouveau Véhicule
          </EnergyButton>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <Input
              type="text"
              placeholder="Rechercher par plaque, marque, modèle ou propriétaire..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white text-lg"
            />
          </div>
        </div>

        {/* Table */}
        <HolographicCard title="Fichier Véhicules" icon={Car} glowColor="amber">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">Chargement...</div>
          ) : filteredVehicules.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Car className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucun véhicule trouvé</p>
            </div>
          ) : (
            <HolographicTable
              columns={vehiculeColumns}
              data={filteredVehicules}
              onRowClick={(row) => openForm(row)}
            />
          )}
        </HolographicCard>

        {/* Modal Form */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            >
              <HolographicCard
                title={selectedVehicule ? 'Fiche Véhicule' : 'Enregistrement Véhicule'}
                icon={Car}
                glowColor="amber"
              >
                {selectedVehicule && (
                  <div className="mb-6 p-4 rounded-lg bg-slate-800/50 border border-cyan-500/20">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-2xl font-mono font-black text-cyan-400 mb-2">
                          {selectedVehicule.plaque}
                        </h3>
                        <p className="text-lg text-white font-bold">
                          {selectedVehicule.marque} {selectedVehicule.modele}
                        </p>
                        <p className="text-sm text-slate-400">
                          {selectedVehicule.couleur} • {selectedVehicule.annee}
                        </p>
                      </div>
                      {(selectedVehicule.statut === 'Volé' || selectedVehicule.statut === 'Recherché') && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/20 border border-red-500/50">
                          <AlertTriangle className="w-5 h-5 text-red-400" />
                          <span className="text-sm text-red-400 font-bold">{selectedVehicule.statut.toUpperCase()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="plaque">Plaque d'Immatriculation *</Label>
                      <Input
                        id="plaque"
                        value={formData.plaque || ''}
                        onChange={(e) => setFormData({ ...formData, plaque: e.target.value.toUpperCase() })}
                        className="bg-slate-800/50 border-slate-600/50 text-white font-mono"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="vin">Numéro VIN</Label>
                      <Input
                        id="vin"
                        value={formData.vin || ''}
                        onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white font-mono"
                      />
                    </div>
                    <div>
                      <Label htmlFor="marque">Marque *</Label>
                      <Input
                        id="marque"
                        value={formData.marque || ''}
                        onChange={(e) => setFormData({ ...formData, marque: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="modele">Modèle *</Label>
                      <Input
                        id="modele"
                        value={formData.modele || ''}
                        onChange={(e) => setFormData({ ...formData, modele: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="couleur">Couleur</Label>
                      <Input
                        id="couleur"
                        value={formData.couleur || ''}
                        onChange={(e) => setFormData({ ...formData, couleur: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="annee">Année</Label>
                      <Input
                        id="annee"
                        type="number"
                        value={formData.annee || ''}
                        onChange={(e) => setFormData({ ...formData, annee: parseInt(e.target.value) })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="proprietaire_nom">Nom Propriétaire</Label>
                      <Input
                        id="proprietaire_nom"
                        value={formData.proprietaire_nom || ''}
                        onChange={(e) => setFormData({ ...formData, proprietaire_nom: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="statut">Statut</Label>
                      <Select value={formData.statut || 'Normal'} onValueChange={(val) => setFormData({ ...formData, statut: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Normal">Normal</SelectItem>
                          <SelectItem value="Recherché">Recherché</SelectItem>
                          <SelectItem value="Volé">Volé</SelectItem>
                          <SelectItem value="Saisi">Saisi</SelectItem>
                          <SelectItem value="Détruit">Détruit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="assurance">Assurance</Label>
                      <Select value={formData.assurance || 'Aucune'} onValueChange={(val) => setFormData({ ...formData, assurance: val })}>
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aucune">Aucune</SelectItem>
                          <SelectItem value="Valide">Valide</SelectItem>
                          <SelectItem value="Expirée">Expirée</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="controle_technique">Dernier Contrôle Technique</Label>
                      <Input
                        id="controle_technique"
                        type="date"
                        value={formData.controle_technique || ''}
                        onChange={(e) => setFormData({ ...formData, controle_technique: e.target.value })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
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
                    <EnergyButton
                      type="button"
                      variant="danger"
                      icon={X}
                      onClick={() => {
                        setShowForm(false);
                        setSelectedVehicule(null);
                      }}
                    >
                      Annuler
                    </EnergyButton>
                    <EnergyButton
                      type="submit"
                      variant="success"
                      icon={CheckCircle}
                      disabled={createMutation.isLoading || updateMutation.isLoading}
                    >
                      {selectedVehicule ? 'Mettre à Jour' : 'Enregistrer'}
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