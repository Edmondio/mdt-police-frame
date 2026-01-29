import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Shield } from 'lucide-react';

export default function PanicButton({ onPanic }) {
  const [isPanicking, setIsPanicking] = useState(false);
  const [audioContext, setAudioContext] = useState(null);

  const playAlertSound = () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    setAudioContext(ctx);

    // Créer un son strident oscillant
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.frequency.value = 1200; // Fréquence élevée
    oscillator.type = 'sine';
    
    // Animation du volume
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.1);
    
    oscillator.start(ctx.currentTime);
    
    // Osciller la fréquence
    const interval = setInterval(() => {
      oscillator.frequency.value = oscillator.frequency.value === 1200 ? 800 : 1200;
    }, 300);

    // Arrêter après 5 secondes
    setTimeout(() => {
      clearInterval(interval);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      oscillator.stop(ctx.currentTime + 0.5);
      setIsPanicking(false);
    }, 5000);
  };

  const handlePanic = () => {
    setIsPanicking(true);
    playAlertSound();
    onPanic();
  };

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handlePanic}
        disabled={isPanicking}
        className={`
          relative overflow-hidden
          px-4 py-2 rounded-lg
          ${isPanicking 
            ? 'bg-gradient-to-r from-red-600 to-red-800 animate-pulse' 
            : 'bg-gradient-to-r from-red-600/90 to-red-700/90 hover:from-red-500 hover:to-red-600'
          }
          border-2 border-red-500/50
          shadow-lg shadow-red-500/30
          transition-all duration-300
        `}
      >
        {/* Effet de pulsation de fond */}
        {isPanicking && (
          <motion.div
            className="absolute inset-0 bg-red-400"
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 0.3, repeat: Infinity }}
          />
        )}

        {/* Icône et texte */}
        <div className="relative z-10 flex items-center gap-2">
          <motion.div
            animate={isPanicking ? { rotate: [0, -10, 10, -10, 10, 0] } : {}}
            transition={{ duration: 0.4, repeat: isPanicking ? Infinity : 0 }}
          >
            <AlertTriangle className="w-5 h-5 text-white" />
          </motion.div>
          <div className="text-sm font-bold text-white uppercase tracking-wider">
            {isPanicking ? 'SIGNAL ÉMIS' : 'PANIQUE'}
          </div>
        </div>

        {/* Effet de brillance */}
        {!isPanicking && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: ["-200%", "200%"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
        )}
      </motion.button>

      {/* Overlay plein écran lors du panic */}
      <AnimatePresence>
        {isPanicking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] pointer-events-none"
          >
            {/* Flash rouge clignotant */}
            <motion.div
              className="absolute inset-0 bg-red-600/40 backdrop-blur-sm"
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 0.3, repeat: Infinity }}
            />

            {/* Message central */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center"
              >
                <motion.div
                  animate={{ rotate: [0, -5, 5, -5, 5, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="mb-6"
                >
                  <Shield className="w-32 h-32 text-red-500 mx-auto drop-shadow-2xl" />
                </motion.div>
                <h1 className="text-6xl font-black text-white mb-4 drop-shadow-2xl uppercase tracking-wider">
                  🚨 AGENT EN DANGER 🚨
                </h1>
                <p className="text-2xl text-red-200 font-bold drop-shadow-xl">
                  Signal d'urgence émis - Toutes les unités en alerte
                </p>
              </motion.div>
            </div>

            {/* Bordures rouges clignotantes */}
            <motion.div
              className="absolute inset-0 border-8 border-red-600"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.3, repeat: Infinity }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}