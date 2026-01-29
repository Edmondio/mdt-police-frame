import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, Image as ImageIcon, Loader, ZoomIn, Eye } from 'lucide-react';
import EnergyButton from './EnergyButton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function PhotoUploader({ photos = [], onChange, onPhotosUpdate, maxPhotos = 10 }) {
  const [uploading, setUploading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    if (photos.length + files.length > maxPhotos) {
      alert(`Maximum ${maxPhotos} photos autorisées`);
      return;
    }

    setUploading(true);

    try {
      // Get user info once before the loop
      const compteId = sessionStorage.getItem('mdt_user_compte_id');
      let uploaderName = 'Utilisateur';
      
      if (compteId) {
        try {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            uploaderName = `${compte.prenom} ${compte.nom}`;
          }
        } catch (err) {
          console.error('Error loading user:', err);
        }
      }

      const uploadedPhotos = [];

      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        uploadedPhotos.push({
          url: file_url,
          description: '',
          uploaded_at: new Date().toISOString(),
          uploaded_by: uploaderName
        });
      }

      const newPhotos = [...photos, ...uploadedPhotos];
      
      // Appeler onChange ET onPhotosUpdate pour garantir la sauvegarde
      if (onChange) onChange(newPhotos);
      if (onPhotosUpdate) onPhotosUpdate(newPhotos);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Erreur lors de l\'upload des photos');
    } finally {
      setUploading(false);
    }
  };

  const updateDescription = (index, description) => {
    const updated = [...photos];
    updated[index] = { ...updated[index], description };
    if (onChange) onChange(updated);
    if (onPhotosUpdate) onPhotosUpdate(updated);
  };

  const removePhoto = (index) => {
    const filtered = photos.filter((_, i) => i !== index);
    if (onChange) onChange(filtered);
    if (onPhotosUpdate) onPhotosUpdate(filtered);
  };

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      <div className="flex items-center gap-3">
        <label className="cursor-pointer">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            disabled={uploading || photos.length >= maxPhotos}
          />
          <div className={`
            flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-dashed
            transition-all duration-300
            ${uploading || photos.length >= maxPhotos 
              ? 'border-slate-600 bg-slate-800/30 opacity-50 cursor-not-allowed' 
              : 'border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 hover:border-cyan-500'}
          `}>
            {uploading ? (
              <>
                <Loader className="w-5 h-5 text-cyan-400 animate-spin" />
                <span className="text-sm font-bold text-cyan-400">Upload en cours...</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5 text-cyan-400" />
                <span className="text-sm font-bold text-cyan-400">
                  Ajouter des photos ({photos.length}/{maxPhotos})
                </span>
              </>
            )}
          </div>
        </label>
      </div>

      {/* Photos Grid */}
      <AnimatePresence>
        {photos.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3"
          >
            {photos.map((photo, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="relative p-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
              >
                <div className="flex gap-3">
                  {/* Thumbnail */}
                  <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-slate-900/50 border border-cyan-500/30 group">
                    <img
                      src={photo.url}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => setSelectedPhoto(photo)}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <Eye className="w-6 h-6 text-white" />
                    </button>
                  </div>

                  {/* Info */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        Uploadée le {new Date(photo.uploaded_at).toLocaleString('fr-FR')}
                        {photo.uploaded_by && ` par ${photo.uploaded_by}`}
                      </span>
                      <button
                        onClick={() => removePhoto(index)}
                        className="p-1 rounded hover:bg-red-500/20 transition-colors"
                      >
                        <X className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                    <Textarea
                      value={photo.description}
                      onChange={(e) => updateDescription(index, e.target.value)}
                      placeholder="Description de la photo..."
                      className="bg-slate-900/50 border-slate-600/50 text-white h-16 text-sm"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {photos.length === 0 && (
        <div className="text-center py-8 rounded-lg border-2 border-dashed border-slate-700/50">
          <ImageIcon className="w-12 h-12 mx-auto mb-2 text-slate-600" />
          <p className="text-sm text-slate-500">Aucune photo ajoutée</p>
        </div>
      )}

      {/* Photo Viewer Modal */}
      {selectedPhoto && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh]"
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute -top-12 right-0 p-2 rounded-lg bg-slate-800/50 hover:bg-slate-700 transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>
            <img
              src={selectedPhoto.url}
              alt="Photo agrandie"
              className="max-w-full max-h-[90vh] rounded-lg shadow-2xl"
            />
            {selectedPhoto.description && (
              <div className="mt-4 p-3 rounded-lg bg-slate-800/80 backdrop-blur">
                <p className="text-white">{selectedPhoto.description}</p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}