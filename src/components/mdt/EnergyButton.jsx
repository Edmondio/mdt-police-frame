import React from 'react';
import { motion } from 'framer-motion';

export default function EnergyButton({ 
  children, 
  onClick, 
  variant = "primary",
  size = "md",
  icon: Icon,
  className = "",
  disabled = false
}) {
  const variants = {
    primary: "from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 shadow-cyan-500/30",
    danger: "from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 shadow-red-500/30",
    success: "from-emerald-600 to-green-700 hover:from-emerald-500 hover:to-green-600 shadow-emerald-500/30",
    warning: "from-amber-600 to-orange-700 hover:from-amber-500 hover:to-orange-600 shadow-amber-500/30",
    gold: "from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 shadow-amber-500/30"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base"
  };

  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.03 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`
        relative overflow-hidden rounded-lg
        bg-gradient-to-r ${variants[variant]}
        ${sizes[size]}
        font-bold uppercase tracking-wider
        text-white shadow-lg
        border border-white/10
        transition-all duration-200 ease-out
        flex items-center gap-2 justify-center
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-2xl'}
        ${className}
      `}
    >
      {/* Energy pulse effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
        animate={{ x: ["-200%", "200%"] }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      />
      
      {/* Glow border */}
      <div className="absolute inset-0 rounded-lg border border-white/20" />
      
      {/* Content */}
      <span className="relative z-10 flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4" />}
        {children}
      </span>
    </motion.button>
  );
}