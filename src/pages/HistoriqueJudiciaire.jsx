import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import { History, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

export default function HistoriqueJudiciaire() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: logs = [] } = useQuery({
    queryKey: ['logs'],
    queryFn: () => base44.entities.Log.list('-created_date', 500)
  });

  const filtered = logs.filter(log =>
    log.agent_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entite_cible?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getActionColor = (action) => {
    switch(action) {
      case 'Création': return 'text-emerald-400 bg-emerald-500/10';
      case 'Modification': return 'text-blue-400 bg-blue-500/10';
      case 'Suppression': return 'text-red-400 bg-red-500/10';
      case 'Consultation': return 'text-slate-400 bg-slate-500/10';
      case 'Verrouillage': return 'text-amber-400 bg-amber-500/10';
      default: return 'text-cyan-400 bg-cyan-500/10';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white mb-2">HISTORIQUE JUDICIAIRE</h1>
        <p className="text-slate-400">Traçabilité complète des actions - {logs.length} entrées</p>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher dans l'historique..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white"
        />
      </div>

      <HolographicCard title="Logs Système" icon={History} glowColor="purple">
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-slate-400">Aucun log trouvé</div>
          ) : (
            filtered.map((log, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
                className="flex items-start gap-4 p-4 rounded-lg bg-slate-800/30 border border-cyan-500/10 hover:border-cyan-500/30 transition-all"
              >
                <div className="flex-shrink-0 w-32 text-xs text-slate-500">
                  {log.date_action ? format(new Date(log.date_action), 'dd/MM/yyyy HH:mm') : format(new Date(log.created_date), 'dd/MM/yyyy HH:mm')}
                </div>
                <div className={`flex-shrink-0 px-2 py-1 rounded-md text-xs font-bold ${getActionColor(log.type_action)}`}>
                  {log.type_action}
                </div>
                <div className="flex-1">
                  <div className="text-sm text-white">
                    <span className="font-bold text-cyan-400">{log.agent_nom}</span>
                    {log.agent_pole && <span className="text-slate-500 ml-2">({log.agent_pole})</span>}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {log.entite_cible} — {log.details}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </HolographicCard>
    </div>
  );
}