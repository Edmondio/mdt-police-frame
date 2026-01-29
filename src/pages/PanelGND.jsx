import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Shield, Plus, Search, X, CheckCircle, AlertCircle, FolderOpen, ArrowLeft, Send } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PhotoUploader from '../components/mdt/PhotoUploader';

export default function PanelGND() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});
  const [viewMode, setViewMode] = useState('list');
  const [user, setUser] = useState(null);
  const [newNote, setNewNote] = useState('');
  const [newMessage, setNewMessage] = useState('');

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

  const { data: dossiers = [] } = useQuery({
    queryKey: ['dossiers-gnd'],
    queryFn: async () => {
      const all = await base44.entities.DossierEnquete.list('-created_date');
      return all.filter(d => d.assigned_to_panel === 'GND');
    },
    enabled: !!user
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports'],
    queryFn: () => base44.entities.Rapport.list('-created_date'),
    enabled: !!user
  });

  const { data: plaintes = [] } = useQuery({
    queryKey: ['plaintes'],
    queryFn: () => base44.entities.Plainte.list('-created_date'),
    enabled: !!user
  });

  const { data: auditions = [] } = useQuery({
    queryKey: ['auditions'],
    queryFn: () => base44.entities.Audition.list('-created_date'),
    enabled: !!user
  });

  const { data: preuves = [] } = useQuery({
    queryKey: ['preuves-gnd'],
    queryFn: async () => {
      const all = await base44.entities.Preuve.list('-created_date');
      return all.filter(p => p.assigned_to_panel === 'GND');
    },
    enabled: !!user
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      // Check if user has creation permission
      const permissions = JSON.parse(sessionStorage.getItem('mdtUserPermissions') || '{}');
      if (!permissions.creer_dossiers_enquete && !permissions.acces_panel_enquetes) {
        throw new Error('Vous n\'avez pas la permission de créer des dossiers d\'enquête');
      }
      
      const numero = `ENQ-${Date.now()}`;
      return base44.entities.DossierEnquete.create({
        ...data,
        numero,
        assigned_to_panel: 'GND',
        date_ouverture: new Date().toISOString(),
        enqueteur_principal: user?.email,
        enqueteur_nom: user?.full_name,
        historique: [{
          date: new Date().toISOString(),
          agent: user?.full_name,
          action: 'Création',
          details: 'Dossier d\'enquête créé'
        }]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['dossiers-gnd']);
      setShowForm(false);
      setFormData({});
    },
    onError: (error) => {
      alert(error.message || 'Erreur lors de la création du dossier');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DossierEnquete.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['dossiers-gnd']);
    }
  });

  const handleAddNote = async () => {
    if (!newNote.trim() || !selected) return;
    
    const newNoteObj = {
      date: new Date().toISOString(),
      auteur: user?.full_name,
      contenu: newNote
    };
    
    const updatedNotes = [...(selected.notes_observations || []), newNoteObj];
    
    // Update UI immediately
    setSelected({ ...selected, notes_observations: updatedNotes });
    setNewNote('');
    
    // Save to database
    try {
      await base44.entities.DossierEnquete.update(selected.id, { 
        notes_observations: updatedNotes 
      });
      queryClient.invalidateQueries(['dossiers-gnd']);
    } catch (err) {
      console.error('Erreur ajout note:', err);
    }
  };

  const handlePhotosUpdate = (photos) => {
    if (!selected) return;
    updateMutation.mutate({ 
      id: selected.id, 
      data: { photos_preuves: photos }
    });
    setSelected({ ...selected, photos_preuves: photos });
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selected) return;
    
    const newMsg = {
      date: new Date().toISOString(),
      auteur: user?.full_name,
      contenu: newMessage
    };
    
    const updatedMessages = [...(selected.messages_tchat || []), newMsg];
    
    // Update UI immediately
    setSelected({ ...selected, messages_tchat: updatedMessages });
    setNewMessage('');
    
    // Save to database
    try {
      await base44.entities.DossierEnquete.update(selected.id, { 
        messages_tchat: updatedMessages 
      });
      queryClient.invalidateQueries(['dossiers-gnd']);
    } catch (err) {
      console.error('Erreur envoi message:', err);
    }
  };

  const filtered = dossiers.filter(d =>
    d.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.titre?.toLowerCase().includes(searchTerm.toLowerCase())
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
      setFormData({ statut: 'En cours', priorite: 'Moyenne' });
    }
    setShowForm(true);
  };

  const columns = [
    { key: 'numero', label: 'N° Dossier', render: (val) => <span className="font-mono text-amber-400 font-bold">{val}</span> },
    { key: 'titre', label: 'Titre' },
    { key: 'statut', label: 'Statut', render: (val) => {
      const colors = {
        'En cours': 'bg-blue-500/20 text-blue-400',
        'Suspendu': 'bg-amber-500/20 text-amber-400',
        'Transmis Procureur': 'bg-purple-500/20 text-purple-400',
        'Clos': 'bg-slate-500/20 text-slate-400'
      };
      return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
    }},
    { key: 'priorite', label: 'Priorité', render: (val) => {
      const colors = {
        'Faible': 'text-green-400',
        'Moyenne': 'text-yellow-400',
        'Élevée': 'text-orange-400',
        'Urgente': 'text-red-400'
      };
      return <span className={`font-bold ${colors[val]}`}>{val}</span>;
    }},
    { key: 'enqueteur_nom', label: 'Enquêteur' },
    { key: 'date_ouverture', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-' }
  ];

  const linkedRapports = selected ? rapports.filter(r => selected.rapports_ids?.includes(r.id) || r.dossier_enquete_id === selected.id) : [];
  const linkedPlaintes = selected ? plaintes.filter(p => selected.plaintes_ids?.includes(p.id) || p.dossier_enquete_id === selected.id) : [];
  const linkedAuditions = selected ? auditions.filter(a => selected.auditions_ids?.includes(a.id) || a.dossier_enquete_id === selected.id) : [];
  const linkedPreuves = selected ? preuves.filter(p => selected.preuves_ids?.includes(p.id) || p.dossier_enquete_id === selected.id) : [];



  // Check if user has GND access (multi-division support)
  const userDivisions = Array.isArray(user?.division_police) 
    ? user.division_police 
    : (user?.division_police ? [user.division_police] : []);
  
  const isGND = userDivisions.includes('GND');

  if (!isGND) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[80vh]">
        <HolographicCard glowColor="red">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">ACCÈS REFUSÉ</h2>
            <p className="text-slate-400">Ce panel est réservé aux membres de la division GND</p>
          </div>
        </HolographicCard>
      </div>
    );
  }

  if (viewMode === 'detail' && selected) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <EnergyButton variant="danger" icon={ArrowLeft} onClick={() => { setViewMode('list'); setSelected(null); }}>
            Retour
          </EnergyButton>
          <div>
            <h1 className="text-3xl font-black text-amber-400">{selected.numero}</h1>
            <p className="text-slate-400">{selected.titre}</p>
          </div>
        </div>

        <HolographicCard title="Avancement de l'Enquête" icon={FolderOpen} glowColor="gold">
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-400">Progression</span>
              <span className="text-amber-400 font-bold">
                {selected.statut === 'Clos' ? '100%' : 
                 selected.statut === 'Transmis Procureur' ? '90%' :
                 selected.statut === 'Suspendu' ? '50%' : '60%'}
              </span>
            </div>
            <div className="w-full bg-slate-800/50 rounded-full h-3 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full transition-all duration-500"
                style={{ 
                  width: selected.statut === 'Clos' ? '100%' : 
                         selected.statut === 'Transmis Procureur' ? '90%' :
                         selected.statut === 'Suspendu' ? '50%' : '60%'
                }}
              />
            </div>
          </div>
        </HolographicCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HolographicCard title="Informations" icon={FolderOpen} glowColor="gold">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Statut:</span>
                <Select 
                  value={selected.statut || 'En cours'} 
                  onValueChange={(val) => {
                    const updated = { ...selected, statut: val };
                    setSelected(updated);
                    updateMutation.mutate({ id: selected.id, data: { statut: val } });
                  }}
                >
                  <SelectTrigger className="w-48 bg-slate-800/50 border-slate-600/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="En cours">En cours</SelectItem>
                    <SelectItem value="Suspendu">Suspendu</SelectItem>
                    <SelectItem value="Transmis Procureur">Transmis Procureur</SelectItem>
                    <SelectItem value="Clos">Clos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Priorité:</span>
                <span className="text-white font-bold">{selected.priorite}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enquêteur:</span>
                <span className="text-white">{selected.enqueteur_nom}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date ouverture:</span>
                <span className="text-white">{selected.date_ouverture ? new Date(selected.date_ouverture).toLocaleDateString('fr-FR') : '-'}</span>
              </div>
            </div>
          </HolographicCard>

          <HolographicCard title="Description" icon={FolderOpen} glowColor="gold">
            <p className="text-slate-300 text-sm">{selected.description || 'Aucune description'}</p>
          </HolographicCard>
        </div>

        <HolographicCard title="Notes d'Enquête" icon={FolderOpen} glowColor="gold">
          <div className="space-y-4">
            <div className="flex gap-2">
              <Textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Ajouter une note..."
                className="bg-slate-800/50 border-slate-600/50 text-white flex-1"
                rows={3}
              />
              <EnergyButton variant="gold" onClick={handleAddNote} disabled={!newNote.trim()}>
                Ajouter
              </EnergyButton>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(selected.notes_observations || []).map((note, idx) => (
                <div key={idx} className="bg-slate-800/50 p-3 rounded-lg border border-amber-500/20">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-amber-400 font-bold text-sm">{note.auteur}</span>
                    <span className="text-slate-500 text-xs">{new Date(note.date).toLocaleString('fr-FR')}</span>
                  </div>
                  <p className="text-slate-300 text-sm">{note.contenu}</p>
                </div>
              ))}
              {(!selected.notes_observations || selected.notes_observations.length === 0) && (
                <div className="text-center py-4 text-slate-400 text-sm">Aucune note</div>
              )}
            </div>
          </div>
        </HolographicCard>

        <HolographicCard title="Note sur les Preuves" icon={Shield} glowColor="gold">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
            <p className="text-amber-400 font-bold mb-2">📋 Gestion des Preuves</p>
            <p className="text-slate-300 text-sm">
              Les preuves doivent être créées et gérées dans la section "Preuves" du panel enquêtes.
              Elles peuvent ensuite être rattachées à ce dossier d'enquête.
            </p>
          </div>
        </HolographicCard>

        <HolographicCard title="Tchat de l'Enquête" icon={FolderOpen} glowColor="gold">
          <div className="space-y-4">
            <div className="space-y-2 max-h-96 overflow-y-auto bg-slate-900/50 rounded-lg p-4">
              {(selected.messages_tchat || []).map((msg, idx) => (
                <motion.div 
                  key={idx} 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                  className="bg-slate-800/50 p-3 rounded-lg border border-amber-500/20"
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-amber-400 font-bold text-sm">{msg.auteur}</span>
                    <span className="text-slate-500 text-xs">{new Date(msg.date).toLocaleString('fr-FR')}</span>
                  </div>
                  <p className="text-slate-300 text-sm">{msg.contenu}</p>
                </motion.div>
              ))}
              {(!selected.messages_tchat || selected.messages_tchat.length === 0) && (
                <div className="text-center py-8 text-slate-400 text-sm">Aucun message</div>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Envoyer un message..."
                className="bg-slate-800/50 border-slate-600/50 text-white flex-1"
              />
              <EnergyButton variant="gold" icon={Send} onClick={handleSendMessage} disabled={!newMessage.trim()}>
                Envoyer
              </EnergyButton>
            </div>
          </div>
        </HolographicCard>

        <HolographicCard title={`Rapports liés (${linkedRapports.length})`} icon={FolderOpen} glowColor="cyan">
          {linkedRapports.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Aucun rapport lié</div>
          ) : (
            <div className="space-y-2">
              {linkedRapports.map(r => (
                <div key={r.id} className="bg-slate-800/50 p-3 rounded-lg border border-cyan-500/20">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-cyan-400 font-bold">{r.numero}</span>
                      <p className="text-white font-semibold">{r.titre}</p>
                      <p className="text-slate-400 text-sm">{r.type} - {r.agent_nom}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HolographicCard>

        <HolographicCard title={`Plaintes liées (${linkedPlaintes.length})`} icon={FolderOpen} glowColor="gold">
          {linkedPlaintes.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Aucune plainte liée</div>
          ) : (
            <div className="space-y-2">
              {linkedPlaintes.map(p => (
                <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-amber-500/20">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-amber-400 font-bold">{p.numero}</span>
                      <p className="text-white font-semibold">{p.type}</p>
                      <p className="text-slate-400 text-sm">Plaignant: {p.plaignant_nom}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HolographicCard>

        <HolographicCard title={`Auditions liées (${linkedAuditions.length})`} icon={FolderOpen} glowColor="purple">
          {linkedAuditions.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Aucune audition liée</div>
          ) : (
            <div className="space-y-2">
              {linkedAuditions.map(a => (
                <div key={a.id} className="bg-slate-800/50 p-3 rounded-lg border border-purple-500/20">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-purple-400 font-bold">{a.numero}</span>
                      <p className="text-white font-semibold">{a.personne_nom}</p>
                      <p className="text-slate-400 text-sm">{a.type} - {a.statut}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HolographicCard>

        <HolographicCard title={`Preuves liées (${linkedPreuves.length})`} icon={Shield} glowColor="red">
          {linkedPreuves.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Aucune preuve liée</div>
          ) : (
            <div className="space-y-2">
              {linkedPreuves.map(p => (
                <div key={p.id} className="bg-slate-800/50 p-3 rounded-lg border border-red-500/20">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-red-400 font-bold">{p.numero}</span>
                      <p className="text-white font-semibold">{p.type}</p>
                      <p className="text-slate-400 text-sm">{p.description?.substring(0, 100)}</p>
                      <p className="text-slate-500 text-xs mt-1">Statut: {p.statut}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HolographicCard>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-amber-400 mb-2">DOSSIERS D'ENQUÊTE GND</h1>
          <p className="text-slate-400">{dossiers.length} dossiers — Gang & Narcotic Division</p>
        </div>
        <EnergyButton variant="gold" icon={Plus} onClick={() => openForm()}>
          Nouveau Dossier
        </EnergyButton>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher un dossier..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-amber-500/30 text-white"
        />
      </div>

      <HolographicCard title="Dossiers d'Enquête GND" icon={Shield} glowColor="gold">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucun dossier trouvé</div>
        ) : (
          <HolographicTable 
            columns={columns} 
            data={filtered} 
            onRowClick={(row) => { setSelected(row); setViewMode('detail'); }} 
          />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <HolographicCard title={selected ? `Dossier ${selected.numero}` : 'Nouveau Dossier'} icon={FolderOpen} glowColor="gold">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label>Titre *</Label>
                    <Input
                      value={formData.titre || ''}
                      onChange={(e) => setFormData({...formData, titre: e.target.value})}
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
                  <div>
                    <Label>Priorité</Label>
                    <Select value={formData.priorite || 'Moyenne'} onValueChange={(val) => setFormData({...formData, priorite: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Faible">Faible</SelectItem>
                        <SelectItem value="Moyenne">Moyenne</SelectItem>
                        <SelectItem value="Élevée">Élevée</SelectItem>
                        <SelectItem value="Urgente">Urgente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Statut</Label>
                    <Select value={formData.statut || 'En cours'} onValueChange={(val) => setFormData({...formData, statut: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Suspendu">Suspendu</SelectItem>
                        <SelectItem value="Transmis Procureur">Transmis Procureur</SelectItem>
                        <SelectItem value="Clos">Clos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-amber-500/20">
                  <EnergyButton type="button" variant="danger" icon={X} onClick={() => { setShowForm(false); setSelected(null); }}>
                    Annuler
                  </EnergyButton>
                  <EnergyButton type="submit" variant="success" icon={CheckCircle}>
                    {selected ? 'Mettre à Jour' : 'Créer Dossier'}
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