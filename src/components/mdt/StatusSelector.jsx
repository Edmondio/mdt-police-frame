import React from 'react';
import { motion } from 'framer-motion';
import { Radio, CheckCircle, Activity, FileText, AlertCircle, XCircle } from 'lucide-react';

import { Ambulance, Wrench, Shield, Crown, Truck, DollarSign, Diamond, Users as UsersIcon } from 'lucide-react';

const statusOptions = [
  { value: 'Disponible', label: 'Disponible', icon: CheckCircle, color: 'emerald' },
  { value: 'En patrouille', label: 'En patrouille', icon: Activity, color: 'blue' },
  { value: 'En intervention', label: 'En intervention', icon: AlertCircle, color: 'red' },
  { value: 'En procédure', label: 'En procédure', icon: FileText, color: 'amber' },
  { value: 'Hôpital', label: 'Hôpital', icon: Ambulance, color: 'pink' },
  { value: 'Mécano', label: 'Mécano', icon: Wrench, color: 'orange' },
  { value: 'PDP', label: 'PDP', icon: Shield, color: 'indigo' },
  { value: 'Mission ROW', label: 'Mission ROW', icon: Crown, color: 'yellow' },
  { value: 'Palais Royal', label: 'Palais Royal', icon: Crown, color: 'purple' },
  { value: 'Opération: Convoi', label: 'Opération: Convoi', icon: Truck, color: 'teal' },
  { value: 'Braquage', label: 'Braquage', icon: DollarSign, color: 'red' },
  { value: 'Bijouterie', label: 'Bijouterie', icon: Diamond, color: 'cyan' },
  { value: 'Prise d\'otage', label: 'Prise d\'otage', icon: UsersIcon, color: 'red' },
  { value: 'Hors service', label: 'Hors service', icon: XCircle, color: 'slate' }
];

export default function StatusSelector({ currentStatus, onStatusChange, className = "" }) {
  const [showMenu, setShowMenu] = React.useState(false);

  const currentOption = statusOptions.find(opt => opt.value === currentStatus) || statusOptions[0];
  const Icon = currentOption.icon;

  const colorClasses = {
    emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30',
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/40 hover:bg-blue-500/30',
    red: 'bg-red-500/20 text-red-400 border-red-500/40 hover:bg-red-500/30',
    amber: 'bg-amber-500/20 text-amber-400 border-amber-500/40 hover:bg-amber-500/30',
    pink: 'bg-pink-500/20 text-pink-400 border-pink-500/40 hover:bg-pink-500/30',
    orange: 'bg-orange-500/20 text-orange-400 border-orange-500/40 hover:bg-orange-500/30',
    indigo: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 hover:bg-indigo-500/30',
    yellow: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40 hover:bg-yellow-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/40 hover:bg-purple-500/30',
    teal: 'bg-teal-500/20 text-teal-400 border-teal-500/40 hover:bg-teal-500/30',
    cyan: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40 hover:bg-cyan-500/30',
    slate: 'bg-slate-500/20 text-slate-400 border-slate-500/40 hover:bg-slate-500/30'
  };

  return (
    <div className={`relative ${className}`}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowMenu(!showMenu)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${colorClasses[currentOption.color]}`}
      >
        <Icon className="w-4 h-4" />
        <span className="text-xs font-bold uppercase">{currentOption.label}</span>
      </motion.button>

      {showMenu && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowMenu(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-full mt-2 right-0 z-50 min-w-[200px] bg-slate-900/95 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden shadow-2xl"
          >
            {statusOptions.map((option) => {
              const OptionIcon = option.icon;
              return (
                <button
                  key={option.value}
                  onClick={() => {
                    onStatusChange(option.value);
                    setShowMenu(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors ${
                    currentStatus === option.value ? 'bg-cyan-500/10' : ''
                  }`}
                >
                  <OptionIcon className={`w-4 h-4 ${
                    option.color === 'emerald' ? 'text-emerald-400' :
                    option.color === 'blue' ? 'text-blue-400' :
                    option.color === 'red' ? 'text-red-400' :
                    option.color === 'amber' ? 'text-amber-400' :
                    option.color === 'pink' ? 'text-pink-400' :
                    option.color === 'orange' ? 'text-orange-400' :
                    option.color === 'indigo' ? 'text-indigo-400' :
                    option.color === 'yellow' ? 'text-yellow-400' :
                    option.color === 'purple' ? 'text-purple-400' :
                    option.color === 'teal' ? 'text-teal-400' :
                    option.color === 'cyan' ? 'text-cyan-400' :
                    'text-slate-400'
                  }`} />
                  <span className="text-sm text-white font-medium">{option.label}</span>
                </button>
              );
            })}
          </motion.div>
        </>
      )}
    </div>
  );
}