import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import { History, Search, Filter, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function HistoriqueLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterGravite, setFilterGravite] = useState('all');
  const [filterEntite, setFilterEntite] = useState('all');
  const [selected, setSelected] = useState(null);
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setUser({
              ...compte,
              full_name: `${compte.prenom} ${compte.nom}`,
              email: compte.email_genere
            });
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  const { data: logs = [] } = useQuery({
    queryKey: ['logs'],
    queryFn: () => base44.entities.Log.list('-date_action', 200)
  });

  const filtered = logs.filter(log => {
    const matchSearch = 
      log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.agent_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.numero_cible?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchAction = filterAction === 'all' || log.type_action === filterAction;
    const matchGravite = filterGravite === 'all' || log.niveau_gravite === filterGravite;
    const matchEntite = filterEntite === 'all' || log.entite_cible === filterEntite;

    return matchSearch && matchAction && matchGravite && matchEntite;
  });

  const columns = [
    {
      key: 'date_action',
      label: 'Date',
      render: (val) => (
        <span className="text-xs text-slate-400">
          {new Date(val).toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </span>
      )
    },
    {
      key: 'niveau_gravite',
      label: 'Gravité',
      render: (val) => {
        const icons = {
          'Info': <Info className="w-4 h-4 text-blue-400" />,
          'Attention': <AlertTriangle className="w-4 h-4 text-amber-400" />,
          'Critique': <AlertCircle className="w-4 h-4 text-red-400" />
        };
        const colors = {
          'Info': 'bg-blue-500/20 text-blue-400',
          'Attention': 'bg-amber-500/20 text-amber-400',
          'Critique': 'bg-red-500/20 text-red-400'
        };
        return (
          <div className={`flex items-center gap-1 px-2 py-1 rounded-md ${colors[val]}`}>
            {icons[val]}
            <span className="text-xs font-bold">{val}</span>
          </div>
        );
      }
    },
    {
      key: 'type_action',
      label: 'Action',
      render: (val) => (
        <span className="px-2 py-1 rounded-md text-xs font-bold bg-cyan-500/20 text-cyan-400">
          {val}
        </span>
      )
    },
    {
      key: 'entite_cible',
      label: 'Entité',
      render: (val) => <span className="text-slate-300 text-xs">{val}</span>
    },
    {
      key: 'numero_cible',
      label: 'N°',
      render: (val) => <span className="font-mono text-xs text-cyan-400">{val || '-'}</span>
    },
    {
      key: 'agent_nom',
      label: 'Agent',
      render: (val, row) => (
        <div className="text-xs">
          <div className="text-white font-medium">{val}</div>
          <div className="text-slate-500">{row.agent_pole} - {row.agent_division}</div>
        </div>
      )
    },
    {
      key: 'details',
      label: 'Détails',
      render: (val) => (
        <span className="text-xs text-slate-400 line-clamp-2">{val}</span>
      )
    }
  ];

  const entitesUniques = [...new Set(logs.map(l => l.entite_cible))].sort();
  const actionsUniques = [...new Set(logs.map(l => l.type_action))].sort();

  // Vérifier les permissions
  const canViewLogs = user?.permissions?.voir_affaires_globales || user?.pole === 'PROCUREUR' || user?.pole === 'JUGE';

  if (!canViewLogs) {
    return (
      <div className="p-6">
        <HolographicCard title="Accès Refusé" icon={AlertCircle} glowColor="red">
          <p className="text-slate-400">Vous n'avez pas les permissions pour consulter l'historique complet des logs.</p>
        </HolographicCard>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">HISTORIQUE SYSTÈME</h1>
          <p className="text-slate-400">{logs.length} actions enregistrées</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <Input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-12 h-12 bg-slate-800/50 border-cyan-500/30 text-white"
          />
        </div>

        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="h-12 bg-slate-800/50 border-cyan-500/30 text-white">
            <SelectValue placeholder="Type d'action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les actions</SelectItem>
            {actionsUniques.map(action => (
              <SelectItem key={action} value={action}>{action}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterEntite} onValueChange={setFilterEntite}>
          <SelectTrigger className="h-12 bg-slate-800/50 border-cyan-500/30 text-white">
            <SelectValue placeholder="Entité" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les entités</SelectItem>
            {entitesUniques.map(entite => (
              <SelectItem key={entite} value={entite}>{entite}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterGravite} onValueChange={setFilterGravite}>
          <SelectTrigger className="h-12 bg-slate-800/50 border-cyan-500/30 text-white">
            <SelectValue placeholder="Gravité" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous niveaux</SelectItem>
            <SelectItem value="Info">Info</SelectItem>
            <SelectItem value="Attention">Attention</SelectItem>
            <SelectItem value="Critique">Critique</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <HolographicCard title="Logs Système" icon={History} glowColor="purple">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucun log trouvé</div>
        ) : (
          <HolographicTable
            columns={columns}
            data={filtered}
            onRowClick={(row) => setSelected(row)}
          />
        )}
      </HolographicCard>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <HolographicCard title={`Log: ${selected.type_action}`} icon={History} glowColor="purple">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Date/Heure</p>
                    <p className="text-sm text-white">
                      {new Date(selected.date_action).toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Gravité</p>
                    <p className="text-sm text-amber-400 font-bold">{selected.niveau_gravite}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Type d'action</p>
                    <p className="text-sm text-cyan-400">{selected.type_action}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Entité</p>
                    <p className="text-sm text-white">{selected.entite_cible}</p>
                  </div>
                  {selected.numero_cible && (
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Numéro/Référence</p>
                      <p className="text-sm text-cyan-400 font-mono">{selected.numero_cible}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Agent</p>
                    <p className="text-sm text-white">{selected.agent_nom}</p>
                    <p className="text-xs text-slate-500">{selected.agent_email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Pôle/Division</p>
                    <p className="text-sm text-white">{selected.agent_pole}</p>
                    <p className="text-xs text-slate-500">{selected.agent_division}</p>
                  </div>
                  {selected.agent_grade && (
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Grade</p>
                      <p className="text-sm text-white">{selected.agent_grade}</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-cyan-500/20 pt-4">
                  <p className="text-xs text-slate-500 mb-2">Détails</p>
                  <p className="text-sm text-slate-300 bg-slate-900/50 p-3 rounded border border-slate-700">
                    {selected.details}
                  </p>
                </div>

                {selected.champs_modifies && selected.champs_modifies.length > 0 && (
                  <div className="border-t border-cyan-500/20 pt-4">
                    <p className="text-xs text-slate-500 mb-2">Champs Modifiés</p>
                    <div className="space-y-2">
                      {selected.champs_modifies.map((champ, idx) => (
                        <div key={idx} className="bg-slate-900/50 p-3 rounded border border-slate-700">
                          <p className="text-xs font-bold text-cyan-400 mb-1">{champ.champ}</p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-slate-500">Avant: </span>
                              <span className="text-red-400">{champ.ancienne_valeur || '-'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Après: </span>
                              <span className="text-emerald-400">{champ.nouvelle_valeur || '-'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected.metadata && Object.keys(selected.metadata).length > 0 && (
                  <div className="border-t border-cyan-500/20 pt-4">
                    <p className="text-xs text-slate-500 mb-2">Métadonnées</p>
                    <div className="bg-slate-900/50 p-3 rounded border border-slate-700 text-xs space-y-1">
                      {Object.entries(selected.metadata).map(([key, value]) => (
                        <div key={key}>
                          <span className="text-slate-500">{key}: </span>
                          <span className="text-white">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t border-cyan-500/20">
                  <button
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </HolographicCard>
          </motion.div>
        </div>
      )}
    </div>
  );
}