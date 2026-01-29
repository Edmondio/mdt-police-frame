import React from 'react';
import { motion } from 'framer-motion';

export default function StatusBadge({ status, pulse = true }) {
  const statusConfig = {
    'disponible': { color: 'emerald', label: 'DISPONIBLE' },
    'en_service': { color: 'cyan', label: 'EN SERVICE' },
    'en_patrouille': { color: 'blue', label: 'EN PATROUILLE' },
    'en_intervention': { color: 'amber', label: 'EN INTERVENTION' },
    'urgence': { color: 'red', label: 'URGENCE' },
    'hors_service': { color: 'slate', label: 'HORS SERVICE' },
    'pause': { color: 'purple', label: 'PAUSE' },
    'occupé': { color: 'orange', label: 'OCCUPÉ' },
    'code_3': { color: 'red', label: 'CODE 3' },
    'code_2': { color: 'amber', label: 'CODE 2' },
    'code_1': { color: 'green', label: 'CODE 1' }
  };

  const config = statusConfig[status] || { color: 'slate', label: status?.toUpperCase() || 'INCONNU' };

  const colorClasses = {
    emerald: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
    cyan: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400',
    blue: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    amber: 'bg-amber-500/20 border-amber-500/50 text-amber-400',
    red: 'bg-red-500/20 border-red-500/50 text-red-400',
    slate: 'bg-slate-500/20 border-slate-500/50 text-slate-400',
    purple: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
    orange: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
    green: 'bg-green-500/20 border-green-500/50 text-green-400'
  };

  const pulseColors = {
    emerald: 'bg-emerald-400',
    cyan: 'bg-cyan-400',
    blue: 'bg-blue-400',
    amber: 'bg-amber-400',
    red: 'bg-red-400',
    slate: 'bg-slate-400',
    purple: 'bg-purple-400',
    orange: 'bg-orange-400',
    green: 'bg-green-400'
  };

  return (
    <div className={`
      inline-flex items-center gap-2 px-3 py-1 rounded-full
      border ${colorClasses[config.color]}
      text-xs font-bold uppercase tracking-wider
    `}>
      {pulse && (
        <motion.div
          className={`w-2 h-2 rounded-full ${pulseColors[config.color]}`}
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
      {config.label}
    </div>
  );
}