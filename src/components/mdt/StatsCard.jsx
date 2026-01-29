import React from 'react';
import { motion } from 'framer-motion';

export default function StatsCard({ 
  icon: Icon, 
  label, 
  value, 
  trend, 
  trendUp = true,
  color = "cyan" 
}) {
  const colors = {
    cyan: {
      bg: "from-cyan-600/20 to-cyan-600/5",
      border: "border-cyan-500/30",
      icon: "text-cyan-400",
      glow: "shadow-cyan-500/20"
    },
    amber: {
      bg: "from-amber-600/20 to-amber-600/5",
      border: "border-amber-500/30",
      icon: "text-amber-400",
      glow: "shadow-amber-500/20"
    },
    emerald: {
      bg: "from-emerald-600/20 to-emerald-600/5",
      border: "border-emerald-500/30",
      icon: "text-emerald-400",
      glow: "shadow-emerald-500/20"
    },
    red: {
      bg: "from-red-600/20 to-red-600/5",
      border: "border-red-500/30",
      icon: "text-red-400",
      glow: "shadow-red-500/20"
    },
    purple: {
      bg: "from-purple-600/20 to-purple-600/5",
      border: "border-purple-500/30",
      icon: "text-purple-400",
      glow: "shadow-purple-500/20"
    }
  };

  const c = colors[color];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, y: -2 }}
      className={`
        relative overflow-hidden rounded-xl p-5
        bg-gradient-to-br ${c.bg}
        backdrop-blur-xl border ${c.border}
        shadow-xl ${c.glow}
        transition-all duration-300
      `}
    >
      {/* Background decoration */}
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-gradient-to-br from-white/5 to-transparent" />
      
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">{label}</p>
          <p className="text-3xl font-black text-white">{value}</p>
          {trend && (
            <p className={`text-xs mt-2 font-medium ${trendUp ? 'text-emerald-400' : 'text-red-400'}`}>
              {trendUp ? '↑' : '↓'} {trend}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-slate-800/50 ${c.icon}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {/* Animated border glow */}
      <motion.div
        className={`absolute inset-0 rounded-xl border-2 ${c.border} opacity-0`}
        animate={{ opacity: [0, 0.5, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
    </motion.div>
  );
}