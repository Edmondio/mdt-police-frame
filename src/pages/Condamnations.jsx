import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Gavel, Plus, Search, X, CheckCircle, Lock, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Condamnations() {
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

  const { data: condamnations = [] } = useQuery({
    queryKey: ['condamnations'],
    queryFn: () => base44.entities.Condamnation.list('-created_date')
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list()
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list()
  });

  const { data: infractions = [] } = useQuery({
    queryKey: ['infractions'],
    queryFn: () => base44.entities.Infraction.list()
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `COND-${Date.now()}`;
      
      // Créer la condamnation
      const condamnation = await base44.entities.Condamnation.create({
        ...data,
        numero,
        date_condamnation: data.date_condamnation || new Date().toISOString(),
        juge_email: user?.email,
        juge_nom: user?.full_name,
        verrouille: true // Toujours verrouillé
      });

      // Récupérer l'individu à jour depuis la base
      const individusList = await base44.entities.Individu.list();
      const individu = individusList.find(i => i.id === data.condamne_id);
      
      if (individu) {
        await base44.entities.Individu.update(data.condamne_id, {
          historique_affaires: [...(individu.historique_affaires || []), condamnation.id],
          nb_recidives: (individu.nb_recidives || 0) + 1,
          derniere_condamnation: condamnation.date_condamnation,
          statut: data.duree_detention_mois > 0 ? 'En détention' : individu.statut
        });
      }

      return condamnation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['condamnations']);
      queryClient.invalidateQueries(['individus']);
      setShowForm(false);
      setFormData({});
    }
  });

  const filtered = condamnations.filter(c =>
    c.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.condamne_nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.condamne_id) {
      alert('Veuillez sélectionner un citoyen');
      return;
    }
    if (!formData.infractions || formData.infractions.length === 0) {
      alert('Veuillez ajouter au moins une infraction');
      return;
    }
    createMutation.mutate(formData);
  };

  const openForm = (item = null) => {
    if (item) {
      setSelected(item);
      setFormData(item);
    } else {
      setSelected(null);
      setFormData({ 
        infractions: [],
        amende_totale: 0,
        duree_detention_mois: 0,
        verrouille: true
      });
    }
    setShowForm(true);
  };

  const addInfraction = (infractionId) => {
    const infraction = infractions.find(i => i.id === infractionId);
    if (!infraction) return;

    const newInfractions = [
      ...(formData.infractions || []),
      {
        code: infraction.code,
        libelle: infraction.libelle,
        detention: infraction.detention_min || 0,
        amende: infraction.amende_min || 0
      }
    ];

    const totalAmende = newInfractions.reduce((sum, i) => sum + (i.amende || 0), 0);
    const totalDetention = newInfractions.reduce((sum, i) => sum + (i.detention || 0), 0);

    setFormData({
      ...formData,
      infractions: newInfractions,
      amende_totale: totalAmende,
      duree_detention_mois: totalDetention
    });
  };

  const removeInfraction = (index) => {
    const newInfractions = (formData.infractions || []).filter((_, i) => i !== index);
    const totalAmende = newInfractions.reduce((sum, i) => sum + (i.amende || 0), 0);
    const totalDetention = newInfractions.reduce((sum, i) => sum + (i.detention || 0), 0);

    setFormData({
      ...formData,
      infractions: newInfractions,
      amende_totale: totalAmende,
      duree_detention_mois: totalDetention
    });
  };

  const columns = [
    { 
      key: 'numero', 
      label: 'N° Condamnation', 
      render: (val) => <span className="font-mono text-red-400 font-bold">{val}</span> 
    },
    { key: 'condamne_nom', label: 'Condamné' },
    { 
      key: 'duree_detention_mois', 
      label: 'Détention', 
      render: (val) => val > 0 ? `${val} mois` : '-' 
    },
    { 
      key: 'amende_totale', 
      label: 'Amende', 
      render: (val) => val > 0 ? `${val}$` : '-' 
    },
    { 
      key: 'date_condamnation', 
      label: 'Date', 
      render: (val) => new Date(val).toLocaleDateString('fr-FR') 
    },
    { 
      key: 'verrouille', 
      label: 'Verrouillé', 
      render: () => <Lock className="w-4 h-4 text-red-400" /> 
    }
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">CONDAMNATIONS</h1>
          <p className="text-slate-400">{condamnations.length} condamnations enregistrées</p>
        </div>
        <EnergyButton variant="danger" icon={Plus} onClick={() => openForm()}>
          Nouvelle Condamnation
        </EnergyButton>
      </div>

      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-bold text-red-400 mb-1">IMPORTANT</p>
          <p className="text-slate-300">
            Les condamnations sont automatiquement ajoutées au casier judiciaire du citoyen.
            Une fois créées, elles sont verrouillées et non modifiables.
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher une condamnation..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white"
        />
      </div>

      <HolographicCard title="Registre des Condamnations" icon={Gavel} glowColor="red">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune condamnation trouvée</div>
        ) : (
          <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-5xl max-h-[90vh] overflow-y-auto">
            <HolographicCard 
              title={selected ? `Condamnation ${selected.numero}` : 'Nouvelle Condamnation'} 
              icon={Gavel} 
              glowColor="red"
            >
              {selected ? (
                // Vue lecture seule
                <div className="space-y-6">
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3">
                    <Lock className="w-6 h-6 text-red-400" />
                    <p className="text-red-400 font-bold">Cette condamnation est verrouillée et non modifiable</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Condamné</Label>
                      <p className="text-white font-bold text-lg">{selected.condamne_nom}</p>
                    </div>
                    <div>
                      <Label>Date</Label>
                      <p className="text-slate-300">{new Date(selected.date_condamnation).toLocaleDateString('fr-FR')}</p>
                    </div>
                    <div>
                      <Label>Durée détention</Label>
                      <p className="text-slate-300">{selected.duree_detention_mois} mois</p>
                    </div>
                    <div>
                      <Label>Amende totale</Label>
                      <p className="text-slate-300">{selected.amende_totale}$</p>
                    </div>
                  </div>

                  <div>
                    <Label>Infractions</Label>
                    <div className="space-y-2 mt-2">
                      {(selected.infractions || []).map((inf, idx) => (
                        <div key={idx} className="bg-slate-800/50 p-3 rounded border border-slate-700">
                          <p className="font-bold text-cyan-400">{inf.code} - {inf.libelle}</p>
                          <p className="text-sm text-slate-400">
                            Détention: {inf.detention} mois | Amende: {inf.amende}$
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selected.observations && (
                    <div>
                      <Label>Observations</Label>
                      <p className="text-slate-300 bg-slate-800/30 p-3 rounded">{selected.observations}</p>
                    </div>
                  )}

                  <div className="flex justify-end pt-4 border-t border-red-500/20">
                    <EnergyButton variant="danger" icon={X} onClick={() => setShowForm(false)}>
                      Fermer
                    </EnergyButton>
                  </div>
                </div>
              ) : (
                // Formulaire de création
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Sélection du condamné depuis le recensement */}
                    <div className="col-span-2">
                      <Label>Citoyen Condamné * (depuis recensement citoyen)</Label>
                      <Select 
                        value={formData.condamne_id || ''} 
                        onValueChange={(val) => {
                          const individu = individus.find(i => i.id === val);
                          setFormData({
                            ...formData, 
                            condamne_id: val,
                            condamne_nom: `${individu?.prenom} ${individu?.nom}`
                          });
                        }}
                      >
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white h-12">
                          <SelectValue placeholder="Sélectionner un citoyen du recensement" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {individus.map(i => (
                            <SelectItem key={i.id} value={i.id}>
                              {i.prenom} {i.nom} - {i.date_naissance ? `Né(e) le ${new Date(i.date_naissance).toLocaleDateString('fr-FR')}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-slate-500 mt-1">
                        La condamnation sera automatiquement ajoutée au casier judiciaire de ce citoyen
                      </p>
                    </div>

                    {/* Infractions */}
                    <div className="col-span-2">
                      <Label>Infractions retenues</Label>
                      <div className="flex gap-2 mb-3">
                        <Select onValueChange={addInfraction}>
                          <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                            <SelectValue placeholder="Ajouter une infraction..." />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {infractions.map(inf => (
                              <SelectItem key={inf.id} value={inf.id}>
                                {inf.code} - {inf.libelle}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {(formData.infractions || []).map((inf, idx) => (
                          <div key={idx} className="flex justify-between items-start bg-slate-800/30 p-3 rounded border border-slate-700">
                            <div>
                              <p className="font-bold text-cyan-400 text-sm">{inf.code} - {inf.libelle}</p>
                              <p className="text-xs text-slate-400">
                                Détention: {inf.detention} mois | Amende: {inf.amende}$
                              </p>
                            </div>
                            <button type="button" onClick={() => removeInfraction(idx)} className="text-red-400 hover:text-red-300">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        {(!formData.infractions || formData.infractions.length === 0) && (
                          <p className="text-sm text-slate-400 text-center py-4 border border-dashed border-slate-700 rounded">
                            Aucune infraction ajoutée
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label>Durée détention (mois)</Label>
                      <Input
                        type="number"
                        value={formData.duree_detention_mois || 0}
                        onChange={(e) => setFormData({...formData, duree_detention_mois: parseInt(e.target.value)})}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        readOnly
                      />
                      <p className="text-xs text-slate-500 mt-1">Calculé automatiquement</p>
                    </div>
                    <div>
                      <Label>Amende totale ($)</Label>
                      <Input
                        type="number"
                        value={formData.amende_totale || 0}
                        onChange={(e) => setFormData({...formData, amende_totale: parseInt(e.target.value)})}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        readOnly
                      />
                      <p className="text-xs text-slate-500 mt-1">Calculé automatiquement</p>
                    </div>

                    <div className="col-span-2">
                      <Label>Affaire liée</Label>
                      <Select 
                        value={formData.affaire_id || ''} 
                        onValueChange={(val) => {
                          const affaire = affaires.find(a => a.id === val);
                          setFormData({
                            ...formData, 
                            affaire_id: val || null,
                            affaire_numero: affaire?.numero
                          });
                        }}
                      >
                        <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                          <SelectValue placeholder="Sélectionner une affaire (optionnel)" />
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

                    <div className="col-span-2">
                      <Label>Date de condamnation</Label>
                      <Input
                        type="datetime-local"
                        value={formData.date_condamnation?.slice(0, 16) || new Date().toISOString().slice(0, 16)}
                        onChange={(e) => setFormData({...formData, date_condamnation: e.target.value})}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                      />
                    </div>

                    <div className="col-span-2">
                      <Label>Observations</Label>
                      <Textarea
                        value={formData.observations || ''}
                        onChange={(e) => setFormData({...formData, observations: e.target.value})}
                        className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                        placeholder="Notes et observations sur la condamnation..."
                      />
                    </div>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                      <p className="font-bold text-amber-400">Attention</p>
                    </div>
                    <p className="text-sm text-slate-300">
                      Une fois créée, cette condamnation sera verrouillée et ne pourra plus être modifiée.
                      Elle sera automatiquement ajoutée au casier judiciaire du citoyen sélectionné.
                    </p>
                  </div>

                  <div className="flex gap-3 justify-end pt-4 border-t border-red-500/20">
                    <EnergyButton type="button" variant="danger" icon={X} onClick={() => setShowForm(false)}>
                      Annuler
                    </EnergyButton>
                    <EnergyButton 
                      type="submit" 
                      variant="success" 
                      icon={CheckCircle}
                      disabled={!formData.condamne_id || !formData.infractions?.length}
                    >
                      Enregistrer Condamnation
                    </EnergyButton>
                  </div>
                </form>
              )}
            </HolographicCard>
          </motion.div>
        </div>
      )}
    </div>
  );
}