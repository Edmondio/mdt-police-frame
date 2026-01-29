import React from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, Radio, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function InterventionTimeline({ interventions }) {
  const prioriteColors = {
    'Code 1 - Faible': 'border-blue-500/50 bg-blue-500/10',
    'Code 2 - Moyen': 'border-amber-500/50 bg-amber-500/10',
    'Code 3 - Urgence': 'border-red-500/50 bg-red-500/10'
  };

  const prioriteIcons = {
    'Code 1 - Faible': 'text-blue-400',
    'Code 2 - Moyen': 'text-amber-400',
    'Code 3 - Urgence': 'text-red-400 animate-pulse'
  };

  const statutColors = {
    'Ouverte': 'bg-cyan-500/20 text-cyan-400',
    'En cours': 'bg-amber-500/20 text-amber-400',
    'Résolue': 'bg-emerald-500/20 text-emerald-400',
    'Annulée': 'bg-slate-500/20 text-slate-400',
    'Clôturée': 'bg-purple-500/20 text-purple-400'
  };

  return (
    <div className="space-y-3">
      {interventions.map((intervention, idx) => (
        <motion.div
          key={intervention.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.05 }}
          className={`
            relative p-4 rounded-lg border-l-4
            ${prioriteColors[intervention.priorite] || prioriteColors['Code 2 - Moyen']}
            backdrop-blur-sm hover:bg-white/5 transition-all cursor-pointer
          `}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              {/* Header */}
              <div className="flex items-center gap-3">
                <AlertCircle className={`w-5 h-5 ${prioriteIcons[intervention.priorite]}`} />
                <span className="font-mono text-cyan-400 font-bold">{intervention.numero}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statutColors[intervention.statut]}`}>
                  {intervention.statut}
                </span>
              </div>

              {/* Type et priorité */}
              <div className="flex items-center gap-2 text-sm">
                <span className="text-white font-bold">{intervention.type}</span>
                <span className="text-slate-400">•</span>
                <span className={prioriteIcons[intervention.priorite]}>{intervention.priorite}</span>
              </div>

              {/* Description */}
              <p className="text-slate-300 text-sm">{intervention.description}</p>

              {/* Localisation */}
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <MapPin className="w-3 h-3" />
                <span>{intervention.localisation}</span>
              </div>

              {/* Unités assignées */}
              {intervention.unites_assignees && intervention.unites_assignees.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Radio className="w-3 h-3 text-cyan-400" />
                  {intervention.unites_assignees.map((u, i) => (
                    <span key={i} className="px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded text-xs font-mono font-bold">
                      {u.indicatif}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Timestamp */}
            <div className="text-right text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>
                  {intervention.date_creation
                    ? format(new Date(intervention.date_creation), 'HH:mm', { locale: fr })
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      ))}

      {interventions.length === 0 && (
        <div className="text-center py-8 text-slate-400">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Aucune intervention en cours</p>
        </div>
      )}
    </div>
  );
}