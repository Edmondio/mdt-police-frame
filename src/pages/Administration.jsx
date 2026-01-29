import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import HolographicTable from '../components/mdt/HolographicTable';
import EnergyButton from '../components/mdt/EnergyButton';
import MultiDivisionSelector from '../components/mdt/MultiDivisionSelector';
import { Shield, Users, Settings, Save, X, Plus, Award, Building, Key, Calendar, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Administration() {
  const [activeTab, setActiveTab] = useState('users');
  const [showUserForm, setShowUserForm] = useState(false);
  const [showGradeForm, setShowGradeForm] = useState(false);
  const [showDivisionForm, setShowDivisionForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [selectedDivision, setSelectedDivision] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [userPermissions, setUserPermissions] = useState({});
  
  const [formData, setFormData] = useState({
    pole: 'POLICE',
    grade_police: '',
    division_police: [],
    badge: '',
    permissions: {},
    code_acces_mdt: '',
    code_acces_actif: true,
    code_acces_expiration: ''
  });

  React.useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
    // Récupérer les permissions depuis sessionStorage
    const storedPermissions = sessionStorage.getItem('mdtUserPermissions');
    if (storedPermissions) {
      setUserPermissions(JSON.parse(storedPermissions));
    }
  }, []);

  const queryClient = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ['demandes'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé' })
  });

  const { data: grades = [] } = useQuery({
    queryKey: ['grades'],
    queryFn: () => base44.entities.GradeTemplate.list()
  });

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => base44.entities.DivisionTemplate.list()
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DemandeCompte.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowUserForm(false);
      setSelectedUser(null);
    }
  });

  const createGradeMutation = useMutation({
    mutationFn: (data) => base44.entities.GradeTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowGradeForm(false);
      setSelectedGrade(null);
    }
  });

  const updateGradeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.GradeTemplate.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowGradeForm(false);
      setSelectedGrade(null);
    }
  });

  const createDivisionMutation = useMutation({
    mutationFn: (data) => base44.entities.DivisionTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['divisions'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowDivisionForm(false);
      setSelectedDivision(null);
    }
  });

  const updateDivisionMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DivisionTemplate.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['divisions'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowDivisionForm(false);
      setSelectedDivision(null);
    }
  });

  const deleteGradeMutation = useMutation({
    mutationFn: async (id) => {
      // Check if grade is being used
      const usersWithGrade = users.filter(u => u.grade_police === grades.find(g => g.id === id)?.nom_grade);
      if (usersWithGrade.length > 0) {
        throw new Error(`Impossible de supprimer ce grade : ${usersWithGrade.length} utilisateur(s) l'utilisent encore.`);
      }
      
      // Log deletion
      await base44.entities.Log.create({
        type_action: 'Suppression',
        entite_cible: 'GradeTemplate',
        id_cible: id,
        details: `Grade supprimé`,
        agent_nom: currentUser?.full_name,
        agent_email: currentUser?.email,
        date_action: new Date().toISOString()
      });
      
      return base44.entities.GradeTemplate.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowGradeForm(false);
      setSelectedGrade(null);
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const deleteDivisionMutation = useMutation({
    mutationFn: async (id) => {
      // Check if division is being used
      const divCode = divisions.find(d => d.id === id)?.code;
      const usersWithDivision = users.filter(u => {
        if (Array.isArray(u.division_police)) {
          return u.division_police.includes(divCode);
        }
        return u.division_police === divCode;
      });
      if (usersWithDivision.length > 0) {
        throw new Error(`Impossible de supprimer cette division : ${usersWithDivision.length} utilisateur(s) y sont affectés.`);
      }
      
      // Log deletion
      await base44.entities.Log.create({
        type_action: 'Suppression',
        entite_cible: 'DivisionTemplate',
        id_cible: id,
        details: `Division supprimée`,
        agent_nom: currentUser?.full_name,
        agent_email: currentUser?.email,
        date_action: new Date().toISOString()
      });
      
      return base44.entities.DivisionTemplate.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['divisions'] });
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      setShowDivisionForm(false);
      setSelectedDivision(null);
    },
    onError: (error) => {
      alert(error.message);
    }
  });

  const handleEditUser = (user) => {
    setSelectedUser(user);
    
    // Calculate current permissions from grade and divisions
    const grade = grades.find(g => g.nom_grade === user.grade_police);
    const userDivisions = Array.isArray(user.division_police) 
      ? user.division_police 
      : (user.division_police ? [user.division_police] : []);
    
    const divisionPermissions = {};
    userDivisions.forEach(divCode => {
      if (divCode) {
        const division = divisions.find(d => d.code === divCode);
        if (division?.permissions_supplementaires) {
          Object.keys(division.permissions_supplementaires).forEach(key => {
            if (division.permissions_supplementaires[key]) {
              divisionPermissions[key] = true;
            }
          });
        }
      }
    });
    
    const calculatedPermissions = {
      ...(grade?.permissions || {}),
      ...divisionPermissions
    };
    
    setFormData({
      prenom: user.prenom || '',
      nom: user.nom || '',
      matricule: user.matricule || '',
      pole: user.pole || 'POLICE',
      grade_police: user.grade_police || '',
      division_police: userDivisions,
      code_acces_mdt: user.code_acces_mdt || '',
      permissions: calculatedPermissions
    });
    setShowUserForm(true);
  };

  const createUserMutation = useMutation({
    mutationFn: async (data) => {
      // Generate email
      const email = `${data.prenom.toLowerCase().replace(/\s/g, '')}.${data.nom.toLowerCase().replace(/\s/g, '')}@lspd.local`;
      
      // Generate access code
      const codeAcces = data.code_acces_mdt || Math.random().toString(36).substring(2, 10).toUpperCase();

      // Get permissions from grade and divisions
      const grade = grades.find(g => g.nom_grade === data.grade_police);
      
      const userDivisions = Array.isArray(data.division_police) 
        ? data.division_police 
        : (data.division_police ? [data.division_police] : []);
      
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

      // Create account
      return await base44.entities.DemandeCompte.create({
        ...data,
        email_genere: email,
        code_acces_mdt: codeAcces,
        statut: 'Validé',
        permissions,
        valide_par: currentUser?.email,
        date_validation: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demandes'] });
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['divisions'] });
      setShowUserForm(false);
      setSelectedUser(null);
    }
  });

  const handleSubmitUser = () => {
    if (!selectedUser) return;

    // If new user (no id)
    if (!selectedUser.id) {
      createUserMutation.mutate(formData);
      return;
    }

    // Get permissions from grade and divisions
    const grade = grades.find(g => g.nom_grade === formData.grade_police);
    
    const userDivisions = Array.isArray(formData.division_police) 
      ? formData.division_police 
      : (formData.division_police ? [formData.division_police] : []);
    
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

    // Prepare update data - ensure division_police is always an array
    const updateData = {
      pole: formData.pole,
      grade_police: formData.grade_police || '',
      division_police: Array.isArray(formData.division_police) ? formData.division_police : (formData.division_police ? [formData.division_police] : []),
      code_acces_mdt: formData.code_acces_mdt,
      permissions
    };

    // Only include prenom/nom/matricule if they exist in formData (for new users)
    if (formData.prenom) updateData.prenom = formData.prenom;
    if (formData.nom) updateData.nom = formData.nom;
    if (formData.matricule) updateData.matricule = formData.matricule;

    updateUserMutation.mutate({
      id: selectedUser.id,
      data: updateData
    });
  };

  const permissionLabels = {
    voir_profils_civils: 'Voir profils civils',
    voir_profils_sensibles: 'Voir profils sensibles',
    creer_rapports: 'Créer rapports',
    modifier_supprimer_rapports: 'Modifier/Supprimer rapports',
    acces_livre_loi: 'Accès livre de loi',
    calculateur_peine: 'Calculateur de peine',
    creer_detention: 'Créer détention',
    cloture_affaire: 'Clôturer affaire',
    creer_avis_recherche: 'Créer avis de recherche',
    acces_panel_enquetes: 'Accès panel enquêtes + preuves',
    creer_dossiers_enquete: 'Créer dossiers d\'enquête',
    messagerie_judiciaire: 'Messagerie judiciaire',
    voir_affaires_globales: 'Voir affaires globales',
    gerer_affectations_agents: 'Gérer affectations agents',
    gerer_grades: 'Gérer grades',
    gerer_divisions: 'Gérer divisions',
    creer_plainte_citoyenne: 'Créer plainte citoyenne',
    voir_plainte_citoyenne: 'Voir plaintes citoyennes'
  };

  const canManageGrades = userPermissions?.gerer_grades || currentUser?.role === 'admin';
  const canManageDivisions = userPermissions?.gerer_divisions || currentUser?.role === 'admin';

  const userColumns = [
    { key: 'matricule', label: 'Matricule', render: (val) => <span className="font-mono text-cyan-400 font-bold">{val}</span> },
    { key: 'prenom', label: 'Nom', render: (val, row) => (
      <div>
        <div className="font-bold text-white">{val} {row.nom}</div>
        <div className="text-xs text-slate-400">{row.email_genere}</div>
      </div>
    )},
    { key: 'pole', label: 'Pôle' },
    { key: 'grade_police', label: 'Grade' },
    { key: 'division_police', label: 'Division', render: (val) => {
      if (Array.isArray(val)) {
        return val.length > 0 ? val.join(', ') : '—';
      }
      return val || '—';
    }},
    { 
      key: 'code_acces_mdt', 
      label: 'Code MDT', 
      render: (val) => <span className="font-mono text-green-400">{val}</span>
    }
  ];

  const gradeColumns = [
    { key: 'nom_grade', label: 'Grade', render: (val) => <span className="font-bold text-cyan-400">{val}</span> },
    { key: 'ordre_hierarchique', label: 'Ordre' },
    { key: 'pole', label: 'Pôle' }
  ];

  const divisionColumns = [
    { key: 'code', label: 'Code', render: (val) => <span className="font-bold text-cyan-400">{val}</span> },
    { key: 'nom_complet', label: 'Nom' },
    { key: 'acces_panel_enquetes', label: 'Panel Enquêtes', render: (val) => val ? '✓' : '—' }
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white mb-2">ADMINISTRATION</h1>
        <p className="text-slate-400">Gestion hiérarchique, grades, divisions et permissions</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <EnergyButton 
          variant={activeTab === 'users' ? 'primary' : 'danger'} 
          onClick={() => setActiveTab('users')}
          icon={Users}
        >
          Utilisateurs
        </EnergyButton>
        {canManageGrades && (
          <EnergyButton 
            variant={activeTab === 'grades' ? 'primary' : 'danger'} 
            onClick={() => setActiveTab('grades')}
            icon={Award}
          >
            Grades
          </EnergyButton>
        )}
        {canManageDivisions && (
          <EnergyButton 
            variant={activeTab === 'divisions' ? 'primary' : 'danger'} 
            onClick={() => setActiveTab('divisions')}
            icon={Building}
          >
            Divisions
          </EnergyButton>
        )}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <>
          <div className="flex justify-end mb-4">
            <EnergyButton variant="success" icon={Plus} onClick={() => { setSelectedUser({ prenom: '', nom: '', matricule: '', pole: 'POLICE', grade_police: '', division_police: [], code_acces_mdt: '' }); setFormData({ prenom: '', nom: '', matricule: '', pole: 'POLICE', grade_police: '', division_police: [], code_acces_mdt: '' }); setShowUserForm(true); }}>
              Nouveau Compte
            </EnergyButton>
          </div>
          <HolographicCard title="Utilisateurs" icon={Users} glowColor="cyan">
            <HolographicTable columns={userColumns} data={users} onRowClick={handleEditUser} />
          </HolographicCard>
        </>
      )}

      {/* Grades Tab */}
      {activeTab === 'grades' && canManageGrades && (
        <>
          <div className="flex justify-end">
            <EnergyButton variant="success" icon={Plus} onClick={() => { setSelectedGrade(null); setShowGradeForm(true); }}>
              Nouveau Grade
            </EnergyButton>
          </div>
          <HolographicCard title="Grades" icon={Award} glowColor="gold">
            <HolographicTable columns={gradeColumns} data={grades} onRowClick={(g) => { setSelectedGrade(g); setShowGradeForm(true); }} />
          </HolographicCard>
        </>
      )}

      {/* Divisions Tab */}
      {activeTab === 'divisions' && canManageDivisions && (
        <>
          <div className="flex justify-end">
            <EnergyButton variant="success" icon={Plus} onClick={() => { setSelectedDivision(null); setShowDivisionForm(true); }}>
              Nouvelle Division
            </EnergyButton>
          </div>
          <HolographicCard title="Divisions" icon={Building} glowColor="purple">
            <HolographicTable columns={divisionColumns} data={divisions} onRowClick={(d) => { setSelectedDivision(d); setShowDivisionForm(true); }} />
          </HolographicCard>
        </>
      )}

      {/* User Form Modal */}
      {showUserForm && selectedUser && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowUserForm(false)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="bg-slate-900 border border-cyan-500/30 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">{selectedUser.id ? `Configuration - ${selectedUser.prenom} ${selectedUser.nom}` : 'Nouveau Compte'}</h2>
              <button onClick={() => setShowUserForm(false)}>
                <X className="w-6 h-6 text-slate-400 hover:text-white" />
              </button>
            </div>

            {selectedUser.id && (
              <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Email:</span>
                    <span className="ml-2 text-white font-mono">{selectedUser.email_genere}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Matricule:</span>
                    <span className="ml-2 text-cyan-400 font-mono">{selectedUser.matricule}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {!selectedUser.id && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Prénom *</Label>
                    <Input
                      value={formData.prenom || ''}
                      onChange={(e) => setFormData({...formData, prenom: e.target.value})}
                      className="bg-slate-800 border-cyan-500/30 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label>Nom *</Label>
                    <Input
                      value={formData.nom || ''}
                      onChange={(e) => setFormData({...formData, nom: e.target.value})}
                      className="bg-slate-800 border-cyan-500/30 text-white"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Matricule *</Label>
                    <Input
                      value={formData.matricule || ''}
                      onChange={(e) => setFormData({...formData, matricule: e.target.value})}
                      className="bg-slate-800 border-cyan-500/30 text-white"
                      required
                    />
                  </div>
                  <div className="col-span-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3">
                    <p className="text-sm text-cyan-400">
                      <strong>Email auto-généré:</strong> {formData.prenom && formData.nom ? `${formData.prenom.toLowerCase().replace(/\s/g, '')}.${formData.nom.toLowerCase().replace(/\s/g, '')}@lspd.local` : 'prenom.nom@lspd.local'}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <Label>PÔLE</Label>
                <select
                  value={formData.pole}
                  onChange={(e) => setFormData({...formData, pole: e.target.value})}
                  className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-2 text-white"
                >
                  <option value="POLICE">POLICE</option>
                  <option value="AVOCAT">AVOCAT</option>
                  <option value="PROCUREUR">PROCUREUR</option>
                  <option value="JUGE">JUGE</option>
                </select>
              </div>

              {formData.pole === 'POLICE' && (
               <>
                 <div>
                   <Label>GRADE</Label>
                   <select
                     value={formData.grade_police}
                     onChange={(e) => {
                       const newGrade = e.target.value;
                       const grade = grades.find(g => g.nom_grade === newGrade);

                       // Recalculate permissions with new grade
                       const userDivisions = Array.isArray(formData.division_police) 
                         ? formData.division_police 
                         : [];

                       const divisionPermissions = {};
                       userDivisions.forEach(divCode => {
                         if (divCode) {
                           const division = divisions.find(d => d.code === divCode);
                           if (division?.permissions_supplementaires) {
                             Object.keys(division.permissions_supplementaires).forEach(key => {
                               if (division.permissions_supplementaires[key]) {
                                 divisionPermissions[key] = true;
                               }
                             });
                           }
                         }
                       });

                       const newPermissions = {
                         ...(grade?.permissions || {}),
                         ...divisionPermissions
                       };

                       setFormData({
                         ...formData, 
                         grade_police: newGrade,
                         permissions: newPermissions
                       });
                     }}
                     className="w-full bg-slate-800 border border-cyan-500/30 rounded-lg px-4 py-2 text-white"
                   >
                     <option value="">Sélectionner un grade</option>
                     {grades.filter(g => g.pole === 'POLICE').map(g => (
                       <option key={g.id} value={g.nom_grade}>{g.nom_grade}</option>
                     ))}
                   </select>
                 </div>

                 <div>
                   <Label>DIVISIONS</Label>
                   <MultiDivisionSelector
                     selectedDivisions={formData.division_police}
                     onChange={(newDivisions) => {
                       // Recalculate permissions with new divisions
                       const grade = grades.find(g => g.nom_grade === formData.grade_police);

                       const divisionPermissions = {};
                       newDivisions.forEach(divCode => {
                         if (divCode) {
                           const division = divisions.find(d => d.code === divCode);
                           if (division?.permissions_supplementaires) {
                             Object.keys(division.permissions_supplementaires).forEach(key => {
                               if (division.permissions_supplementaires[key]) {
                                 divisionPermissions[key] = true;
                               }
                             });
                           }
                         }
                       });

                       const newPermissions = {
                         ...(grade?.permissions || {}),
                         ...divisionPermissions
                       };

                       setFormData({
                         ...formData, 
                         division_police: newDivisions,
                         permissions: newPermissions
                       });
                     }}
                     availableDivisions={divisions}
                   />
                 </div>

               </>
              )}

              {/* Photo Profile */}
              <div className="border-t border-cyan-500/20 pt-4">
                <Label className="mb-3 block">Photo de Profil</Label>
                <div className="flex items-center gap-4">
                  {selectedUser.photo_profil_url ? (
                    <img 
                      src={selectedUser.photo_profil_url} 
                      alt="Profile" 
                      className="w-20 h-20 rounded-xl object-cover border-2 border-cyan-500/30"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-2xl font-black text-white">
                      {selectedUser.prenom?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="text-xs text-slate-400">
                    Peut être ajoutée lors de l'inscription
                  </div>
                </div>
              </div>

              {/* Permissions Section */}
              <div className="border-t border-cyan-500/20 pt-4 space-y-4">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-purple-400">Permissions Actives</h3>
                </div>
                <div className="bg-slate-800/50 border border-purple-500/20 rounded-lg p-4">
                  <p className="text-xs text-slate-400 mb-3">
                    Permissions calculées automatiquement depuis le grade et les divisions
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.keys(formData.permissions || {}).filter(key => formData.permissions[key]).map(key => (
                      <div key={key} className="flex items-center gap-2 text-xs text-emerald-400">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {permissionLabels[key]}
                      </div>
                    ))}
                    {(!formData.permissions || Object.keys(formData.permissions).filter(key => formData.permissions[key]).length === 0) && (
                      <div className="col-span-3 text-center text-slate-500 text-xs py-2">
                        Aucune permission active
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* MDT Access Code Section */}
              <div className="border-t border-cyan-500/20 pt-4 space-y-4">
                <div className="flex items-center gap-2 mb-3">
                  <Key className="w-5 h-5 text-amber-400" />
                  <h3 className="text-lg font-bold text-amber-400">Code d'Accès MDT</h3>
                </div>

                <div>
                  <Label className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-cyan-400" />
                    Code Personnel
                  </Label>
                  <Input
                    type="text"
                    value={formData.code_acces_mdt}
                    onChange={(e) => setFormData({...formData, code_acces_mdt: e.target.value})}
                    placeholder="Modifier le code d'accès"
                    className="bg-slate-800 border-cyan-500/30 text-white"
                  />
                  <p className="text-xs text-slate-500 mt-1">Code requis pour accéder au MDT</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <EnergyButton onClick={handleSubmitUser} variant="success" icon={Save} className="flex-1" disabled={!selectedUser.id && (!formData.prenom || !formData.nom || !formData.matricule)}>
                  {selectedUser.id ? 'Enregistrer' : 'Créer le Compte'}
                </EnergyButton>
                <EnergyButton onClick={() => setShowUserForm(false)} variant="danger" icon={X} className="flex-1">
                  Annuler
                </EnergyButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Grade Form Modal */}
      {showGradeForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowGradeForm(false)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="bg-slate-900 border border-cyan-500/30 rounded-xl p-6 max-w-5xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold text-white mb-6">{selectedGrade ? `Modifier ${selectedGrade.nom_grade}` : 'Nouveau Grade'}</h2>
            
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Nom du Grade *</Label>
                  <Input
                    value={selectedGrade?.nom_grade || ''}
                    onChange={(e) => setSelectedGrade({...selectedGrade, nom_grade: e.target.value})}
                    className="bg-slate-800 border-cyan-500/30 text-white"
                  />
                </div>
                <div>
                  <Label>Ordre Hiérarchique *</Label>
                  <Input
                    type="number"
                    value={selectedGrade?.ordre_hierarchique || 1}
                    onChange={(e) => setSelectedGrade({...selectedGrade, ordre_hierarchique: parseInt(e.target.value)})}
                    className="bg-slate-800 border-cyan-500/30 text-white"
                  />
                </div>
                <div>
                  <Label>Pôle</Label>
                  <select
                    value={selectedGrade?.pole || 'POLICE'}
                    onChange={(e) => setSelectedGrade({...selectedGrade, pole: e.target.value})}
                    className="w-full h-10 bg-slate-800 border border-cyan-500/30 rounded-lg px-4 text-white"
                  >
                    <option value="POLICE">POLICE</option>
                    <option value="AVOCAT">AVOCAT</option>
                    <option value="PROCUREUR">PROCUREUR</option>
                    <option value="JUGE">JUGE</option>
                  </select>
                </div>
              </div>

              <div>
                <Label className="mb-3 block">Permissions du Grade</Label>
                <div className="grid grid-cols-3 gap-3">
                  {Object.keys(permissionLabels).map(key => (
                    <label key={key} className="flex items-center gap-2 bg-slate-800/50 border border-cyan-500/20 rounded-lg p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedGrade?.permissions?.[key] || false}
                        onChange={(e) => setSelectedGrade({
                          ...selectedGrade,
                          permissions: {
                            ...(selectedGrade?.permissions || {}),
                            [key]: e.target.checked
                          }
                        })}
                        className="w-4 h-4"
                      />
                      <span className="text-xs text-slate-300">{permissionLabels[key]}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                {selectedGrade?.id && (
                  <EnergyButton
                    onClick={() => {
                      if (confirm(`Êtes-vous sûr de vouloir supprimer le grade "${selectedGrade.nom_grade}" ?`)) {
                        deleteGradeMutation.mutate(selectedGrade.id);
                      }
                    }}
                    variant="danger"
                    icon={Trash2}
                  >
                    Supprimer
                  </EnergyButton>
                )}
                <EnergyButton
                  onClick={() => {
                    if (selectedGrade?.id) {
                      updateGradeMutation.mutate({ id: selectedGrade.id, data: selectedGrade });
                    } else {
                      createGradeMutation.mutate(selectedGrade);
                    }
                  }}
                  variant="success"
                  icon={Save}
                  className="flex-1"
                >
                  {selectedGrade?.id ? 'Mettre à Jour' : 'Créer'}
                </EnergyButton>
                <EnergyButton onClick={() => setShowGradeForm(false)} variant="danger" icon={X} className="flex-1">
                  Annuler
                </EnergyButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Division Form Modal */}
      {showDivisionForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowDivisionForm(false)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="bg-slate-900 border border-cyan-500/30 rounded-xl p-6 max-w-5xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold text-white mb-6">{selectedDivision ? `Modifier ${selectedDivision.code}` : 'Nouvelle Division'}</h2>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Code *</Label>
                  <Input
                    value={selectedDivision?.code || ''}
                    onChange={(e) => setSelectedDivision({...selectedDivision, code: e.target.value})}
                    className="bg-slate-800 border-cyan-500/30 text-white"
                  />
                </div>
                <div>
                  <Label>Nom Complet *</Label>
                  <Input
                    value={selectedDivision?.nom_complet || ''}
                    onChange={(e) => setSelectedDivision({...selectedDivision, nom_complet: e.target.value})}
                    className="bg-slate-800 border-cyan-500/30 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedDivision?.acces_panel_enquetes || false}
                    onChange={(e) => setSelectedDivision({...selectedDivision, acces_panel_enquetes: e.target.checked})}
                    className="w-5 h-5"
                  />
                  <span className="font-bold text-amber-400">Accès Panel Enquêtes (réservé GND & DD)</span>
                </label>
              </div>

              <div>
                <Label className="mb-3 block">Permissions Supplémentaires</Label>
                <div className="grid grid-cols-3 gap-3">
                  {Object.keys(permissionLabels).filter(k => k !== 'gerer_grades' && k !== 'gerer_divisions' && k !== 'gerer_affectations_agents').map(key => (
                    <label key={key} className="flex items-center gap-2 bg-slate-800/50 border border-cyan-500/20 rounded-lg p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDivision?.permissions_supplementaires?.[key] || false}
                        onChange={(e) => setSelectedDivision({
                          ...selectedDivision,
                          permissions_supplementaires: {
                            ...(selectedDivision?.permissions_supplementaires || {}),
                            [key]: e.target.checked
                          }
                        })}
                        className="w-4 h-4"
                      />
                      <span className="text-xs text-slate-300">{permissionLabels[key]}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                {selectedDivision?.id && (
                  <EnergyButton
                    onClick={() => {
                      if (confirm(`Êtes-vous sûr de vouloir supprimer la division "${selectedDivision.code}" ?`)) {
                        deleteDivisionMutation.mutate(selectedDivision.id);
                      }
                    }}
                    variant="danger"
                    icon={Trash2}
                  >
                    Supprimer
                  </EnergyButton>
                )}
               <EnergyButton
                 onClick={() => {
                   if (!selectedDivision) return;
                   if (selectedDivision.id) {
                     updateDivisionMutation.mutate({ id: selectedDivision.id, data: selectedDivision });
                   } else {
                     createDivisionMutation.mutate(selectedDivision);
                   }
                 }}
                 variant="success"
                 icon={Save}
                 className="flex-1"
               >
                 {selectedDivision?.id ? 'Mettre à Jour' : 'Créer'}
               </EnergyButton>
                <EnergyButton onClick={() => setShowDivisionForm(false)} variant="danger" icon={X} className="flex-1">
                  Annuler
                </EnergyButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}