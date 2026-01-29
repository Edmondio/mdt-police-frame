import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Scale, Plus, Search, X, CheckCircle, Lock, FileText, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function DecisionsJudiciaires() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});
  const [user, setUser] = useState(null);
  const [showDocument, setShowDocument] = useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  const { data: decisions = [] } = useQuery({
    queryKey: ['decisions'],
    queryFn: () => base44.entities.DecisionJudiciaire.list('-created_date')
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires'],
    queryFn: () => base44.entities.Affaire.list('-created_date')
  });

  const { data: individus = [] } = useQuery({
    queryKey: ['individus'],
    queryFn: () => base44.entities.Individu.list()
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `DEC-${Date.now()}`;
      const signature = `${user?.full_name} - ${new Date().toISOString()}`;
      
      const decision = await base44.entities.DecisionJudiciaire.create({
        ...data,
        numero,
        date_decision: new Date().toISOString(),
        juge_email: user?.email,
        juge_nom: user?.full_name,
        juge_signature: signature,
        document_genere: true,
        date_archivage: data.verrouille ? new Date().toISOString() : null
      });

      // Si décision validée, mettre à jour le casier de l'accusé
      if (data.verrouille && data.accuse_id) {
        try {
          const individu = await base44.entities.Individu.list();
          const accuseData = individu.find(i => i.id === data.accuse_id);
          if (accuseData) {
            await base44.entities.Individu.update(data.accuse_id, {
              historique_affaires: [...(accuseData.historique_affaires || []), decision.id],
              nb_recidives: (accuseData.nb_recidives || 0) + 1,
              derniere_condamnation: new Date().toISOString()
            });
          }
        } catch (err) {
          console.error('Erreur mise à jour casier:', err);
        }
      }

      return decision;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['decisions']);
      queryClient.invalidateQueries(['individus']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DecisionJudiciaire.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['decisions']);
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = decisions.filter(d =>
    d.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.accuse_nom?.toLowerCase().includes(searchTerm.toLowerCase())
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
      setFormData({ type: 'Condamnation', statut: 'Rendue' });
    }
    setShowForm(true);
  };

  const columns = [
    { key: 'numero', label: 'N° Décision', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => {
      const colors = {
        'Condamnation': 'bg-red-500/20 text-red-400',
        'Relaxe': 'bg-emerald-500/20 text-emerald-400',
        'Non-lieu': 'bg-slate-500/20 text-slate-400',
        'Mise en examen': 'bg-amber-500/20 text-amber-400',
        'Sursis': 'bg-blue-500/20 text-blue-400',
        'Appel': 'bg-purple-500/20 text-purple-400'
      };
      return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
    }},
    { key: 'accuse_nom', label: 'Accusé' },
    { key: 'juge_nom', label: 'Juge' },
    { key: 'verrouille', label: 'Verrouillé', render: (val) => val ? <Lock className="w-4 h-4 text-red-400" /> : '-' },
    { key: 'date_decision', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-' }
  ];

  const isJuge = user?.pole === 'JUGE';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">DÉCISIONS JUDICIAIRES</h1>
          <p className="text-slate-400">{decisions.length} décisions — Réservé Juge</p>
        </div>
        {isJuge && (
          <EnergyButton variant="danger" icon={Plus} onClick={() => openForm()}>
            Rendre Décision
          </EnergyButton>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white"
        />
      </div>

      <HolographicCard title="Registre des Décisions" icon={Scale} glowColor="red">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune décision trouvée</div>
        ) : (
          <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-5xl max-h-[90vh] overflow-y-auto">
            <HolographicCard title={selected ? `Décision ${selected.numero}` : 'Nouvelle Décision'} icon={Scale} glowColor="red">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label>Affaire Liée *</Label>
                    <Select 
                      value={formData.affaire_id || ''} 
                      onValueChange={(val) => {
                        const affaire = affaires.find(a => a.id === val);
                        setFormData({
                          ...formData, 
                          affaire_id: val,
                          affaire_numero: affaire?.numero
                        });
                      }}
                    >
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue placeholder="Sélectionner une affaire" />
                      </SelectTrigger>
                      <SelectContent>
                        {affaires.map(a => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.numero} - {a.titre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Type *</Label>
                    <Select value={formData.type || 'Condamnation'} onValueChange={(val) => setFormData({...formData, type: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Condamnation">Condamnation</SelectItem>
                        <SelectItem value="Relaxe">Relaxe</SelectItem>
                        <SelectItem value="Non-lieu">Non-lieu</SelectItem>
                        <SelectItem value="Mise en examen">Mise en examen</SelectItem>
                        <SelectItem value="Sursis">Sursis</SelectItem>
                        <SelectItem value="Appel">Appel</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Accusé *</Label>
                    <Select 
                      value={formData.accuse_id || ''} 
                      onValueChange={(val) => {
                        const individu = individus.find(i => i.id === val);
                        setFormData({
                          ...formData, 
                          accuse_id: val,
                          accuse_nom: `${individu?.prenom} ${individu?.nom}`
                        });
                      }}
                    >
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue placeholder="Sélectionner l'accusé" />
                      </SelectTrigger>
                      <SelectContent>
                        {individus.map(i => (
                          <SelectItem key={i.id} value={i.id}>
                            {i.prenom} {i.nom}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Peine Détention (mois)</Label>
                    <Input
                      type="number"
                      value={formData.peine_detention_mois || 0}
                      onChange={(e) => setFormData({...formData, peine_detention_mois: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Amende ($)</Label>
                    <Input
                      type="number"
                      value={formData.peine_amende || 0}
                      onChange={(e) => setFormData({...formData, peine_amende: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Sursis (mois)</Label>
                    <Input
                      type="number"
                      value={formData.sursis_mois || 0}
                      onChange={(e) => setFormData({...formData, sursis_mois: parseInt(e.target.value), sursis: parseInt(e.target.value) > 0})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Probation (mois)</Label>
                    <Input
                      type="number"
                      value={formData.probation_mois || 0}
                      onChange={(e) => setFormData({...formData, probation_mois: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="flex items-center gap-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.liberte_conditionnelle || false}
                        onChange={(e) => setFormData({...formData, liberte_conditionnelle: e.target.checked})}
                        className="w-5 h-5"
                      />
                      <span className="text-sm font-bold text-cyan-400">Liberté conditionnelle</span>
                    </label>
                  </div>
                  {formData.liberte_conditionnelle && (
                    <div className="col-span-2">
                      <Label>Conditions de liberté conditionnelle</Label>
                      <Textarea
                        value={formData.liberte_conditionnelle_conditions || ''}
                        onChange={(e) => setFormData({...formData, liberte_conditionnelle_conditions: e.target.value})}
                        className="bg-slate-800/50 border-slate-600/50 text-white h-20"
                      />
                    </div>
                  )}
                  <div className="col-span-2">
                    <Label>Motivation de la Décision *</Label>
                    <Textarea
                      value={formData.motivation || ''}
                      onChange={(e) => setFormData({...formData, motivation: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      required
                    />
                  </div>
                  {isJuge && (
                    <div className="col-span-2">
                      <label className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-lg p-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.verrouille || false}
                          onChange={(e) => setFormData({...formData, verrouille: e.target.checked})}
                          className="w-5 h-5"
                        />
                        <div>
                          <span className="text-sm font-bold text-red-400">Verrouiller la décision</span>
                          <p className="text-xs text-slate-400">Une fois verrouillée, la décision ne pourra plus être modifiée</p>
                        </div>
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20">
                  <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                    Annuler
                  </EnergyButton>
                  {selected && (
                    <EnergyButton type="button" variant="warning" icon={FileText} onClick={() => setShowDocument(selected)}>
                      Voir Document
                    </EnergyButton>
                  )}
                  <EnergyButton type="submit" variant="success" icon={CheckCircle} disabled={selected?.verrouille}>
                    {selected ? 'Mettre à Jour' : 'Rendre Décision'}
                  </EnergyButton>
                </div>
              </form>
            </HolographicCard>
          </motion.div>
        </div>
      )}

      {/* Document de jugement */}
      {showDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white text-black p-8 rounded-lg">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">DÉCISION DE JUSTICE</h2>
              <button onClick={() => setShowDocument(null)} className="p-2 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-6 border-2 border-black p-6">
              <div className="text-center border-b-2 border-black pb-4">
                <h1 className="text-3xl font-black">RÉPUBLIQUE DE SAN ANDREAS</h1>
                <p className="text-xl mt-2">TRIBUNAL DE GRANDE INSTANCE</p>
                <p className="font-bold mt-4">Décision N° {showDocument.numero}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-bold">Date de la décision:</p>
                  <p>{new Date(showDocument.date_decision).toLocaleString('fr-FR')}</p>
                </div>
                <div>
                  <p className="font-bold">Type:</p>
                  <p>{showDocument.type}</p>
                </div>
                <div>
                  <p className="font-bold">Juge:</p>
                  <p>{showDocument.juge_nom}</p>
                </div>
                <div>
                  <p className="font-bold">Accusé:</p>
                  <p>{showDocument.accuse_nom}</p>
                </div>
              </div>

              <div className="border-t-2 border-black pt-4">
                <h3 className="font-bold text-lg mb-2">MOTIVATION DE LA DÉCISION</h3>
                <p className="text-justify">{showDocument.motivation}</p>
              </div>

              {showDocument.type === 'Condamnation' && (
                <div className="border-t-2 border-black pt-4">
                  <h3 className="font-bold text-lg mb-2">CONDAMNATION</h3>
                  <div className="space-y-2">
                    {showDocument.peine_detention_mois > 0 && (
                      <p>• Peine de détention: <span className="font-bold">{showDocument.peine_detention_mois} mois</span></p>
                    )}
                    {showDocument.peine_amende > 0 && (
                      <p>• Amende: <span className="font-bold">{showDocument.peine_amende}$</span></p>
                    )}
                    {showDocument.sursis_mois > 0 && (
                      <p>• Sursis: <span className="font-bold">{showDocument.sursis_mois} mois</span></p>
                    )}
                    {showDocument.probation_mois > 0 && (
                      <p>• Mise à l'épreuve: <span className="font-bold">{showDocument.probation_mois} mois</span></p>
                    )}
                    {showDocument.liberte_conditionnelle && (
                      <div>
                        <p className="font-bold">• Liberté conditionnelle accordée</p>
                        {showDocument.liberte_conditionnelle_conditions && (
                          <p className="ml-4 text-sm">{showDocument.liberte_conditionnelle_conditions}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="border-t-2 border-black pt-4 mt-6">
                <p className="text-xs text-gray-600">Signature numérique: {showDocument.juge_signature}</p>
                <div className="mt-4 flex justify-between items-center">
                  <div>
                    <p className="font-bold">Fait à Los Santos</p>
                    <p>Le {new Date(showDocument.date_decision).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold border-t-2 border-black pt-2 px-8">Le Juge</p>
                    <p className="mt-2">{showDocument.juge_nom}</p>
                  </div>
                </div>
              </div>

              {showDocument.verrouille && (
                <div className="bg-red-100 border-2 border-red-500 p-3 text-center">
                  <Lock className="w-6 h-6 mx-auto mb-2 text-red-600" />
                  <p className="font-bold text-red-600">DOCUMENT VERROUILLÉ ET ARCHIVÉ</p>
                  <p className="text-sm">Ce document a force exécutoire</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <EnergyButton variant="primary" icon={Download} onClick={() => window.print()}>
                Imprimer
              </EnergyButton>
              <EnergyButton variant="danger" icon={X} onClick={() => setShowDocument(null)}>
                Fermer
              </EnergyButton>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}