import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { Shield, Lock, Mail, AlertCircle, Loader } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import EnergyButton from './EnergyButton';

export default function MDTLogin({ onLoginSuccess, onShowInscription }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Check if email ends with @lspd.local
      if (!email.endsWith('@lspd.local')) {
        setError('Email MDT invalide. Doit se terminer par @lspd.local');
        setLoading(false);
        return;
      }

      // Find account in demandes
      const demandes = await base44.entities.DemandeCompte.list();
      const compte = demandes.find(d => d.email_genere === email);

      if (!compte) {
        setAttempts(prev => prev + 1);
        await base44.entities.Log.create({
          type_action: 'Consultation',
          entite_cible: 'MDT',
          id_cible: email,
          details: `Tentative de connexion MDT échouée - Compte inexistant`,
          agent_nom: email,
          agent_email: email,
          date_action: new Date().toISOString()
        });
        setError('Compte non trouvé');
        setLoading(false);
        return;
      }

      // Check if account is validated
      if (compte.statut !== 'Validé') {
        setError(`Compte ${compte.statut.toLowerCase()}. Contactez un administrateur.`);
        setLoading(false);
        return;
      }

      // Check if code matches
      if (compte.code_acces_mdt !== code) {
        setAttempts(prev => prev + 1);
        await base44.entities.Log.create({
          type_action: 'Consultation',
          entite_cible: 'MDT',
          id_cible: compte.id,
          details: `Tentative de connexion MDT échouée - Code incorrect (tentative ${attempts + 1})`,
          agent_nom: `${compte.prenom} ${compte.nom}`,
          agent_email: compte.email_genere,
          date_action: new Date().toISOString()
        });
        
        if (attempts >= 2) {
          setError('Trop de tentatives échouées. Contactez un administrateur.');
        } else {
          setError(`Code d'accès incorrect (${attempts + 1}/3 tentatives)`);
        }
        setLoading(false);
        return;
      }

      // Successful login
      await base44.entities.Log.create({
        type_action: 'Consultation',
        entite_cible: 'MDT',
        id_cible: compte.id,
        details: 'Connexion MDT réussie',
        agent_nom: `${compte.prenom} ${compte.nom}`,
        agent_email: compte.email_genere,
        date_action: new Date().toISOString()
      });

      // Store login state with account info
      sessionStorage.setItem('mdt_logged_in', 'true');
      sessionStorage.setItem('mdt_user_compte_id', compte.id);
      sessionStorage.setItem('mdt_login_time', new Date().toISOString());
      // Store permissions for easy access
      sessionStorage.setItem('mdtUserPermissions', JSON.stringify(compte.permissions || {}));

      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      console.error('Login error:', err);
      setError('Erreur de connexion. Vérifiez vos identifiants.');
    } finally {
      setLoading(false);
    }
  };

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
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-flex items-center justify-center w-32 h-32 mb-6"
          >
            <motion.img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f605a1d62a0b80de96bb2/12aaee6f2_Hg0h0Ux.png"
              alt="LSPD Logo"
              className="w-full h-full object-contain drop-shadow-2xl"
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            />
          </motion.div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight">
            MDT ACCESS
          </h1>
          <p className="text-slate-400">Mobile Data Terminal</p>
        </div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/20 p-8"
        >
          {/* Scan line effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <motion.div
              className="absolute w-full h-1 bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent"
              animate={{ y: ["-100%", "400%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
            {/* Email */}
            <div>
              <Label htmlFor="email" className="flex items-center gap-2 text-slate-300 mb-2">
                <Mail className="w-4 h-4 text-cyan-400" />
                Email MDT
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@lspd.local"
                className="h-12 bg-slate-800/50 border-slate-600/50 text-white placeholder-slate-500 focus:border-cyan-500/50"
                required
                autoComplete="off"
              />
            </div>

            {/* Code */}
            <div>
              <Label htmlFor="code" className="flex items-center gap-2 text-slate-300 mb-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                Code d'Accès Personnel
              </Label>
              <Input
                id="code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="••••••"
                className="h-12 bg-slate-800/50 border-slate-600/50 text-white placeholder-slate-500 focus:border-cyan-500/50"
                required
                autoComplete="off"
              />
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30"
              >
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-400">{error}</p>
              </motion.div>
            )}

            {/* Submit Button */}
            <EnergyButton
              type="submit"
              variant="primary"
              icon={loading ? Loader : Shield}
              disabled={loading || attempts >= 3}
              className="w-full h-12"
            >
              {loading ? 'Vérification...' : 'Accéder au MDT'}
            </EnergyButton>

            {/* Info */}
            <div className="text-center pt-4 border-t border-slate-700/50">
              <p className="text-xs text-slate-500 mb-3">
                Système sécurisé • Connexions tracées
                <br />
                Code personnel fourni par votre supérieur
              </p>
              <button
                type="button"
                onClick={onShowInscription}
                className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors underline"
              >
                Pas encore de compte ? S'inscrire
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}