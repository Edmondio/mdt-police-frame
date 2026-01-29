import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { Mic, Plus, Search, X, CheckCircle, Link as LinkIcon, Upload, Music } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function Auditions() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({});
  const [user, setUser] = useState(null);
  const [showDeclarations, setShowDeclarations] = useState(false);
  const [newDeclaration, setNewDeclaration] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);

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

  const { data: auditions = [] } = useQuery({
    queryKey: ['auditions'],
    queryFn: () => base44.entities.Audition.list('-created_date')
  });

  const { data: dossiers = [] } = useQuery({
    queryKey: ['dossiers'],
    queryFn: () => base44.entities.DossierEnquete.list('-created_date')
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const numero = `AUD-${Date.now()}`;
      const audition = await base44.entities.Audition.create({
        ...data,
        numero,
        enqueteur_email: user?.email,
        enqueteur_nom: user?.full_name
      });

      // Si liaison avec dossier d'enquête
      if (data.dossier_enquete_id) {
        const dossier = dossiers.find(d => d.id === data.dossier_enquete_id);
        if (dossier) {
          const auditions_ids = [...(dossier.auditions_ids || []), audition.id];
          await base44.entities.DossierEnquete.update(data.dossier_enquete_id, { auditions_ids });
        }
      }

      return audition;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['auditions']);
      queryClient.invalidateQueries(['dossiers-dd']);
      queryClient.invalidateQueries(['dossiers-gnd']);
      setShowForm(false);
      setFormData({});
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Audition.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['auditions']);
      setSelected(null);
      setShowForm(false);
    }
  });

  const filtered = auditions.filter(a =>
    a.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.personne_nom?.toLowerCase().includes(searchTerm.toLowerCase())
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
      setShowDeclarations(false);
    } else {
      // Check for quick creation
      const quickData = sessionStorage.getItem('quick_audition');
      if (quickData) {
        setFormData(JSON.parse(quickData));
        sessionStorage.removeItem('quick_audition');
      } else {
        setFormData({ 
          type: 'Témoin', 
          statut: 'Programmée', 
          lieu: 'Commissariat',
          participants: [],
          declarations: []
        });
      }
      setSelected(null);
      setShowDeclarations(false);
    }
    setShowForm(true);
  };

  const addDeclaration = () => {
    if (!newDeclaration.trim()) return;
    const declaration = {
      heure: new Date().toISOString(),
      auteur: user?.full_name || 'Enquêteur',
      contenu: newDeclaration
    };
    setFormData({
      ...formData,
      declarations: [...(formData.declarations || []), declaration]
    });
    setNewDeclaration('');
  };

  const addMessage = async () => {
    if (!newMessage.trim() || !selected) return;
    const message = {
      date: new Date().toISOString(),
      auteur: user?.full_name || 'Agent',
      contenu: newMessage
    };
    const updatedMessages = [...(selected.messages || []), message];
    await updateMutation.mutateAsync({ 
      id: selected.id, 
      data: { messages: updatedMessages } 
    });
    setSelected({ ...selected, messages: updatedMessages });
    setNewMessage('');
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAudio(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, audio_url: result.file_url });
    } catch (error) {
      alert('Erreur lors de l\'upload du fichier audio');
    } finally {
      setUploadingAudio(false);
    }
  };

  const addParticipant = (role) => {
    setFormData({
      ...formData,
      participants: [...(formData.participants || []), { nom: '', role, email: '' }]
    });
  };

  const updateParticipant = (index, field, value) => {
    const newParticipants = [...(formData.participants || [])];
    newParticipants[index][field] = value;
    setFormData({ ...formData, participants: newParticipants });
  };

  const removeParticipant = (index) => {
    const newParticipants = (formData.participants || []).filter((_, i) => i !== index);
    setFormData({ ...formData, participants: newParticipants });
  };

  React.useEffect(() => {
    const quickData = sessionStorage.getItem('quick_audition');
    if (quickData) {
      openForm();
    }
  }, []);

  const columns = [
    { key: 'numero', label: 'N° Audition', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => {
      const colors = {
        'Suspect': 'bg-red-500/20 text-red-400',
        'Victime': 'bg-amber-500/20 text-amber-400',
        'Témoin': 'bg-blue-500/20 text-blue-400',
        'Expert': 'bg-purple-500/20 text-purple-400'
      };
      return <span className={`px-2 py-1 rounded-md text-xs font-bold ${colors[val]}`}>{val}</span>;
    }},
    { key: 'personne_nom', label: 'Personne' },
    { key: 'date_audition', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('fr-FR') : '-' },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const colors = {
          'Programmée': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
          'En cours': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
          'Terminée': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
          'Annulée': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
        };
        return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val]}`}>{val}</span>;
      }
    }
  ];

  // Check if user has DD access (multi-division support)
  const userDivisions = Array.isArray(user?.division_police) 
    ? user.division_police 
    : (user?.division_police ? [user.division_police] : []);
  
  const isDD = userDivisions.includes('DD') || userDivisions.includes('GND');

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">AUDITIONS</h1>
          <p className="text-slate-400">{auditions.length} auditions</p>
        </div>
        {isDD && (
          <EnergyButton variant="primary" icon={Plus} onClick={() => openForm()}>
            Programmer Audition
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

      <HolographicCard title="Liste des Auditions" icon={Mic} glowColor="cyan">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucune audition trouvée</div>
        ) : (
          <HolographicTable columns={columns} data={filtered} onRowClick={(row) => openForm(row)} />
        )}
      </HolographicCard>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <HolographicCard title={selected ? `Audition ${selected.numero}` : 'Nouvelle Audition'} icon={Mic} glowColor="cyan">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type *</Label>
                    <Select value={formData.type || 'Témoin'} onValueChange={(val) => setFormData({...formData, type: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Suspect">Suspect</SelectItem>
                        <SelectItem value="Victime">Victime</SelectItem>
                        <SelectItem value="Témoin">Témoin</SelectItem>
                        <SelectItem value="Expert">Expert</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Nom de la Personne *</Label>
                    <Input
                      value={formData.personne_nom || ''}
                      onChange={(e) => setFormData({...formData, personne_nom: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label>Date et Heure</Label>
                    <Input
                      type="datetime-local"
                      value={formData.date_audition?.slice(0, 16) || ''}
                      onChange={(e) => setFormData({...formData, date_audition: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Lieu</Label>
                    <Input
                      value={formData.lieu || 'Commissariat'}
                      onChange={(e) => setFormData({...formData, lieu: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>
                  <div>
                    <Label>Statut</Label>
                    <Select value={formData.statut || 'Programmée'} onValueChange={(val) => setFormData({...formData, statut: val})}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-600/50 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Programmée">Programmée</SelectItem>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Terminée">Terminée</SelectItem>
                        <SelectItem value="Annulée">Annulée</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Durée (minutes)</Label>
                    <Input
                      type="number"
                      value={formData.duree_minutes || ''}
                      onChange={(e) => setFormData({...formData, duree_minutes: parseInt(e.target.value)})}
                      className="bg-slate-800/50 border-slate-600/50 text-white"
                    />
                  </div>

                  {/* Participants */}
                  <div className="col-span-2">
                    <div className="flex justify-between items-center mb-2">
                      <Label>Participants</Label>
                      <div className="flex gap-2">
                        <EnergyButton type="button" size="sm" onClick={() => addParticipant('Avocat')}>+ Avocat</EnergyButton>
                        <EnergyButton type="button" size="sm" onClick={() => addParticipant('Policier')}>+ Policier</EnergyButton>
                        <EnergyButton type="button" size="sm" onClick={() => addParticipant('Témoin')}>+ Témoin</EnergyButton>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {(formData.participants || []).map((p, idx) => (
                        <div key={idx} className="flex gap-2 items-center bg-slate-800/30 p-2 rounded">
                          <Input
                            placeholder="Nom"
                            value={p.nom}
                            onChange={(e) => updateParticipant(idx, 'nom', e.target.value)}
                            className="bg-slate-800/50 border-slate-600/50 text-white text-sm"
                          />
                          <span className="text-xs text-slate-400 whitespace-nowrap">{p.role}</span>
                          <button type="button" onClick={() => removeParticipant(idx)} className="text-red-400 hover:text-red-300">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      {(!formData.participants || formData.participants.length === 0) && (
                        <p className="text-sm text-slate-400 text-center py-2">Aucun participant ajouté</p>
                      )}
                    </div>
                  </div>
                  {(userDivisions.includes('GND') || userDivisions.includes('DD')) && (
                    <div className="col-span-2 p-4 rounded-lg bg-cyan-500/5 border border-cyan-500/20">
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
                          {dossiers.filter(d => userDivisions.includes(d.assigned_to_panel)).map(d => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.numero} - {d.titre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-slate-500 mt-2">
                        Cette audition sera automatiquement ajoutée au dossier d'enquête sélectionné
                      </p>
                    </div>
                  )}
                  {/* Déclarations horodatées */}
                  <div className="col-span-2">
                    <Label>Déclarations / Témoignages</Label>
                    <div className="bg-slate-800/30 rounded-lg p-3 max-h-60 overflow-y-auto space-y-2 mb-2">
                      {(formData.declarations || []).map((decl, idx) => (
                        <div key={idx} className="bg-slate-700/50 p-2 rounded text-xs">
                          <p className="text-cyan-400 font-bold mb-1">
                            {new Date(decl.heure).toLocaleTimeString('fr-FR')} - {decl.auteur}
                          </p>
                          <p className="text-slate-300">{decl.contenu}</p>
                        </div>
                      ))}
                      {(!formData.declarations || formData.declarations.length === 0) && (
                        <p className="text-sm text-slate-400 text-center py-2">Aucune déclaration enregistrée</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Ajouter une déclaration..."
                        value={newDeclaration}
                        onChange={(e) => setNewDeclaration(e.target.value)}
                        className="bg-slate-800/50 border-slate-600/50 text-white"
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addDeclaration())}
                      />
                      <EnergyButton type="button" onClick={addDeclaration}>Ajouter</EnergyButton>
                    </div>
                  </div>

                  {/* Enregistrement Audio MP3 */}
                  <div className="col-span-2 p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                    <Label className="flex items-center gap-2 mb-3">
                      <Music className="w-4 h-4 text-purple-400" />
                      Enregistrement Audio
                    </Label>
                    {formData.audio_url ? (
                      <div className="space-y-2">
                        <audio controls className="w-full">
                          <source src={formData.audio_url} type="audio/mpeg" />
                          Votre navigateur ne supporte pas l'audio.
                        </audio>
                        <EnergyButton 
                          type="button" 
                          variant="danger" 
                          size="sm"
                          onClick={() => setFormData({ ...formData, audio_url: '' })}
                        >
                          Supprimer l'audio
                        </EnergyButton>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="file"
                          id="audio-upload"
                          accept="audio/*,.mp3"
                          onChange={handleAudioUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => document.getElementById('audio-upload').click()}
                          disabled={uploadingAudio}
                          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-violet-700 hover:from-purple-500 hover:to-violet-600 text-white rounded-lg font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                        >
                          <Upload className="w-4 h-4" />
                          {uploadingAudio ? 'Upload en cours...' : 'Uploader fichier audio (MP3)'}
                        </button>
                        <p className="text-xs text-slate-500 mt-2">
                          Format: MP3, WAV, OGG (Max 50MB)
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="col-span-2">
                    <Label>Procès-verbal complet</Label>
                    <Textarea
                      value={formData.proces_verbal || ''}
                      onChange={(e) => setFormData({...formData, proces_verbal: e.target.value})}
                      className="bg-slate-800/50 border-slate-600/50 text-white h-32"
                      placeholder="Compte rendu complet de l'audition..."
                    />
                  </div>

                  {/* Messages privés */}
                  {selected && (
                    <div className="col-span-2 border-t border-cyan-500/20 pt-4">
                      <Label className="text-cyan-400 mb-2">💬 Messages Privés</Label>
                      <div className="bg-slate-800/30 rounded-lg p-3 max-h-60 overflow-y-auto space-y-2 mb-2">
                        {(selected.messages || []).map((msg, idx) => (
                          <div key={idx} className="bg-slate-700/50 p-3 rounded">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-cyan-400 font-bold text-xs">{msg.auteur}</span>
                              <span className="text-slate-500 text-xs">{new Date(msg.date).toLocaleString('fr-FR')}</span>
                            </div>
                            <p className="text-slate-300 text-sm">{msg.contenu}</p>
                          </div>
                        ))}
                        {(!selected.messages || selected.messages.length === 0) && (
                          <p className="text-sm text-slate-400 text-center py-2">Aucun message</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Écrire un message privé..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          className="bg-slate-800/50 border-slate-600/50 text-white"
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addMessage())}
                        />
                        <EnergyButton type="button" onClick={addMessage} variant="primary">Envoyer</EnergyButton>
                      </div>
                    </div>
                  )}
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