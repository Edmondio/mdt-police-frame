import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import StatsCard from '../components/mdt/StatsCard';
import StatusBadge from '../components/mdt/StatusBadge';
import {
  Users,
  AlertCircle,
  Car,
  FileText,
  Activity,
  Radio,
  MapPin,
  Plus,
  Search,
  Shield,
  Clock,
  TrendingUp
} from 'lucide-react';

export default function Dashboard() {
  const [currentUser, setCurrentUser] = React.useState(null);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const compteId = sessionStorage.getItem('mdt_user_compte_id');
        if (compteId) {
          const comptes = await base44.entities.DemandeCompte.list();
          const compte = comptes.find(c => c.id === compteId);
          if (compte) {
            setCurrentUser({
              ...compte,
              full_name: `${compte.prenom} ${compte.nom}`,
              photo_url: compte.photo_profil_url
            });
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  const { data: patrouilles = [] } = useQuery({
    queryKey: ['patrouilles'],
    queryFn: () => base44.entities.Patrouille.list('-created_date', 50)
  });

  const { data: codesRenfort = [] } = useQuery({
    queryKey: ['codes-renfort-actifs'],
    queryFn: () => base44.entities.CodeRenfort.filter({ statut: 'Actif' }, '-date_declenchement', 20)
  });

  const { data: detentions = [] } = useQuery({
    queryKey: ['detentions-actives'],
    queryFn: () => base44.entities.Detention.filter({ statut: 'En cours' }, '-date_debut', 20)
  });

  const { data: rapports = [] } = useQuery({
    queryKey: ['rapports-recents'],
    queryFn: () => base44.entities.Rapport.list('-created_date', 10)
  });

  const { data: affaires = [] } = useQuery({
    queryKey: ['affaires-ouvertes'],
    queryFn: () => base44.entities.Affaire.filter({ statut: 'Ouverte' }, '-created_date', 20)
  });

  // Stats calculées
  const unitesActives = patrouilles.filter(p => p.statut !== 'Hors service').length;
  const appelsDirect = codesRenfort.length;
  const detentionsActives = detentions.length;
  const rapportsJour = rapports.filter(r => {
    const today = new Date().toDateString();
    return new Date(r.created_date).toDateString() === today;
  }).length;

  const stats = [
    { 
      icon: Shield, 
      label: 'Unités Actives', 
      value: unitesActives.toString(), 
      trend: `${patrouilles.length} total`,
      color: 'cyan', 
      trendUp: true 
    },
    { 
      icon: AlertCircle, 
      label: 'Codes Renfort Actifs', 
      value: appelsDirect.toString(), 
      trend: codesRenfort.filter(c => c.niveau === 'Urgence').length + ' urgents',
      color: 'amber', 
      trendUp: false 
    },
    { 
      icon: Users, 
      label: 'Détentions Actives', 
      value: detentionsActives.toString(), 
      trend: 'En cours',
      color: 'red', 
      trendUp: true 
    },
    { 
      icon: FileText, 
      label: 'Rapports Aujourd\'hui', 
      value: rapportsJour.toString(), 
      trend: `${rapports.length} cette semaine`,
      color: 'emerald', 
      trendUp: true 
    }
  ];

  const codesRenfortColumns = [
    { 
      key: 'code', 
      label: 'Code',
      render: (val) => <span className="font-mono text-cyan-400 font-bold">{val || 'AUTO'}</span>
    },
    { 
      key: 'niveau', 
      label: 'Niveau',
      render: (val) => (
        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
          val === 'Urgence' ? 'bg-red-500/20 text-red-400 border border-red-500/50' :
          val === 'Moyen' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50' :
          'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
        }`}>
          {val}
        </span>
      )
    },
    { key: 'type', label: 'Type' },
    { key: 'demandeur_unite', label: 'Unité' },
    { 
      key: 'localisation', 
      label: 'Position',
      render: (val) => (
        <span className="flex items-center gap-1 text-xs">
          <MapPin className="w-3 h-3 text-cyan-400" />
          {val}
        </span>
      )
    },
    {
      key: 'created_date',
      label: 'Temps',
      render: (val) => {
        const mins = Math.floor((Date.now() - new Date(val)) / 60000);
        return <span className="text-slate-400 text-xs">{mins}m</span>;
      }
    }
  ];

  const patrouillesColumns = [
    { 
      key: 'unite', 
      label: 'Unité',
      render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span>
    },
    { key: 'agent_nom', label: 'Agent' },
    { 
      key: 'statut', 
      label: 'Statut',
      render: (val) => {
        const statusMap = {
          'Disponible': 'disponible',
          'En procédure': 'en_service',
          'Occupé': 'occupé',
          'Hors service': 'hors_service',
          'Pause': 'pause'
        };
        return <StatusBadge status={statusMap[val] || 'hors_service'} pulse={true} />;
      }
    },
    { 
      key: 'position_actuelle', 
      label: 'Position',
      render: (val) => (
        <span className="flex items-center gap-1 text-xs">
          <MapPin className="w-3 h-3 text-cyan-400" />
          {val || 'Non défini'}
        </span>
      )
    }
  ];

  const rapportsColumns = [
    { 
      key: 'numero', 
      label: 'N°',
      render: (val) => <span className="font-mono text-cyan-400">{val}</span>
    },
    { key: 'type', label: 'Type' },
    { key: 'titre', label: 'Titre' },
    { key: 'agent_nom', label: 'Agent' },
    {
      key: 'created_date',
      label: 'Date',
      render: (val) => new Date(val).toLocaleDateString('fr-FR')
    }
  ];

  return (
    <div className="min-h-screen p-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="max-w-full"
      >
        {/* Personal Profile Card */}
        {currentUser && (
          <div className="mb-6">
            <HolographicCard title="Mon Profil" icon={Shield} glowColor="cyan">
              <div className="flex items-start gap-6">
                {currentUser.photo_url ? (
                  <img 
                    src={currentUser.photo_url} 
                    alt="Profile" 
                    className="w-24 h-24 rounded-xl object-cover border-2 border-cyan-500/30"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-4xl font-black text-white">
                    {currentUser.full_name?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="flex-1 space-y-3">
                  <div>
                    <h2 className="text-2xl font-black text-white">{currentUser.full_name}</h2>
                    <p className="text-cyan-400">{currentUser.email_genere || currentUser.email}</p>
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    {currentUser.matricule && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase">Matricule</p>
                        <p className="text-white font-mono font-bold">{currentUser.matricule}</p>
                      </div>
                    )}
                    {currentUser.pole && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase">Pôle</p>
                        <p className="text-white font-bold">{currentUser.pole}</p>
                      </div>
                    )}
                    {currentUser.grade_police && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase">Grade</p>
                        <p className="text-white font-bold">{currentUser.grade_police}</p>
                      </div>
                    )}
                    {currentUser.division_police && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase">Division</p>
                        <p className="text-white font-bold">{currentUser.division_police}</p>
                      </div>
                    )}
                  </div>
                  {currentUser.statut && (
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        currentUser.statut === 'Validé' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' :
                        currentUser.statut === 'En attente' ? 'bg-amber-500/20 text-amber-400 border-amber-500/50' :
                        'bg-red-500/20 text-red-400 border-red-500/50'
                      }`}>
                        {currentUser.statut}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </HolographicCard>
          </div>
        )}

        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight text-glow-cyan">
            TABLEAU DE BORD
          </h1>
          <p className="text-slate-400 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Vue d'ensemble et statistiques en temps réel
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((stat, index) => (
            <StatsCard key={index} {...stat} />
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Codes Renfort - Takes 2 columns */}
          <div className="lg:col-span-2">
            <HolographicCard 
              title="Codes Renfort Actifs" 
              icon={AlertCircle}
              glowColor="red"
            >
              {codesRenfort.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <Radio className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Aucun code renfort actif</p>
                </div>
              ) : (
                <HolographicTable 
                  columns={codesRenfortColumns}
                  data={codesRenfort}
                  onRowClick={(row) => console.log('Code clicked:', row)}
                />
              )}
            </HolographicCard>
          </div>

          {/* Quick Actions */}
          <div>
            <HolographicCard 
              title="Actions Rapides" 
              icon={Activity}
              glowColor="gold"
            >
              <div className="space-y-3">
                <EnergyButton variant="primary" icon={Search} className="w-full">
                  Rechercher Individu
                </EnergyButton>
                <EnergyButton variant="warning" icon={Car} className="w-full">
                  Vérifier Plaque
                </EnergyButton>
                <EnergyButton variant="success" icon={FileText} className="w-full">
                  Nouveau Rapport
                </EnergyButton>
                <EnergyButton variant="danger" icon={AlertCircle} className="w-full">
                  Code Renfort
                </EnergyButton>
              </div>

              {/* Activity Feed */}
              <div className="mt-6 pt-6 border-t border-cyan-500/20">
                <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Affaires Ouvertes
                </h4>
                <div className="space-y-2">
                  {affaires.slice(0, 3).map((affaire) => (
                    <div key={affaire.id} className="p-2 rounded-lg bg-slate-800/30 border border-slate-700/50">
                      <p className="text-xs font-mono text-cyan-400">{affaire.numero}</p>
                      <p className="text-sm text-slate-300">{affaire.titre}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {affaire.statut} • {affaire.priorite}
                      </p>
                    </div>
                  ))}
                  {affaires.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-2">Aucune affaire ouverte</p>
                  )}
                </div>
              </div>
            </HolographicCard>
          </div>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Patrouilles actives */}
          <HolographicCard 
            title="Unités sur le Terrain" 
            icon={Shield}
            glowColor="cyan"
          >
            {patrouilles.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Aucune patrouille active</p>
              </div>
            ) : (
              <HolographicTable 
                columns={patrouillesColumns}
                data={patrouilles.slice(0, 5)}
                onRowClick={(row) => console.log('Unit clicked:', row)}
              />
            )}
          </HolographicCard>

          {/* Rapports récents */}
          <HolographicCard 
            title="Rapports Récents" 
            icon={FileText}
            glowColor="purple"
          >
            {rapports.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Aucun rapport récent</p>
              </div>
            ) : (
              <HolographicTable 
                columns={rapportsColumns}
                data={rapports.slice(0, 5)}
                onRowClick={(row) => console.log('Report clicked:', row)}
              />
            )}
          </HolographicCard>
        </div>
      </motion.div>
    </div>
  );
}