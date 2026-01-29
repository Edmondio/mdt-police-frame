import React from 'react';
import { motion } from 'framer-motion';
import { Radio, MapPin, Users, Car } from 'lucide-react';

export default function UniteCard({ unite, onClick }) {
  const statutColors = {
    'Disponible': 'from-emerald-600 to-green-700 shadow-emerald-500/30',
    'En patrouille': 'from-cyan-600 to-blue-700 shadow-cyan-500/30',
    'En intervention': 'from-amber-600 to-orange-700 shadow-amber-500/30',
    'En procédure': 'from-purple-600 to-indigo-700 shadow-purple-500/30',
    'En renfort': 'from-red-600 to-rose-700 shadow-red-500/30',
    'Hors service': 'from-slate-600 to-gray-700 shadow-slate-500/30'
  };

  const divisionColors = {
    'LSPD': 'text-cyan-400',
    'GND': 'text-amber-400',
    'DD': 'text-purple-400',
    'SWAT': 'text-red-400',
    'Autre': 'text-slate-400'
  };

  return (
    <motion.div
      whileHover={{ scale: 1.03, y: -5 }}
      onClick={onClick}
      className={`
        relative overflow-hidden rounded-xl cursor-pointer
        bg-gradient-to-br ${statutColors[unite.statut] || statutColors['Disponible']}
        p-4 shadow-2xl border border-white/10
      `}
    >
      {/* Pulse animation for active units */}
      {unite.statut !== 'Hors service' && (
        <motion.div
          className="absolute inset-0 bg-white/10"
          animate={{ opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}

      <div className="relative z-10 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-white" />
            <h3 className="text-xl font-black text-white">{unite.indicatif}</h3>
          </div>
          <span className={`px-2 py-1 rounded-md text-xs font-bold ${divisionColors[unite.division]}`}>
            {unite.division}
          </span>
        </div>

        {/* Status */}
        <div className="bg-black/20 rounded-lg p-2 text-center">
          <span className="text-white font-bold text-sm uppercase tracking-wider">
            {unite.statut}
          </span>
        </div>

        {/* Agents */}
        {unite.agents && unite.agents.length > 0 && (
          <div className="flex items-center gap-2 text-white/90 text-sm">
            <Users className="w-4 h-4" />
            <span>{unite.agents.map(a => a.nom).join(', ')}</span>
          </div>
        )}

        {/* Localisation */}
        {unite.localisation && (
          <div className="flex items-center gap-2 text-white/80 text-xs">
            <MapPin className="w-3 h-3" />
            <span>{unite.localisation}</span>
          </div>
        )}

        {/* Véhicule */}
        {unite.vehicule_plaque && (
          <div className="flex items-center gap-2 text-white/70 text-xs">
            <Car className="w-3 h-3" />
            <span className="font-mono">{unite.vehicule_plaque}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}