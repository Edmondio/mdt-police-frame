import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Scale, Search, Plus, Calculator, Edit, X, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function CodePenal() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInfractions, setSelectedInfractions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingInfraction, setEditingInfraction] = useState(null);
  const [formData, setFormData] = useState({});
  
  const queryClient = useQueryClient();

  const { data: infractions = [] } = useQuery({
    queryKey: ['infractions'],
    queryFn: () => base44.entities.Infraction.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Infraction.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['infractions']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Infraction.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['infractions']);
      setShowForm(false);
      setEditingInfraction(null);
      setFormData({});
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Infraction.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['infractions']);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingInfraction) {
      updateMutation.mutate({ id: editingInfraction.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openForm = (infraction = null) => {
    if (infraction) {
      setEditingInfraction(infraction);
      setFormData(infraction);
    } else {
      setEditingInfraction(null);
      setFormData({
        categorie: 'Délit',
        detention_min: 0,
        detention_max: 0,
        amende_min: 0,
        amende_max: 0,
        probation: false,
        probation_mois: 0,
        retrait_permis: false,
        retrait_permis_armes: false,
        recidive_multiplicateur: 1.5
      });
    }
    setShowForm(true);
  };

  const filteredInfractions = infractions.filter(inf =>
    inf.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inf.libelle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inf.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalDetention = selectedInfractions.reduce((sum, inf) => sum + (inf.detention_max || 0), 0);
  const totalAmende = selectedInfractions.reduce((sum, inf) => sum + (inf.amende_max || 0), 0);

  const columns = [
    { key: 'code', label: 'Code', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'categorie', label: 'Catégorie', render: (val) => (
      <span className={`px-2 py-1 rounded-md text-xs font-bold ${
        val === 'Crime' ? 'bg-red-500/20 text-red-400' :
        val === 'Délit' ? 'bg-amber-500/20 text-amber-400' :
        'bg-blue-500/20 text-blue-400'
      }`}>
        {val}
      </span>
    )},
    { key: 'libelle', label: 'Libellé' },
    { key: 'detention_max', label: 'Détention (mois)', render: (val) => <span className="text-red-400 font-bold">{val || 0}</span> },
    { key: 'amende_max', label: 'Amende ($)', render: (val) => <span className="text-emerald-400 font-bold">{val ? `$${val}` : '$0'}</span> },
    { key: 'actions', label: 'Actions', render: (val, row) => (
      <div className="flex gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            openForm(row);
          }}
          className="text-cyan-400 hover:text-cyan-300 p-1"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm('Supprimer cette infraction ?')) {
              deleteMutation.mutate(row.id);
            }
          }}
          className="text-red-400 hover:text-red-300 p-1"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    )}
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">CODE PÉNAL</h1>
          <p className="text-slate-400">Livre de loi & calculateur de peine</p>
        </div>
        <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
          Nouvelle Infraction
        </EnergyButton>
      </div>

      {/* Calculateur */}
      {selectedInfractions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <HolographicCard title="Calculateur de Peine" icon={Calculator} glowColor="gold">
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1 bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                  <div className="text-xs text-red-400 font-bold mb-1">DÉTENTION TOTALE</div>
                  <div className="text-3xl font-black text-red-400">{totalDetention} mois</div>
                </div>
                <div className="flex-1 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
                  <div className="text-xs text-emerald-400 font-bold mb-1">AMENDE TOTALE</div>
                  <div className="text-3xl font-black text-emerald-400">${totalAmende}</div>
                </div>
              </div>

              <div>
                <div className="text-sm font-bold text-slate-300 mb-2">Infractions sélectionnées:</div>
                <div className="space-y-2">
                  {selectedInfractions.map((inf, i) => (
                    <div key={i} className="flex items-center justify-between bg-slate-800/50 border border-cyan-500/20 rounded-lg p-3">
                      <span className="text-sm text-slate-300">
                        <span className="font-mono text-cyan-400">{inf.code}</span> - {inf.libelle}
                      </span>
                      <button
                        onClick={() => setSelectedInfractions(selectedInfractions.filter((_, idx) => idx !== i))}
                        className="text-red-400 hover:text-red-300 text-xs font-bold"
                      >
                        Retirer
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <EnergyButton
                onClick={() => setSelectedInfractions([])}
                variant="danger"
                className="w-full"
              >
                Réinitialiser
              </EnergyButton>
            </div>
          </HolographicCard>
        </motion.div>
      )}

      {/* Liste des infractions */}
      <HolographicCard title="Infractions" icon={Scale} glowColor="purple">
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher par code, libellé..."
              className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg pl-10 pr-4 py-3 text-white placeholder-slate-500"
            />
          </div>

          <HolographicTable
            columns={columns}
            data={filteredInfractions}
            onRowClick={(inf) => {
              if (!selectedInfractions.find(i => i.id === inf.id)) {
                setSelectedInfractions([...selectedInfractions, inf]);
              }
            }}
          />
        </div>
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
              title={editingInfraction ? 'Modifier Infraction' : 'Nouvelle Infraction'}
              icon={Scale}
              glowColor="purple"
            >
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="code">Code Pénal *</Label>
                    <Input
                      id="code"
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                      placeholder="ART-125"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="categorie">Catégorie *</Label>
                    <Select value={formData.categorie || 'Délit'} onValueChange={(val) => setFormData({ ...formData, categorie: val })}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Contravention">Contravention</SelectItem>
                        <SelectItem value="Délit">Délit</SelectItem>
                        <SelectItem value="Crime">Crime</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="libelle">Libellé *</Label>
                  <Input
                    id="libelle"
                    value={formData.libelle || ''}
                    onChange={(e) => setFormData({ ...formData, libelle: e.target.value })}
                    className="bg-slate-800/50 border-slate-600/50 text-white"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="detention_min">Détention Min (mois)</Label>
                    <Input
                      id="detention_min"
                      type="number"
                      value={formData.detention_min || 0}
                      onChange={(e) => setFormData({ ...formData, detention_min: parseInt(e.target.value) || 0 })}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="detention_max">Détention Max (mois)</Label>
                    <Input
                      id="detention_max"
                      type="number"
                      value={formData.detention_max || 0}
                      onChange={(e) => setFormData({ ...formData, detention_max: parseInt(e.target.value) || 0 })}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="amende_min">Amende Min ($)</Label>
                    <Input
                      id="amende_min"
                      type="number"
                      value={formData.amende_min || 0}
                      onChange={(e) => setFormData({ ...formData, amende_min: parseInt(e.target.value) || 0 })}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="amende_max">Amende Max ($)</Label>
                    <Input
                      id="amende_max"
                      type="number"
                      value={formData.amende_max || 0}
                      onChange={(e) => setFormData({ ...formData, amende_max: parseInt(e.target.value) || 0 })}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="probation"
                      checked={formData.probation || false}
                      onChange={(e) => setFormData({ ...formData, probation: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="probation" className="cursor-pointer">Probation possible</Label>
                  </div>
                  {formData.probation && (
                    <div>
                      <Label htmlFor="probation_mois">Probation (mois)</Label>
                      <Input
                        id="probation_mois"
                        type="number"
                        value={formData.probation_mois || 0}
                        onChange={(e) => setFormData({ ...formData, probation_mois: parseInt(e.target.value) || 0 })}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="retrait_permis"
                      checked={formData.retrait_permis || false}
                      onChange={(e) => setFormData({ ...formData, retrait_permis: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="retrait_permis" className="cursor-pointer">Retrait permis conduire</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="retrait_permis_armes"
                      checked={formData.retrait_permis_armes || false}
                      onChange={(e) => setFormData({ ...formData, retrait_permis_armes: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="retrait_permis_armes" className="cursor-pointer">Retrait permis armes</Label>
                  </div>
                </div>

                <div>
                  <Label htmlFor="sanctions_speciales">Sanctions spéciales</Label>
                  <Textarea
                    id="sanctions_speciales"
                    value={formData.sanctions_speciales || ''}
                    onChange={(e) => setFormData({ ...formData, sanctions_speciales: e.target.value })}
                    className="bg-slate-800/50 border-slate-600/50 text-white h-16"
                  />
                </div>

                <div>
                  <Label htmlFor="recidive_multiplicateur">Multiplicateur récidive</Label>
                  <Input
                    id="recidive_multiplicateur"
                    type="number"
                    step="0.1"
                    value={formData.recidive_multiplicateur || 1.5}
                    onChange={(e) => setFormData({ ...formData, recidive_multiplicateur: parseFloat(e.target.value) || 1.5 })}
                    className="bg-slate-800/50 border-slate-600/50 text-white"
                  />
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                  <EnergyButton
                    type="button"
                    variant="danger"
                    icon={X}
                    onClick={() => {
                      setShowForm(false);
                      setEditingInfraction(null);
                      setFormData({});
                    }}
                  >
                    Annuler
                  </EnergyButton>
                  <EnergyButton
                    type="submit"
                    variant="success"
                    icon={Scale}
                    disabled={createMutation.isLoading || updateMutation.isLoading}
                  >
                    {editingInfraction ? 'Mettre à Jour' : 'Créer'}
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