import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Calendar, User, MapPin, AlertCircle, Image as ImageIcon, Printer, FileText } from 'lucide-react';
import EnergyButton from './EnergyButton';

export default function PlainteOfficielle({ plainte, onClose }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm overflow-y-auto p-6"
    >
      <div className="max-w-5xl mx-auto">
        {/* Actions Bar */}
        <div className="flex justify-end gap-3 mb-4 print:hidden">
          <EnergyButton variant="primary" icon={Printer} onClick={handlePrint}>
            Imprimer / PDF
          </EnergyButton>
          <EnergyButton variant="danger" onClick={onClose}>
            Fermer
          </EnergyButton>
        </div>

        {/* Document Officiel */}
        <div className="bg-white text-black p-12 shadow-2xl print:shadow-none">
          {/* En-tête Officiel */}
          <div className="border-b-4 border-amber-600 pb-6 mb-8">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-16 h-16 bg-amber-600 rounded-full flex items-center justify-center">
                    <AlertCircle className="w-10 h-10 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-black text-amber-600">LOS SANTOS POLICE DEPARTMENT</h1>
                    <p className="text-sm text-gray-600 font-semibold">DÉPÔT DE PLAINTE OFFICIEL</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-amber-600 text-white px-4 py-2 rounded font-bold text-lg">
                  {plainte.numero}
                </div>
                <p className="text-xs text-gray-500 mt-1">Numéro de Référence</p>
              </div>
            </div>
          </div>

          {/* Bandeau Affaire */}
          {plainte.affaire_id && (
            <div className="bg-red-100 border-l-4 border-red-500 p-4 mb-6">
              <p className="font-bold text-red-900">
                RATTACHÉ À UNE AFFAIRE JUDICIAIRE
              </p>
            </div>
          )}

          {/* Informations Administratives */}
          <div className="grid grid-cols-2 gap-6 mb-8 bg-gray-50 p-6 rounded">
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Type de Plainte</p>
              <p className="font-bold text-lg text-amber-600">{plainte.type}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Date des Faits</p>
              <p className="font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(plainte.date_faits).toLocaleString('fr-FR')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Date de Dépôt</p>
              <p className="font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(plainte.date_depot).toLocaleString('fr-FR')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Agent Récepteur</p>
              <p className="font-semibold flex items-center gap-2">
                <User className="w-4 h-4" />
                {plainte.agent_receveur}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Lieu des Faits</p>
              <p className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {plainte.lieu_faits || 'Non spécifié'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Statut</p>
              <span className={`inline-block px-3 py-1 rounded font-bold text-sm ${
                plainte.statut === 'Affaire créée' ? 'bg-green-200 text-green-900' :
                plainte.statut === 'Enquête ouverte' ? 'bg-blue-200 text-blue-900' :
                plainte.statut === 'En traitement DD' ? 'bg-yellow-200 text-yellow-900' :
                'bg-red-200 text-red-900'
              }`}>
                {plainte.statut}
              </span>
            </div>
          </div>

          {/* Section Plaignant */}
          <div className="mb-8">
            <h2 className="text-xl font-black text-amber-600 border-b-2 border-amber-600 pb-2 mb-4">
              IDENTITÉ DU PLAIGNANT
            </h2>
            <div className="bg-gray-50 p-6 rounded">
              <p className="text-lg font-bold text-gray-900">{plainte.plaignant_nom}</p>
              {plainte.plaignant_id && (
                <p className="text-sm text-gray-600">ID: {plainte.plaignant_id}</p>
              )}
            </div>
          </div>

          {/* Section Personne Mise en Cause */}
          {plainte.contre_nom && (
            <div className="mb-8">
              <h2 className="text-xl font-black text-red-600 border-b-2 border-red-600 pb-2 mb-4">
                PERSONNE MISE EN CAUSE
              </h2>
              <div className="bg-red-50 p-6 rounded border-l-4 border-red-600">
                <p className="text-lg font-bold text-gray-900">{plainte.contre_nom}</p>
                {plainte.contre_id && (
                  <p className="text-sm text-gray-600">ID: {plainte.contre_id}</p>
                )}
              </div>
            </div>
          )}

          {/* Section Description */}
          <div className="mb-8">
            <h3 className="text-lg font-bold text-amber-600 mb-3 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              DESCRIPTION DES FAITS
            </h3>
            <div className="bg-gray-50 p-6 rounded border-l-4 border-amber-600">
              <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                {plainte.description}
              </p>
            </div>
          </div>

          {/* Section Preuves */}
          {plainte.preuves_fournies && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-amber-600 mb-3">PREUVES FOURNIES</h3>
              <div className="bg-blue-50 p-6 rounded border-l-4 border-blue-500">
                <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                  {plainte.preuves_fournies}
                </p>
              </div>
            </div>
          )}

          {/* Section Photos */}
          {plainte.photos && plainte.photos.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-amber-600 mb-3 flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                PIÈCES PHOTOGRAPHIQUES ({plainte.photos.length})
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {plainte.photos.map((photo, idx) => (
                  <div key={idx} className="border-2 border-gray-300 rounded overflow-hidden">
                    <img src={photo.url} alt={`Preuve ${idx + 1}`} className="w-full h-64 object-cover" />
                    {photo.description && (
                      <div className="bg-gray-100 p-3 border-t-2 border-gray-300">
                        <p className="text-sm text-gray-700">
                          <strong>Description :</strong> {photo.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Ajoutée le {new Date(photo.uploaded_at).toLocaleString('fr-FR')}
                          {photo.uploaded_by && ` par ${photo.uploaded_by}`}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section Témoins */}
          {plainte.temoins && plainte.temoins.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-amber-600 mb-3">TÉMOINS</h3>
              <div className="bg-gray-50 p-4 rounded">
                <ul className="list-disc list-inside space-y-1">
                  {plainte.temoins.map((temoin, idx) => (
                    <li key={idx} className="text-gray-800">{temoin}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Conclusion */}
          <div className="border-t-4 border-amber-600 pt-6 mt-12">
            <div className="bg-amber-50 p-4 rounded mb-6">
              <p className="text-sm text-gray-700">
                <strong>Note :</strong> Le plaignant déclare que les informations fournies ci-dessus sont exactes 
                et véridiques. Toute fausse déclaration est passible de poursuites judiciaires.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Agent Récepteur</p>
                <p className="font-bold text-amber-600">{plainte.agent_receveur}</p>
                <p className="text-sm text-gray-600">Los Santos Police Department</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Date de Création</p>
                <p className="font-semibold">{new Date(plainte.created_date).toLocaleString('fr-FR')}</p>
              </div>
            </div>
            <div className="mt-6 text-center text-xs text-gray-500">
              <p>Document officiel confidentiel — Los Santos Police Department</p>
              <p>Toute reproduction ou divulgation non autorisée est strictement interdite</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}