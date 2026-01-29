import React from 'react';
import { motion } from 'framer-motion';

export default function HolographicCard({ 
  children, 
  title, 
  icon: Icon, 
  className = "",
  glowColor = "cyan"
}) {
  const glowColors = {
    cyan: "shadow-cyan-500/20 border-cyan-500/30 hover:border-cyan-400/50",
    gold: "shadow-amber-500/20 border-amber-500/30 hover:border-amber-400/50",
    purple: "shadow-purple-500/20 border-purple-500/30 hover:border-purple-400/50",
    red: "shadow-red-500/20 border-red-500/30 hover:border-red-400/50",
    green: "shadow-emerald-500/20 border-emerald-500/30 hover:border-emerald-400/50"
  };

  const iconColors = {
    cyan: "text-cyan-400",
    gold: "text-amber-400",
    purple: "text-purple-400",
    red: "text-red-400",
    green: "text-emerald-400"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01, y: -2 }}
      transition={{ 
        duration: 0.2, 
        ease: [0.4, 0, 0.2, 1],
        layout: { duration: 0.2 }
      }}
      className={`
        relative overflow-hidden rounded-xl
        bg-gradient-to-br from-slate-900/90 via-slate-800/80 to-slate-900/90
        backdrop-blur-xl border
        shadow-2xl ${glowColors[glowColor]}
        transition-all duration-300 ease-out
        ${className}
      `}
    >
      {/* Holographic overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5 pointer-events-none" />
      
      {/* Scan line effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute w-full h-1 bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent"
          animate={{ y: ["-100%", "1000%"] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Corner accents */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-500/50 rounded-tl-xl" />
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-500/50 rounded-tr-xl" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-500/50 rounded-bl-xl" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-500/50 rounded-br-xl" />

      {/* Header */}
      {title && (
        <div className="relative px-5 py-4 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className={`p-2 rounded-lg bg-slate-800/50 ${iconColors[glowColor]}`}>
                <Icon className="w-5 h-5" />
              </div>
            )}
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              {title}
            </h3>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
        </div>
      )}

      {/* Content */}
      <div className="relative p-5">
        {children}
      </div>
    </motion.div>
  );
}