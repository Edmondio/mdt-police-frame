import { base44 } from '@/api/base44Client';

/**
 * Helper pour créer des logs détaillés dans l'application
 */
export const createLog = async ({
  typeAction,
  entiteCible,
  idCible,
  numeroCible,
  details,
  champsModifies = null,
  metadata = {},
  niveauGravite = 'Info',
  user
}) => {
  try {
    const userDivision = Array.isArray(user?.division_police) 
      ? user.division_police.join(', ')
      : user?.division_police || 'N/A';

    await base44.entities.Log.create({
      type_action: typeAction,
      entite_cible: entiteCible,
      id_cible: idCible,
      numero_cible: numeroCible,
      details,
      champs_modifies: champsModifies,
      agent_nom: user?.full_name || user?.nom || 'Inconnu',
      agent_email: user?.email || user?.email_genere || 'inconnu@mdt.sa',
      agent_pole: user?.pole || 'N/A',
      agent_grade: user?.grade_police || 'N/A',
      agent_division: userDivision,
      date_action: new Date().toISOString(),
      metadata,
      niveau_gravite: niveauGravite
    });
  } catch (error) {
    console.error('Erreur lors de la création du log:', error);
  }
};

/**
 * Helper pour logger une création
 */
export const logCreation = async (entite, data, user) => {
  await createLog({
    typeAction: 'Création',
    entiteCible: entite,
    idCible: data.id,
    numeroCible: data.numero || data.matricule || data.plaque || data.nom,
    details: `Création de ${entite}: ${data.numero || data.titre || data.nom || data.id}`,
    user,
    niveauGravite: 'Info'
  });
};

/**
 * Helper pour logger une modification avec détails des champs
 */
export const logModification = async (entite, idCible, numeroCible, ancienneDonnee, nouvelleDonnee, user) => {
  const champsModifies = [];
  
  // Comparer les anciennes et nouvelles valeurs
  Object.keys(nouvelleDonnee).forEach(key => {
    if (ancienneDonnee[key] !== nouvelleDonnee[key] && key !== 'updated_date') {
      champsModifies.push({
        champ: key,
        ancienne_valeur: String(ancienneDonnee[key] || ''),
        nouvelle_valeur: String(nouvelleDonnee[key] || '')
      });
    }
  });

  if (champsModifies.length > 0) {
    await createLog({
      typeAction: 'Modification',
      entiteCible: entite,
      idCible,
      numeroCible,
      details: `Modification de ${entite} ${numeroCible}: ${champsModifies.length} champ(s) modifié(s)`,
      champsModifies,
      user,
      niveauGravite: 'Info'
    });
  }
};

/**
 * Helper pour logger une consultation
 */
export const logConsultation = async (entite, idCible, numeroCible, user) => {
  await createLog({
    typeAction: 'Consultation',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Consultation de ${entite} ${numeroCible}`,
    user,
    niveauGravite: 'Info'
  });
};

/**
 * Helper pour logger une transmission
 */
export const logTransmission = async (entite, idCible, numeroCible, de, vers, user) => {
  await createLog({
    typeAction: 'Transmission',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Transmission de ${entite} ${numeroCible} de ${de} vers ${vers}`,
    metadata: { de, vers },
    user,
    niveauGravite: 'Attention'
  });
};

/**
 * Helper pour logger une validation
 */
export const logValidation = async (entite, idCible, numeroCible, statutAvant, statutApres, user) => {
  await createLog({
    typeAction: 'Validation',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Validation de ${entite} ${numeroCible}`,
    metadata: { statut_avant: statutAvant, statut_apres: statutApres },
    user,
    niveauGravite: 'Attention'
  });
};

/**
 * Helper pour logger un refus
 */
export const logRefus = async (entite, idCible, numeroCible, motif, user) => {
  await createLog({
    typeAction: 'Refus',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Refus de ${entite} ${numeroCible}: ${motif}`,
    metadata: { commentaire: motif },
    user,
    niveauGravite: 'Attention'
  });
};

/**
 * Helper pour logger une suppression
 */
export const logSuppression = async (entite, idCible, numeroCible, user) => {
  await createLog({
    typeAction: 'Suppression',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Suppression de ${entite} ${numeroCible}`,
    user,
    niveauGravite: 'Critique'
  });
};

/**
 * Helper pour logger une connexion
 */
export const logConnexion = async (user, succes = true) => {
  await createLog({
    typeAction: succes ? 'Connexion' : 'Tentative Accès Refusée',
    entiteCible: 'Système',
    idCible: 'MDT',
    details: succes ? `Connexion réussie de ${user?.full_name}` : `Tentative de connexion échouée pour ${user?.email}`,
    user,
    niveauGravite: succes ? 'Info' : 'Critique'
  });
};

/**
 * Helper pour logger une déconnexion
 */
export const logDeconnexion = async (user) => {
  await createLog({
    typeAction: 'Déconnexion',
    entiteCible: 'Système',
    idCible: 'MDT',
    details: `Déconnexion de ${user?.full_name}`,
    user,
    niveauGravite: 'Info'
  });
};

/**
 * Helper pour logger un upload de fichier
 */
export const logUploadFichier = async (entite, idCible, numeroCible, nomFichier, user) => {
  await createLog({
    typeAction: 'Upload Fichier',
    entiteCible: entite,
    idCible,
    numeroCible,
    details: `Upload de fichier "${nomFichier}" sur ${entite} ${numeroCible}`,
    user,
    niveauGravite: 'Info'
  });
};

/**
 * Helper pour logger une génération de document
 */
export const logGenerationDocument = async (typeDocument, idCible, numeroCible, user) => {
  await createLog({
    typeAction: 'Génération Document',
    entiteCible: typeDocument,
    idCible,
    numeroCible,
    details: `Génération de document ${typeDocument} ${numeroCible}`,
    user,
    niveauGravite: 'Info'
  });
};