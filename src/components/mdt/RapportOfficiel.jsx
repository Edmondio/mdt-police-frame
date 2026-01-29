import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Calendar, User, MapPin, FileText, Image as ImageIcon, Printer } from 'lucide-react';
import EnergyButton from './EnergyButton';

export default function RapportOfficiel({ rapport, onClose, onPrint }) {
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
          <div className="border-b-4 border-blue-900 pb-6 mb-8">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-16 h-16 bg-blue-900 rounded-full flex items-center justify-center">
                    <Shield className="w-10 h-10 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-black text-blue-900">LOS SANTOS POLICE DEPARTMENT</h1>
                    <p className="text-sm text-gray-600 font-semibold">RAPPORT D'INTERVENTION OFFICIEL</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-blue-900 text-white px-4 py-2 rounded font-bold text-lg">
                  {rapport.numero}
                </div>
                <p className="text-xs text-gray-500 mt-1">Numéro de Référence</p>
              </div>
            </div>
          </div>

          {/* Bandeau Affaire (si applicable) */}
          {rapport.affaire_numero && (
            <div className="bg-amber-100 border-l-4 border-amber-500 p-4 mb-6">
              <p className="font-bold text-amber-900">
                RATTACHÉ À L'AFFAIRE JUDICIAIRE : {rapport.affaire_numero}
              </p>
            </div>
          )}

          {/* Informations Administratives */}
          <div className="grid grid-cols-2 gap-6 mb-8 bg-gray-50 p-6 rounded">
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Type de Rapport</p>
              <p className="font-bold text-lg text-blue-900">{rapport.type}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Date d'Intervention</p>
              <p className="font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(rapport.date_intervention).toLocaleString('fr-FR')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Agent Rédacteur</p>
              <p className="font-semibold flex items-center gap-2">
                <User className="w-4 h-4" />
                {rapport.agent_nom}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Lieu</p>
              <p className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {rapport.lieu || 'Non spécifié'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Statut</p>
              <span className={`inline-block px-3 py-1 rounded font-bold text-sm ${
                rapport.statut === 'Validé' ? 'bg-green-200 text-green-900' :
                rapport.statut === 'Soumis' ? 'bg-blue-200 text-blue-900' :
                'bg-gray-200 text-gray-900'
              }`}>
                {rapport.statut}
              </span>
            </div>
          </div>

          {/* Titre */}
          <div className="mb-6">
            <h2 className="text-2xl font-black text-blue-900 border-b-2 border-blue-900 pb-2 mb-4">
              {rapport.titre}
            </h2>
          </div>

          {/* Section Description */}
          <div className="mb-8">
            <h3 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              DESCRIPTION DÉTAILLÉE DES FAITS
            </h3>
            <div className="bg-gray-50 p-6 rounded border-l-4 border-blue-900">
              <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                {rapport.description}
              </p>
            </div>
          </div>

          {/* Section Notes */}
          {rapport.notes && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-blue-900 mb-3">NOTES COMPLÉMENTAIRES</h3>
              <div className="bg-yellow-50 p-6 rounded border-l-4 border-yellow-500">
                <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                  {rapport.notes}
                </p>
              </div>
            </div>
          )}

          {/* Section Photos/Preuves */}
          {rapport.photos && rapport.photos.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                PIÈCES PHOTOGRAPHIQUES ({rapport.photos.length})
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {rapport.photos.map((photo, idx) => (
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

          {/* Conclusion */}
          <div className="border-t-4 border-blue-900 pt-6 mt-12">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Signature Électronique</p>
                <p className="font-bold text-blue-900">{rapport.agent_nom}</p>
                <p className="text-sm text-gray-600">Agent Rédacteur</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Date de Rédaction</p>
                <p className="font-semibold">{new Date(rapport.created_date).toLocaleString('fr-FR')}</p>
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