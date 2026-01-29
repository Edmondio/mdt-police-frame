import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { UserPlus, Mail, User, Hash, Shield, Building, CheckCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import EnergyButton from '../components/mdt/EnergyButton';
import MultiDivisionSelector from '../components/mdt/MultiDivisionSelector';
import { Camera } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

export default function Inscription({ onBackToLogin }) {
  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    matricule: '',
    pole: 'POLICE',
    grade_police: '',
    division_police: [],
    photo_profil_url: ''
  });
  const [success, setSuccess] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => base44.entities.DivisionTemplate.list()
  });

  const { data: grades = [] } = useQuery({
    queryKey: ['grades'],
    queryFn: () => base44.entities.GradeTemplate.list()
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Generate email
      const email = `${formData.prenom.toLowerCase().replace(/\s/g, '')}.${formData.nom.toLowerCase().replace(/\s/g, '')}@lspd.local`;
      
      // Generate access code
      const codeAcces = Math.random().toString(36).substring(2, 10).toUpperCase();

      // Create demande
      await base44.entities.DemandeCompte.create({
        prenom: formData.prenom,
        nom: formData.nom,
        matricule: formData.matricule,
        email_genere: email,
        pole: formData.pole,
        grade_police: formData.pole === 'POLICE' ? formData.grade_police : undefined,
        division_police: formData.pole === 'POLICE' && formData.division_police.length > 0 ? formData.division_police : undefined,
        photo_profil_url: formData.photo_profil_url,
        code_acces_mdt: codeAcces,
        statut: 'En attente'
      });

      setGeneratedCode(codeAcces);
      setSuccess(true);
    } catch (err) {
      console.error('Erreur inscription:', err);
      alert('Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-slate-900/80 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-8 text-center"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-500/20 mb-6">
            <CheckCircle className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-black text-white mb-4">DEMANDE ENREGISTRÉE</h2>
          <p className="text-slate-300 mb-6">
            Votre demande de compte a été soumise avec succès.
          </p>
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4 mb-6">
            <p className="text-sm text-slate-400 mb-2">Votre code d'accès temporaire :</p>
            <p className="text-2xl font-mono font-bold text-cyan-400">{generatedCode}</p>
            <p className="text-xs text-slate-500 mt-2">⚠️ Notez-le bien, vous en aurez besoin après validation</p>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-6">
            <p className="text-sm text-amber-400">
              En attente de validation par un administrateur.
              <br />
              Vous pourrez vous connecter une fois votre compte validé.
            </p>
          </div>
          <EnergyButton variant="primary" onClick={() => window.location.reload()}>
            Nouvelle Demande
          </EnergyButton>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-2xl"
      >
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-flex items-center justify-center w-24 h-24 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 mb-6 shadow-2xl shadow-cyan-500/50"
          >
            <UserPlus className="w-12 h-12 text-white" />
          </motion.div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight">
            INSCRIPTION MDT
          </h1>
          <p className="text-slate-400">Demande de création de compte</p>
        </div>

        {/* Form Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/20 p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Photo Upload */}
            <div className="flex justify-center">
              <div className="relative">
                {formData.photo_profil_url ? (
                  <img 
                    src={formData.photo_profil_url} 
                    alt="Profile" 
                    className="w-32 h-32 rounded-xl object-cover border-4 border-cyan-500/30"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                    <User className="w-16 h-16 text-white" />
                  </div>
                )}
                <label className="absolute bottom-0 right-0 p-2 rounded-full bg-cyan-500 hover:bg-cyan-600 cursor-pointer transition-colors">
                  <Camera className="w-5 h-5 text-white" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploading(true);
                      try {
                        const { file_url } = await base44.integrations.Core.UploadFile({ file });
                        setFormData({...formData, photo_profil_url: file_url});
                      } catch (err) {
                        alert('Erreur lors de l\'upload');
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
                {uploading && (
                  <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="prenom" className="flex items-center gap-2 text-slate-300 mb-2">
                  <User className="w-4 h-4 text-cyan-400" />
                  Prénom *
                </Label>
                <Input
                  id="prenom"
                  value={formData.prenom}
                  onChange={(e) => setFormData({...formData, prenom: e.target.value})}
                  className="h-12 bg-slate-800/50 border-slate-600/50 text-white"
                  required
                />
              </div>

              <div>
                <Label htmlFor="nom" className="flex items-center gap-2 text-slate-300 mb-2">
                  <User className="w-4 h-4 text-cyan-400" />
                  Nom *
                </Label>
                <Input
                  id="nom"
                  value={formData.nom}
                  onChange={(e) => setFormData({...formData, nom: e.target.value})}
                  className="h-12 bg-slate-800/50 border-slate-600/50 text-white"
                  required
                />
              </div>

              <div>
                <Label htmlFor="matricule" className="flex items-center gap-2 text-slate-300 mb-2">
                  <Hash className="w-4 h-4 text-cyan-400" />
                  Matricule *
                </Label>
                <Input
                  id="matricule"
                  value={formData.matricule}
                  onChange={(e) => setFormData({...formData, matricule: e.target.value})}
                  className="h-12 bg-slate-800/50 border-slate-600/50 text-white"
                  required
                />
              </div>

              <div>
                <Label className="flex items-center gap-2 text-slate-300 mb-2">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  Pôle *
                </Label>
                <Select value={formData.pole} onValueChange={(val) => setFormData({...formData, pole: val})}>
                  <SelectTrigger className="h-12 bg-slate-800/50 border-slate-600/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="POLICE">POLICE</SelectItem>
                    <SelectItem value="AVOCAT">AVOCAT</SelectItem>
                    <SelectItem value="PROCUREUR">PROCUREUR</SelectItem>
                    <SelectItem value="JUGE">JUGE</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Grade & Divisions - Only for POLICE */}
            {formData.pole === 'POLICE' && (
              <>
                <div>
                  <Label className="flex items-center gap-2 text-slate-300 mb-2">
                    <Shield className="w-4 h-4 text-cyan-400" />
                    Grade *
                  </Label>
                  <Select value={formData.grade_police} onValueChange={(val) => setFormData({...formData, grade_police: val})}>
                    <SelectTrigger className="h-12 bg-slate-800/50 border-slate-600/50 text-white">
                      <SelectValue placeholder="Sélectionner un grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades.filter(g => g.pole === 'POLICE').map(g => (
                        <SelectItem key={g.id} value={g.nom_grade}>{g.nom_grade}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="flex items-center gap-2 text-slate-300 mb-2">
                    <Building className="w-4 h-4 text-cyan-400" />
                    Divisions
                  </Label>
                  <MultiDivisionSelector
                    selectedDivisions={formData.division_police}
                    onChange={(divisions) => setFormData({...formData, division_police: divisions})}
                    availableDivisions={divisions}
                  />
                </div>
              </>
            )}

            {/* Email Preview */}
            <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="w-4 h-4 text-cyan-400" />
                <p className="text-sm font-bold text-cyan-400">Email généré automatiquement</p>
              </div>
              <p className="text-white font-mono">
                {formData.prenom && formData.nom 
                  ? `${formData.prenom.toLowerCase().replace(/\s/g, '')}.${formData.nom.toLowerCase().replace(/\s/g, '')}@lspd.local`
                  : 'prenom.nom@lspd.local'
                }
              </p>
            </div>

            {/* Submit */}
            <EnergyButton
              type="submit"
              variant="primary"
              icon={UserPlus}
              disabled={loading}
              className="w-full h-12"
            >
              {loading ? 'Traitement...' : 'Soumettre ma Demande'}
            </EnergyButton>

            {/* Info */}
            <div className="text-center pt-4 border-t border-slate-700/50">
              <p className="text-xs text-slate-500 mb-3">
                Votre demande sera examinée par un administrateur
                <br />
                Un code d'accès vous sera communiqué après validation
              </p>
              <button
                type="button"
                onClick={onBackToLogin}
                className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors underline"
              >
                Déjà un compte ? Se connecter
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}