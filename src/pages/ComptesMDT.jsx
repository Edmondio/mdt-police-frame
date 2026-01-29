import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import { UserPlus, Shield, CheckCircle, XCircle, Clock, Plus, Save, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function ComptesMDT() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    matricule: '',
    pole: 'POLICE',
    grade_police: '',
    division_police: [],
    statut_compte: 'En attente'
  });

  React.useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list()
  });

  const { data: demandes = [] } = useQuery({
    queryKey: ['demandes'],
    queryFn: () => base44.entities.DemandeCompte.list()
  });

  const { data: grades = [] } = useQuery({
    queryKey: ['grades'],
    queryFn: () => base44.entities.GradeTemplate.list()
  });

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => base44.entities.DivisionTemplate.list()
  });

  const validateDemandeMutation = useMutation({
    mutationFn: async (demande) => {
      // Fusionner les permissions du grade et des divisions
      const grade = grades.find(g => g.nom_grade === demande.grade_police);
      
      // Si division_police est un array, fusionner les permissions de toutes les divisions
      const userDivisions = Array.isArray(demande.division_police) 
        ? demande.division_police 
        : (demande.division_police ? [demande.division_police] : []);
      
      const divisionPermissions = {};
      userDivisions.forEach(divCode => {
        if (divCode) {
          const division = divisions.find(d => d.code === divCode);
          if (division?.permissions_supplementaires) {
            // Fusionner en gardant true si au moins une division a la permission
            Object.keys(division.permissions_supplementaires).forEach(key => {
              if (division.permissions_supplementaires[key]) {
                divisionPermissions[key] = true;
              }
            });
          }
        }
      });
      
      const permissions = {
        ...(grade?.permissions || {}),
        ...divisionPermissions
      };

      // Update demande status to Validé avec permissions fusionnées
      await base44.entities.DemandeCompte.update(demande.id, {
        statut: 'Validé',
        valide_par: currentUser?.email,
        date_validation: new Date().toISOString(),
        permissions: permissions
      });

      // Créer le compte User avec toutes les données
      await base44.entities.User.create({
        prenom: demande.prenom,
        nom: demande.nom,
        matricule: demande.matricule,
        pole: demande.pole,
        grade_police: demande.grade_police,
        division_police: demande.division_police,
        statut_compte: 'Actif',
        permissions: permissions,
        date_entree: new Date().toISOString(),
        code_acces_mdt: demande.code_acces_mdt,
        code_acces_actif: true,
        code_acces_expiration: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        photo_url: demande.photo_profil_url || '',
        telephone: demande.telephone || ''
      });

      // Log validation
      await base44.entities.Log.create({
        type_action: 'Validation',
        entite_cible: 'DemandeCompte',
        id_cible: demande.id,
        details: `Compte validé : ${demande.prenom} ${demande.nom} - Code: ${demande.code_acces_mdt}`,
        agent_nom: currentUser?.full_name,
        agent_email: currentUser?.email,
        date_action: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['demandes']);
      queryClient.invalidateQueries(['users']);
    }
  });

  const refuseDemandeMutation = useMutation({
    mutationFn: async ({ demande, motif }) => {
      await base44.entities.DemandeCompte.update(demande.id, {
        statut: 'Refusé',
        motif_refus: motif,
        valide_par: currentUser?.email,
        date_validation: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['demandes']);
    }
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.User.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      setSelectedUser(null);
    }
  });

  const validateAccount = (user) => {
    updateUserMutation.mutate({
      id: user.id,
      data: {
        statut_compte: 'Actif',
        valide_par: currentUser?.email,
        date_validation: new Date().toISOString()
      }
    });
  };

  const suspendAccount = (user) => {
    updateUserMutation.mutate({
      id: user.id,
      data: { statut_compte: 'Suspendu' }
    });
  };

  const handleValidateDemande = (demande) => {
    validateDemandeMutation.mutate(demande);
  };

  const handleRefuseDemande = (demande) => {
    const motif = prompt('Motif du refus :');
    if (motif) {
      refuseDemandeMutation.mutate({ demande, motif });
    }
  };

  // Vérifier les permissions depuis l'objet permissions du user ou son rôle admin
  const canManageAccounts = currentUser?.permissions?.gerer_comptes || currentUser?.role === 'admin';
  const canValidate = currentUser?.permissions?.valider_comptes || currentUser?.role === 'admin';

  console.log('Current user:', currentUser);
  console.log('Can validate:', canValidate);
  console.log('Permissions:', currentUser?.permissions);

  const columns = [
    { key: 'matricule', label: 'Matricule', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val || '—'}</span> },
    { key: 'full_name', label: 'Nom', render: (val, row) => (
      <div>
        <div className="font-bold text-white">{val}</div>
        <div className="text-xs text-slate-400">{row.email}</div>
      </div>
    )},
    { key: 'pole', label: 'Pôle', render: (val) => (
      <span className={`px-2 py-1 rounded-md text-xs font-bold ${
        val === 'POLICE' ? 'bg-blue-500/20 text-blue-400' :
        val === 'AVOCAT' ? 'bg-purple-500/20 text-purple-400' :
        val === 'PROCUREUR' ? 'bg-amber-500/20 text-amber-400' :
        val === 'JUGE' ? 'bg-red-500/20 text-red-400' : 'bg-slate-500/20 text-slate-400'
      }`}>{val || '—'}</span>
    )},
    { key: 'grade_police', label: 'Grade', render: (val) => val || '—' },
    { key: 'division_police', label: 'Division', render: (val) => {
      if (Array.isArray(val)) {
        return val.length > 0 ? val.join(', ') : '—';
      }
      return val || '—';
    }},
    { key: 'statut_compte', label: 'Statut', render: (val) => {
      const colors = {
        'En attente': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
        'Actif': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
        'Suspendu': 'bg-red-500/20 text-red-400 border-red-500/50',
        'Révoqué': 'bg-slate-500/20 text-slate-400 border-slate-500/50'
      };
      return <span className={`px-2 py-1 rounded-full text-xs font-bold border ${colors[val] || colors['En attente']}`}>{val || 'En attente'}</span>;
    }},
    { key: 'actions', label: 'Actions', render: (val, row) => (
      <div className="flex gap-2">
        {canValidate && row.statut_compte === 'En attente' && (
          <button onClick={(e) => { e.stopPropagation(); validateAccount(row); }} className="p-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400">
            <CheckCircle className="w-4 h-4" />
          </button>
        )}
        {canValidate && row.statut_compte === 'Actif' && (
          <button onClick={(e) => { e.stopPropagation(); suspendAccount(row); }} className="p-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-400">
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    )}
  ];

  const pendingDemandes = demandes.filter(d => d.statut === 'En attente');
  const validatedDemandes = demandes.filter(d => d.statut === 'Validé');
  const allDemandes = demandes;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-2">COMPTES MDT</h1>
          <p className="text-slate-400">{validatedDemandes.length} comptes validés — {pendingDemandes.length} en attente de validation</p>
        </div>
      </div>

      {pendingDemandes.length > 0 && (
        <HolographicCard title="Demandes en Attente de Validation" icon={Clock} glowColor="amber">
          <HolographicTable 
            columns={[
              { key: 'matricule', label: 'Matricule', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
              { key: 'prenom', label: 'Nom', render: (val, row) => (
                <div>
                  <div className="font-bold text-white">{val} {row.nom}</div>
                  <div className="text-xs text-slate-400">{row.email_genere}</div>
                </div>
              )},
              { key: 'pole', label: 'Pôle' },
              { key: 'grade_police', label: 'Grade' },
              { key: 'code_acces_mdt', label: 'Code MDT', render: (val) => <span className="font-mono text-amber-400">{val}</span> },
              { key: 'actions', label: 'Actions', render: (val, row) => (
                canValidate && (
                  <div className="flex gap-2">
                    <EnergyButton 
                      size="sm" 
                      variant="success" 
                      icon={CheckCircle}
                      onClick={(e) => { e.stopPropagation(); handleValidateDemande(row); }}
                    >
                      Valider
                    </EnergyButton>
                    <EnergyButton 
                      size="sm" 
                      variant="danger" 
                      icon={XCircle}
                      onClick={(e) => { e.stopPropagation(); handleRefuseDemande(row); }}
                    >
                      Refuser
                    </EnergyButton>
                  </div>
                )
              )}
            ]} 
            data={pendingDemandes}
          />
        </HolographicCard>
      )}

      <HolographicCard title="Tous les Comptes Utilisateurs" icon={Shield} glowColor="cyan">
        <HolographicTable 
          columns={columns}
          data={users}
        />
      </HolographicCard>


    </div>
  );
}