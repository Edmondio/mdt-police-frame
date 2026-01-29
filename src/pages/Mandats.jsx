import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { FileCheck, Plus, Search, X, CheckCircle, FileText, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Mandats() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});
  const [user, setUser] = useState(null);
  const [showDocument, setShowDocument] = useState(null);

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

  const { data: mandats = [] } = useQuery({
    queryKey: ['mandats'],
    queryFn: () => base44.entities.Mandat.list('-created_date')
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `MAN-${Date.now()}`;
      return base44.entities.Mandat.create({
        ...data,
        numero,
        date_demande: new Date().toISOString(),
        demandeur_police_email: user?.email,
        demandeur_police_nom: user?.full_name,
        statut: 'Demande Police'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mandats'] });
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Mandat.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mandats'] });
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = mandats.filter(m =>
    m.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.cible_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.motif?.toLowerCase().includes(searchTerm.toLowerCase())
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
      setFormData({ type: 'Arrestation', statut: 'Demande Police', validite_jours: 30 });
    }
    setShowForm(true);
  };

  const handleTransmitToProcureur = async () => {
    if (!selected) return;
    await updateMutation.mutateAsync({
      id: selected.id,
      data: {
        ...selected,
        statut: 'En attente Procureur',
        date_transmission_procureur: new Date().toISOString()
      }
    });
  };

  const handleProcureurValidation = async (accept) => {
    if (!selected) return;
    if (accept) {
      await updateMutation.mutateAsync({
        id: selected.id,
        data: {
          ...selected,
          statut: 'Transmis Juge',
          procureur_email: user?.email,
          procureur_nom: user?.full_name
        }
      });
    } else {
      const commentaire = prompt('Motif du refus:');
      if (commentaire) {
        await updateMutation.mutateAsync({
          id: selected.id,
          data: {
            ...selected,
            statut: 'Rejeté par Procureur',
            commentaire_refus: commentaire,
            procureur_email: user?.email,
            procureur_nom: user?.full_name
          }
        });
      }
    }
  };

  const handleJugeValidation = async (accept) => {
    if (!selected) return;
    if (accept) {
      await updateMutation.mutateAsync({
        id: selected.id,
        data: {
          ...selected,
          statut: 'Validé',
          date_validation: new Date().toISOString(),
          juge_email: user?.email,
          juge_nom: user?.full_name
        }
      });
    } else {
      const commentaire = prompt('Motif du refus:');
      if (commentaire) {
        await updateMutation.mutateAsync({
          id: selected.id,
          data: {
            ...selected,
            statut: 'Rejeté par Juge',
            commentaire_refus: commentaire,
            juge_email: user?.email,
            juge_nom: user?.full_name
          }
        });
      }
    }
  };

  const columns = [
    { key: 'numero', label: 'N° Mandat', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => <span className="px-2 py-1 rounded-md text-xs font-bold bg-amber-500/20 text-amber-400">{val}</span> },
    { key: 'cible_nom', label: 'Cible' },
    { key: 'demandeur_police_nom', label: 'Demandeur Police' },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Demande Police': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
          'En attente Procureur': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Transmis Juge': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
          'Validé': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Rejeté par Procureur': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Rejeté par Juge': 'bg-red-500/20 text-red-400 border-red-500/50',
          'Exécuté': 'bg-green-500/20 text-green-400 border-green-500/50',
          'Annulé': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
        };
        return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val]}`}>{val}</span>;
      }
    }
  ];

  const isJuge = user?.pole === 'JUGE';
  const isProcureur = user?.pole === 'PROCUREUR';
  
  // Check if user has DD or GND access (multi-division support)
  const userDivisions = Array.isArray(user?.division_police) 
    ? user.division_police 
    : (user?.division_police ? [user.division_police] : []);
  
  const isPoliceDD = userDivisions.includes('DD');
  const isPoliceGND = userDivisions.includes('GND');
  const hasEnquetesAccess = user?.permissions?.acces_panel_enquetes;
  
  const canCreate = isPoliceDD || isPoliceGND || hasEnquetesAccess;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">MANDATS JUDICIAIRES</h1>
          <p className="text-slate-400">{mandats.length} mandats</p>
        </div>
        {canCreate && (
          <EnergyButton variant="warning" icon={Plus} onClick={() => openForm()}>
            Demander un Mandat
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

      <HolographicCard title="Liste des Mandats" icon={FileCheck} glowColor="amber">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucun mandat trouvé</div>
        ) : (
          <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <HolographicCard title={selected ? `Mandat ${selected.numero}` : 'Nouveau Mandat'} icon={FileCheck} glowColor="amber">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type de Mandat *</Label>
                    <Select value={formData.type || 'Arrestation'} onValueChange={(val) => setFormData({...formData, type: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Perquisition">Perquisition</SelectItem>
                        <SelectItem value="Arrestation">Arrestation</SelectItem>
                        <SelectItem value="Écoute">Écoute</SelectItem>
                        <SelectItem value="Saisie">Saisie</SelectItem>
                        <SelectItem value="Autre">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Nom de la Cible *</Label>
                    <Input
                      value={formData.cible_nom || ''}
                      onChange={(e) => setFormData({...formData, cible_nom: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                      required
                    />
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
                  <div className="col-span-2">
                    <Label>Description</Label>
                    <Textarea
                      value={formData.description || ''}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-24"
                    />
                  </div>
                  {selected && (
                    <>
                      <div className="col-span-2 bg-slate-900/50 border border-cyan-500/30 rounded-lg p-4">
                        <p className="text-sm font-bold text-slate-300 mb-2">Workflow:</p>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={selected.statut === 'Demande Police' ? 'text-blue-400 font-bold' : 'text-slate-500'}>Police</span>
                          <span className="text-slate-600">→</span>
                          <span className={['En attente Procureur', 'Transmis Juge', 'Validé'].includes(selected.statut) ? 'text-amber-400 font-bold' : 'text-slate-500'}>Procureur</span>
                          <span className="text-slate-600">→</span>
                          <span className={['Transmis Juge', 'Validé'].includes(selected.statut) ? 'text-purple-400 font-bold' : 'text-slate-500'}>Juge</span>
                        </div>
                        {selected.procureur_nom && (
                          <p className="text-xs text-slate-400 mt-2">Procureur: {selected.procureur_nom}</p>
                        )}
                        {selected.juge_nom && (
                          <p className="text-xs text-slate-400">Juge: {selected.juge_nom}</p>
                        )}
                        {selected.commentaire_refus && (
                          <p className="text-xs text-red-400 mt-2 bg-red-500/10 p-2 rounded">Refus: {selected.commentaire_refus}</p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-cyan-500/20 flex-wrap">
                  <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                    Annuler
                  </EnergyButton>
                  
                  {selected && selected.statut === 'Validé' && (
                    <EnergyButton type="button" variant="warning" icon={FileText} onClick={() => setShowDocument(selected)}>
                      Voir Mandat
                    </EnergyButton>
                  )}

                  {/* Police DD/GND/Panel Enquêtes: Transmettre au Procureur */}
                  {selected && canCreate && selected.statut === 'Demande Police' && (
                    <EnergyButton type="button" variant="warning" onClick={handleTransmitToProcureur}>
                      Transmettre au Procureur
                    </EnergyButton>
                  )}

                  {/* Procureur: Valider ou Refuser */}
                  {selected && isProcureur && selected.statut === 'En attente Procureur' && (
                    <>
                      <EnergyButton type="button" variant="danger" onClick={() => handleProcureurValidation(false)}>
                        Refuser
                      </EnergyButton>
                      <EnergyButton type="button" variant="success" onClick={() => handleProcureurValidation(true)}>
                        Transmettre au Juge
                      </EnergyButton>
                    </>
                  )}

                  {/* Juge: Valider ou Refuser */}
                  {selected && isJuge && selected.statut === 'Transmis Juge' && (
                    <>
                      <EnergyButton type="button" variant="danger" onClick={() => handleJugeValidation(false)}>
                        Refuser
                      </EnergyButton>
                      <EnergyButton type="button" variant="success" onClick={() => handleJugeValidation(true)}>
                        Valider le Mandat
                      </EnergyButton>
                    </>
                  )}

                  {!selected && (
                    <EnergyButton type="submit" variant="success" icon={CheckCircle}>
                      Créer la Demande
                    </EnergyButton>
                  )}
                </div>
              </form>
            </HolographicCard>
          </motion.div>
        </div>
      )}

      {/* Document de mandat */}
      {showDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white text-black p-8 rounded-lg">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">MANDAT JUDICIAIRE</h2>
              <button onClick={() => setShowDocument(null)} className="p-2 hover:bg-gray-100 rounded">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-6 border-4 border-black p-8">
              <div className="text-center border-b-4 border-black pb-4">
                <h1 className="text-4xl font-black">RÉPUBLIQUE DE SAN ANDREAS</h1>
                <p className="text-2xl mt-2 font-bold">TRIBUNAL DE GRANDE INSTANCE</p>
                <div className="mt-6 bg-red-600 text-white py-3">
                  <p className="text-2xl font-black">MANDAT {showDocument.type.toUpperCase()}</p>
                </div>
                <p className="font-bold mt-4 text-xl">Mandat N° {showDocument.numero}</p>
              </div>

              <div className="bg-amber-50 border-2 border-amber-600 p-6">
                <p className="text-lg font-bold mb-4">NOUS, JUGE D'INSTRUCTION AU TRIBUNAL DE GRANDE INSTANCE DE LOS SANTOS</p>
                <p className="text-justify mb-4">
                  Ordonnons à tous agents de la force publique de procéder à {showDocument.type.toLowerCase() === 'arrestation' ? "l'arrestation immédiate" : "l'exécution"} de :
                </p>
                <div className="bg-white border-2 border-black p-4 text-center">
                  <p className="text-2xl font-black">{showDocument.cible_nom}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="font-bold text-lg">MOTIF :</p>
                  <p className="text-justify bg-gray-100 p-4 border-l-4 border-red-600">{showDocument.motif}</p>
                </div>

                {showDocument.description && (
                  <div>
                    <p className="font-bold text-lg">DESCRIPTION :</p>
                    <p className="text-justify bg-gray-100 p-4">{showDocument.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm border-t-2 border-black pt-4">
                  <div>
                    <p className="font-bold">Date d'émission:</p>
                    <p>{new Date(showDocument.date_demande).toLocaleString('fr-FR')}</p>
                  </div>
                  <div>
                    <p className="font-bold">Date de validation:</p>
                    <p>{showDocument.date_validation ? new Date(showDocument.date_validation).toLocaleString('fr-FR') : 'En attente'}</p>
                  </div>
                  <div>
                    <p className="font-bold">Validité:</p>
                    <p>{showDocument.validite_jours} jours</p>
                  </div>
                  <div>
                    <p className="font-bold">Type:</p>
                    <p className="font-bold text-red-600">{showDocument.type}</p>
                  </div>
                </div>
              </div>

              <div className="bg-red-50 border-2 border-red-600 p-4">
                <p className="font-bold text-center text-red-600">
                  ⚠️ CE MANDAT DOIT ÊTRE EXÉCUTÉ DANS LES PLUS BREFS DÉLAIS ⚠️
                </p>
              </div>

              <div className="border-t-4 border-black pt-6 mt-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="font-bold">Demandeur:</p>
                    <p>{showDocument.demandeur_nom}</p>
                    <p className="text-sm text-gray-600">{showDocument.demandeur_email}</p>
                  </div>
                  <div className="text-center">
                    <div className="border-t-2 border-black pt-2 px-8 mb-2">
                      <p className="font-bold">Le Juge d'Instruction</p>
                    </div>
                    <p className="mt-2">{showDocument.juge_nom || '[À compléter]'}</p>
                    <p className="text-xs mt-4 text-gray-600">Cachet et signature</p>
                  </div>
                </div>
                <div className="mt-6 text-center">
                  <p className="font-bold">Fait à Los Santos</p>
                  <p>Le {new Date(showDocument.date_validation || showDocument.date_demande).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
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