import React from 'react';
import { motion } from 'framer-motion';

export default function HolographicTable({ columns, data, onRowClick }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-cyan-500/20 bg-slate-900/50 backdrop-blur-xl">
      {/* Glow effect */}
      <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent pointer-events-none" />
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-cyan-500/30">
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-cyan-400 bg-slate-800/50"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <motion.tr
                key={rowIndex}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ 
                  delay: Math.min(rowIndex * 0.02, 0.3),
                  duration: 0.2,
                  ease: [0.4, 0, 0.2, 1]
                }}
                onClick={() => onRowClick && onRowClick(row)}
                className={`
                  border-b border-slate-700/50
                  hover:bg-cyan-500/10 hover:border-cyan-500/30
                  transition-all duration-200 ease-out cursor-pointer
                  group
                `}
              >
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className="px-4 py-3 text-sm text-slate-300 group-hover:text-white transition-colors"
                  >
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom glow line */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
    </div>
  );
}