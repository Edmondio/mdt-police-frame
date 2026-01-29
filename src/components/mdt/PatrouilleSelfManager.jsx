import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Edit2, Save, X } from 'lucide-react';
import EnergyButton from './EnergyButton';

export default function PatrouilleSelfManager({ patrouille, onUpdate }) {
  const [editMode, setEditMode] = React.useState(false);
  const [formData, setFormData] = React.useState({
    position_actuelle: patrouille?.position_actuelle || '',
    secteur: patrouille?.secteur || ''
  });

  const handleSave = () => {
    onUpdate(formData);
    setEditMode(false);
  };

  if (!patrouille) {
    return (
      <div className="p-6 bg-slate-800/30 rounded-lg border border-slate-700/50">
        <p className="text-slate-400 text-sm text-center">Aucune patrouille active</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-xl border border-cyan-500/20"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Navigation className="w-5 h-5 text-cyan-400" />
          Ma Patrouille
        </h3>
        {!editMode && (
          <EnergyButton
            variant="primary"
            size="sm"
            icon={Edit2}
            onClick={() => setEditMode(true)}
          >
            Modifier
          </EnergyButton>
        )}
      </div>

      {!editMode ? (
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg">
            <MapPin className="w-5 h-5 text-cyan-400 mt-0.5" />
            <div>
              <p className="text-xs text-slate-400 uppercase font-bold">Position</p>
              <p className="text-white font-medium">{patrouille.position_actuelle || 'Non définie'}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg">
            <Navigation className="w-5 h-5 text-cyan-400 mt-0.5" />
            <div>
              <p className="text-xs text-slate-400 uppercase font-bold">Secteur</p>
              <p className="text-white font-medium">{patrouille.secteur || 'Non assigné'}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 uppercase font-bold mb-2">
              Position actuelle
            </label>
            <input
              type="text"
              value={formData.position_actuelle}
              onChange={(e) => setFormData({ ...formData, position_actuelle: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900/50 border border-cyan-500/30 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              placeholder="Ex: Avenue Vinewood, près du parc"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 uppercase font-bold mb-2">
              Secteur
            </label>
            <input
              type="text"
              value={formData.secteur}
              onChange={(e) => setFormData({ ...formData, secteur: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900/50 border border-cyan-500/30 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              placeholder="Ex: Downtown, Vinewood Hills"
            />
          </div>
          <div className="flex gap-2">
            <EnergyButton
              variant="success"
              size="sm"
              icon={Save}
              onClick={handleSave}
            >
              Enregistrer
            </EnergyButton>
            <EnergyButton
              variant="danger"
              size="sm"
              icon={X}
              onClick={() => {
                setEditMode(false);
                setFormData({
                  position_actuelle: patrouille?.position_actuelle || '',
                  secteur: patrouille?.secteur || ''
                });
              }}
            >
              Annuler
            </EnergyButton>
          </div>
        </div>
      )}
    </motion.div>
  );
}