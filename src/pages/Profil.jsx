import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import EnergyButton from '../components/mdt/EnergyButton';
import { User, Upload, Phone, Mail, Save, Camera } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function Profil() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    telephone: '',
    photo_url: ''
  });
  const [uploading, setUploading] = useState(false);

  // Récupérer l'ID du compte depuis sessionStorage
  const compteId = sessionStorage.getItem('mdt_user_compte_id');
  
  console.log('🔍 Profil Debug:', {
    compteId,
    allSessionStorage: Object.keys(sessionStorage).reduce((acc, key) => {
      acc[key] = sessionStorage.getItem(key);
      return acc;
    }, {})
  });

  const { data: compte, isLoading, error } = useQuery({
    queryKey: ['user-profile', compteId],
    queryFn: async () => {
      if (!compteId) throw new Error('Non connecté');
      const demandes = await base44.entities.DemandeCompte.list();
      const user = demandes.find(d => d.id === compteId);
      if (!user) throw new Error('Compte non trouvé');
      return user;
    },
    enabled: !!compteId,
    staleTime: 30000,
    refetchOnWindowFocus: false
  });

  useEffect(() => {
    if (compte) {
      setFormData({
        telephone: compte.telephone || '',
        photo_url: compte.photo_url || ''
      });
    }
  }, [compte]);

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.DemandeCompte.update(compte.id, data),
    onSuccess: async (updatedCompte) => {
      // Mettre à jour sessionStorage avec les données retournées
      sessionStorage.setItem('mdtUser', JSON.stringify(updatedCompte));
      
      // Invalider et recharger les queries
      await queryClient.invalidateQueries(['user-profile', compteId]);
      await queryClient.refetchQueries(['user-profile', compteId]);
      
      alert('Profil mis à jour avec succès!');
    }
  });

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      const newPhotoUrl = result.file_url;
      
      // Sauvegarder automatiquement la photo
      const updated = await base44.entities.DemandeCompte.update(compte.id, { photo_url: newPhotoUrl });
      
      // Mettre à jour sessionStorage
      sessionStorage.setItem('mdtUser', JSON.stringify(updated));
      
      // Invalider les queries pour forcer le rechargement
      await queryClient.invalidateQueries(['user-profile', compteId]);
      await queryClient.refetchQueries(['user-profile', compteId]);
      
      alert('Photo mise à jour avec succès!');
    } catch (error) {
      console.error('Erreur upload photo:', error);
      alert('Erreur lors du téléchargement de la photo');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-slate-400">Chargement...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-400">Erreur: {error.message}</p>
        </div>
      </div>
    );
  }

  if (!compteId) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-400">Session expirée. Veuillez vous reconnecter.</p>
          <p className="text-slate-500 text-xs mt-2">compteId: {compteId || 'null'}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-cyan-600 text-white rounded-lg"
          >
            Recharger
          </button>
        </div>
      </div>
    );
  }

  if (!compte) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-slate-400">Aucune donnée disponible</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-cyan-400 mb-2">MON PROFIL</h1>
        <p className="text-slate-400">Personnalisez votre compte MDT</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Carte d'information */}
        <HolographicCard title="Informations" icon={User} glowColor="cyan">
          <div className="space-y-3">
            <div>
              <p className="text-slate-500 text-xs uppercase">Nom complet</p>
              <p className="text-white font-bold">{compte.prenom} {compte.nom}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase">Matricule</p>
              <p className="text-cyan-400 font-mono">#{compte.matricule}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase">Pôle</p>
              <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                compte.pole === 'POLICE' ? 'bg-blue-500/20 text-blue-400' :
                compte.pole === 'AVOCAT' ? 'bg-purple-500/20 text-purple-400' :
                compte.pole === 'PROCUREUR' ? 'bg-amber-500/20 text-amber-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                {compte.pole}
              </span>
            </div>
            {compte.grade_police && (
              <div>
                <p className="text-slate-500 text-xs uppercase">Grade</p>
                <p className="text-white">{compte.grade_police}</p>
              </div>
            )}
            {compte.division_police && (
              <div>
                <p className="text-slate-500 text-xs uppercase">Division</p>
                <p className="text-white">
                  {Array.isArray(compte.division_police) 
                    ? compte.division_police.join(', ') 
                    : compte.division_police}
                </p>
              </div>
            )}
            <div>
              <p className="text-slate-500 text-xs uppercase">Email</p>
              <p className="text-slate-300 text-sm break-all">{compte.email_genere}</p>
            </div>
          </div>
        </HolographicCard>

        {/* Formulaire de modification */}
        <div className="lg:col-span-2">
          <HolographicCard title="Personnalisation" icon={Camera} glowColor="purple">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Photo de profil */}
              <div>
                <label className="text-slate-400 text-sm font-bold mb-3 block">
                  Photo de profil
                </label>
                <div className="flex items-start gap-4">
                  <div className="w-32 h-32 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex-shrink-0 overflow-hidden">
                    {formData.photo_url ? (
                      <img 
                        src={formData.photo_url} 
                        alt="Profil" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold">
                        {compte.prenom?.charAt(0)}{compte.nom?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      id="photo-upload"
                      disabled={uploading}
                    />
                    <label htmlFor="photo-upload">
                      <div className={`
                        px-4 py-3 rounded-lg border-2 border-dashed 
                        ${uploading ? 'border-slate-600 bg-slate-800/50' : 'border-cyan-500/30 bg-slate-800/30 hover:border-cyan-500/50 cursor-pointer'}
                        transition-all text-center
                      `}>
                        <Upload className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                        <p className="text-white text-sm font-bold">
                          {uploading ? 'Téléchargement...' : 'Cliquez pour choisir une photo'}
                        </p>
                        <p className="text-slate-500 text-xs mt-1">JPG, PNG, max 5MB</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Numéro de téléphone */}
              <div>
                <label className="text-slate-400 text-sm font-bold mb-3 block flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Numéro de téléphone
                </label>
                <Input
                  type="tel"
                  placeholder="555-0123"
                  value={formData.telephone}
                  onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                  className="bg-slate-800/50 border-cyan-500/30 text-white h-12"
                />
              </div>

              {/* Bouton de sauvegarde */}
              <div className="flex justify-end">
                <EnergyButton
                  type="submit"
                  variant="success"
                  size="lg"
                  icon={Save}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? 'Enregistrement...' : 'Enregistrer les modifications'}
                </EnergyButton>
              </div>
            </form>
          </HolographicCard>
        </div>
      </div>
    </div>
  );
}