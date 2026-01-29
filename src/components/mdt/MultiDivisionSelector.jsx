import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function MultiDivisionSelector({ selectedDivisions, onChange, availableDivisions }) {
  const toggleDivision = (divCode) => {
    if (selectedDivisions.includes(divCode)) {
      onChange(selectedDivisions.filter(d => d !== divCode));
    } else {
      onChange([...selectedDivisions, divCode]);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {selectedDivisions.map(divCode => (
          <motion.div
            key={divCode}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="px-3 py-1 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center gap-2"
          >
            <span className="font-bold text-sm">{divCode}</span>
            <button
              type="button"
              onClick={() => toggleDivision(divCode)}
              className="hover:bg-cyan-500/30 rounded-full p-0.5 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        ))}
        {selectedDivisions.length === 0 && (
          <span className="text-slate-500 text-sm">Aucune division sélectionnée</span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {availableDivisions.map(div => (
          <button
            key={div.code}
            type="button"
            onClick={() => toggleDivision(div.code)}
            className={`px-3 py-2 rounded-lg text-sm font-bold transition-all ${
              selectedDivisions.includes(div.code)
                ? 'bg-cyan-500/30 text-cyan-400 border-2 border-cyan-500/50'
                : 'bg-slate-800/50 text-slate-400 border border-slate-600/50 hover:border-cyan-500/30'
            }`}
          >
            {div.code}
          </button>
        ))}
      </div>
    </div>
  );
}