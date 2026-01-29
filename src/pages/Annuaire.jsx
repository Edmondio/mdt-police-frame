import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import { Search, Shield, Scale, Briefcase, Gavel, Mail, Phone } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function Annuaire() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: comptes = [] } = useQuery({
    queryKey: ['comptes-annuaire'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé' })
  });

  const filtered = comptes.filter(c => {
    const fullName = `${c.prenom} ${c.nom}`.toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    return fullName.includes(searchLower) || 
           c.matricule?.toLowerCase().includes(searchLower) ||
           c.pole?.toLowerCase().includes(searchLower) ||
           c.division_police?.toLowerCase().includes(searchLower) ||
           c.grade_police?.toLowerCase().includes(searchLower);
  });

  const groupedByPole = {
    POLICE: filtered.filter(c => c.pole === 'POLICE'),
    JUGE: filtered.filter(c => c.pole === 'JUGE'),
    PROCUREUR: filtered.filter(c => c.pole === 'PROCUREUR'),
    AVOCAT: filtered.filter(c => c.pole === 'AVOCAT'),
  };

  const poleConfig = {
    POLICE: { icon: Shield, color: 'cyan', label: 'LSPD' },
    JUGE: { icon: Gavel, color: 'red', label: 'JUGES' },
    PROCUREUR: { icon: Scale, color: 'gold', label: 'PROCUREURS' },
    AVOCAT: { icon: Briefcase, color: 'purple', label: 'AVOCATS' }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-cyan-400 mb-2">ANNUAIRE</h1>
        <p className="text-slate-400">Répertoire des agents, magistrats et avocats</p>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <Input
          type="text"
          placeholder="Rechercher par nom, matricule, division..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 bg-slate-800/50 border-cyan-500/30 text-white"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Object.entries(groupedByPole).map(([pole, members]) => {
          const config = poleConfig[pole];
          if (members.length === 0) return null;
          
          return (
            <HolographicCard 
              key={pole} 
              title={`${config.label} (${members.length})`} 
              icon={config.icon} 
              glowColor={config.color}
            >
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {members.map((member, idx) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50 hover:border-cyan-500/30 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {/* Photo */}
                      <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex-shrink-0 overflow-hidden">
                        {member.photo_profil_url ? (
                          <img src={member.photo_profil_url} alt={`${member.prenom} ${member.nom}`} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-xl font-bold">
                            {member.prenom?.charAt(0)}{member.nom?.charAt(0)}
                          </div>
                        )}
                      </div>

                      {/* Informations */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-white font-bold text-lg">
                              {member.prenom} {member.nom}
                            </h3>
                            {member.matricule && (
                              <p className="text-cyan-400 text-sm font-mono">#{member.matricule}</p>
                            )}
                          </div>
                          <span className={`px-2 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                            pole === 'POLICE' ? 'bg-blue-500/20 text-blue-400' :
                            pole === 'AVOCAT' ? 'bg-purple-500/20 text-purple-400' :
                            pole === 'PROCUREUR' ? 'bg-amber-500/20 text-amber-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {pole}
                          </span>
                        </div>

                        {/* Détails spécifiques */}
                        <div className="mt-2 space-y-1">
                          {member.grade_police && (
                            <p className="text-slate-400 text-sm">
                              <span className="text-slate-500">Grade:</span> {member.grade_police}
                            </p>
                          )}
                          {member.division_police && (
                            <p className="text-slate-400 text-sm">
                              <span className="text-slate-500">Division:</span> {member.division_police}
                            </p>
                          )}

                          {/* Contact */}
                          <div className="flex items-center gap-2 mt-2">
                            <Mail className="w-4 h-4 text-cyan-400" />
                            <span className="text-slate-300 text-sm">{member.email_genere}</span>
                          </div>
                          {member.telephone && (
                            <div className="flex items-center gap-2 mt-1">
                              <Phone className="w-4 h-4 text-cyan-400" />
                              <span className="text-slate-300 text-sm">{member.telephone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </HolographicCard>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-400">Aucun résultat trouvé</p>
        </div>
      )}
    </div>
  );
}