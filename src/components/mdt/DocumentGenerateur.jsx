import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Shield, Calendar, User, MapPin, FileText, Image as ImageIcon, Printer, Download, Lock, X } from 'lucide-react';
import EnergyButton from './EnergyButton';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export default function DocumentGenerateur({ 
  type = 'rapport', // rapport, plainte, enquete, affaire
  data, 
  onClose,
  isLocked = false 
}) {
  const documentRef = useRef(null);
  const [generating, setGenerating] = React.useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    setGenerating(true);
    try {
      const element = documentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`${data.numero || 'document'}_${Date.now()}.pdf`);
    } catch (err) {
      console.error('Erreur génération PDF:', err);
      alert('Erreur lors de la génération du PDF');
    } finally {
      setGenerating(false);
    }
  };

  const getTypeConfig = () => {
    switch(type) {
      case 'rapport':
        return {
          color: 'blue',
          title: 'RAPPORT OFFICIEL',
          icon: FileText
        };
      case 'plainte':
        return {
          color: 'amber',
          title: 'DÉPÔT DE PLAINTE OFFICIEL',
          icon: FileText
        };
      case 'enquete':
        return {
          color: 'purple',
          title: 'DOSSIER D\'ENQUÊTE',
          icon: FileText
        };
      case 'affaire':
        return {
          color: 'red',
          title: 'AFFAIRE JUDICIAIRE',
          icon: FileText
        };
      case 'casier':
        return {
          color: 'red',
          title: 'CASIER JUDICIAIRE',
          icon: Shield
        };
      default:
        return {
          color: 'blue',
          title: 'DOCUMENT OFFICIEL',
          icon: FileText
        };
    }
  };

  const config = getTypeConfig();
  const colorClass = {
    blue: { bg: 'bg-blue-900', border: 'border-blue-900', text: 'text-blue-900' },
    amber: { bg: 'bg-amber-600', border: 'border-amber-600', text: 'text-amber-600' },
    purple: { bg: 'bg-purple-900', border: 'border-purple-900', text: 'text-purple-900' },
    red: { bg: 'bg-red-900', border: 'border-red-900', text: 'text-red-900' }
  }[config.color];

  // Generate QR Code data URL
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=MDT-${data.numero || data.id}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm overflow-y-auto p-6"
    >
      <div className="max-w-5xl mx-auto">
        {/* Actions Bar */}
        <div className="flex justify-between items-center gap-3 mb-4 print:hidden">
          <div className="flex items-center gap-2">
            {isLocked && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-500/20 border border-red-500/50 rounded-lg">
                <Lock className="w-4 h-4 text-red-400" />
                <span className="text-sm text-red-400 font-bold">Document Verrouillé</span>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <EnergyButton 
              variant="primary" 
              icon={Download} 
              onClick={handleExportPDF}
              disabled={generating}
            >
              {generating ? 'Génération...' : 'Export PDF'}
            </EnergyButton>
            <EnergyButton variant="success" icon={Printer} onClick={handlePrint}>
              Imprimer
            </EnergyButton>
            <EnergyButton variant="danger" icon={X} onClick={onClose}>
              Fermer
            </EnergyButton>
          </div>
        </div>

        {/* Document A4 */}
        <div 
          ref={documentRef}
          className="bg-white text-black shadow-2xl print:shadow-none relative overflow-hidden"
          style={{ 
            width: '210mm',
            minHeight: '297mm',
            padding: '20mm',
            margin: '0 auto'
          }}
        >
          {/* Filigrane */}
          <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
            <div className="text-9xl font-black rotate-[-45deg] text-gray-400">
              LSPD
            </div>
          </div>

          {/* En-tête Officiel */}
          <div className={`border-b-4 ${colorClass.border} pb-6 mb-8 relative`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f605a1d62a0b80de96bb2/12aaee6f2_Hg0h0Ux.png"
                    alt="LSPD Logo"
                    className="w-32 h-32 object-contain"
                  />
                  <div>
                    <h1 className="text-2xl font-black text-gray-900">
                      LOS SANTOS POLICE DEPARTMENT
                    </h1>
                    <p className="text-xs text-gray-600 font-semibold uppercase">
                      État de San Andreas — Division Métropolitaine
                    </p>
                    <p className={`text-sm ${colorClass.text} font-bold mt-1`}>
                      {config.title}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* QR Code */}
              <div className="text-center">
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code" 
                  className="w-24 h-24 border-2 border-gray-300 rounded"
                />
                <p className="text-xs text-gray-500 mt-1">Vérification MDT</p>
              </div>
            </div>

            {/* Numéro de dossier */}
            <div className="mt-4 flex items-center justify-between">
              <div className={`${colorClass.bg} text-white px-6 py-3 rounded-lg font-bold text-xl shadow-md`}>
                {data.numero || 'N/A'}
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold">Date de création</p>
                <p className="text-sm font-semibold">
                  {new Date(data.created_date || Date.now()).toLocaleString('fr-FR')}
                </p>
              </div>
            </div>
          </div>

          {/* Classification */}
          {isLocked && (
            <div className="bg-red-100 border-l-4 border-red-600 p-4 mb-6">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-red-600" />
                <p className="font-bold text-red-900">
                  DOCUMENT VERROUILLÉ — PROTECTION JUDICIAIRE ACTIVE
                </p>
              </div>
            </div>
          )}

          {/* Contenu dynamique selon le type */}
          {type === 'rapport' && <RapportContent data={data} colorClass={colorClass} />}
          {type === 'plainte' && <PlainteContent data={data} colorClass={colorClass} />}
          {type === 'enquete' && <EnqueteContent data={data} colorClass={colorClass} />}
          {type === 'affaire' && <AffaireContent data={data} colorClass={colorClass} />}
          {type === 'casier' && <CasierContent data={data} colorClass={colorClass} />}

          {/* Pied de page officiel */}
          <div className={`border-t-4 ${colorClass.border} pt-6 mt-12`}>
            <div className="grid grid-cols-2 gap-8 mb-4">
              <div>
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Signature Électronique</p>
                <p className={`font-bold ${colorClass.text} text-lg`}>
                  {data.agent_nom || data.enqueteur_nom || data.agent_responsable || 'N/A'}
                </p>
                <p className="text-sm text-gray-600">Los Santos Police Department</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold mb-2">Date de génération</p>
                <p className="font-semibold">{new Date().toLocaleString('fr-FR')}</p>
                <p className="text-xs text-gray-500 mt-1">Version 1.0 — Officielle</p>
              </div>
            </div>
            
            <div className="bg-gray-100 p-4 rounded mt-4">
              <p className="text-xs text-center text-gray-600 leading-relaxed">
                <strong>CONFIDENTIEL — DOCUMENT OFFICIEL</strong><br/>
                Los Santos Police Department — État de San Andreas<br/>
                Toute reproduction, falsification ou divulgation non autorisée de ce document 
                est passible de poursuites judiciaires conformément aux articles 226-13 et 432-12 du Code Pénal.
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Composants de contenu spécifiques
function RapportContent({ data, colorClass }) {
  return (
    <>
      {/* Informations principales */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">I. INFORMATIONS GÉNÉRALES</p>
        </div>
        <div className="p-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase w-1/3">Type d'Intervention</td>
                <td className="py-2 px-3 font-semibold">{data.type}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date et Heure</td>
                <td className="py-2 px-3">{new Date(data.date_intervention).toLocaleString('fr-FR')}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Lieu</td>
                <td className="py-2 px-3">{data.lieu || 'Non spécifié'}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Agent Rédacteur</td>
                <td className="py-2 px-3 font-semibold">{data.agent_nom}</td>
              </tr>
              <tr>
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Statut du Rapport</td>
                <td className="py-2 px-3">
                  <span className={`px-3 py-1 font-bold ${
                    data.statut === 'Validé' ? 'bg-green-100 text-green-800' :
                    data.statut === 'Soumis' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.statut}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Objet du rapport */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">II. OBJET DU RAPPORT</p>
        </div>
        <div className="p-4">
          <p className="text-lg font-bold text-gray-900">{data.titre}</p>
        </div>
      </div>

      {/* Description des faits */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">III. DESCRIPTION DÉTAILLÉE DES FAITS</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
            {data.description}
          </p>
        </div>
      </div>

      {/* Agents présents */}
      {data.agents_presents && data.agents_presents.length > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">IV. AGENTS PRÉSENTS SUR LES LIEUX</p>
          </div>
          <div className="p-4">
            <ul className="list-disc list-inside space-y-1">
              {data.agents_presents.map((agent, idx) => (
                <li key={idx} className="text-sm">{agent}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Notes complémentaires */}
      {data.notes && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">V. NOTES COMPLÉMENTAIRES</p>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
              {data.notes}
            </p>
          </div>
        </div>
      )}

      {/* Photos */}
      {data.photos && data.photos.length > 0 && (
        <div className="border-2 border-gray-900 mb-6 page-break-before">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">VI. PIÈCES PHOTOGRAPHIQUES ({data.photos.length})</p>
          </div>
          <div className="p-4 grid grid-cols-2 gap-4">
            {data.photos.map((photo, idx) => (
              <div key={idx} className="border-2 border-gray-300">
                <img src={photo.url} alt={`Photo ${idx + 1}`} className="w-full h-48 object-cover" />
                <div className="p-3 bg-gray-50 border-t-2 border-gray-300">
                  <p className="text-xs font-bold text-gray-600 mb-1">Photo n°{idx + 1}</p>
                  {photo.description && (
                    <p className="text-xs text-gray-700">{photo.description}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(photo.uploaded_at).toLocaleString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function PlainteContent({ data, colorClass }) {
  return (
    <>
      {/* Informations administratives */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">I. INFORMATIONS ADMINISTRATIVES</p>
        </div>
        <div className="p-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase w-1/3">Nature de la Plainte</td>
                <td className="py-2 px-3 font-semibold">{data.type}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date des Faits</td>
                <td className="py-2 px-3">{new Date(data.date_faits).toLocaleString('fr-FR')}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date de Dépôt</td>
                <td className="py-2 px-3">{new Date(data.date_depot).toLocaleString('fr-FR')}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Lieu des Faits</td>
                <td className="py-2 px-3">{data.lieu_faits || 'Non spécifié'}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Agent Récepteur</td>
                <td className="py-2 px-3 font-semibold">{data.agent_receveur}</td>
              </tr>
              <tr>
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Statut</td>
                <td className="py-2 px-3">
                  <span className="px-3 py-1 font-bold bg-amber-100 text-amber-800">
                    {data.statut}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Identité du plaignant */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">II. IDENTITÉ DU PLAIGNANT</p>
        </div>
        <div className="p-4">
          <p className="text-lg font-bold text-gray-900">{data.plaignant_nom}</p>
        </div>
      </div>

      {/* Personne mise en cause */}
      {data.contre_nom && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">III. PERSONNE MISE EN CAUSE</p>
          </div>
          <div className="p-4 bg-red-50">
            <p className="text-lg font-bold text-gray-900">{data.contre_nom}</p>
          </div>
        </div>
      )}

      {/* Description des faits */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">IV. EXPOSÉ DES FAITS</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
            {data.description}
          </p>
        </div>
      </div>

      {/* Preuves fournies */}
      {data.preuves_fournies && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">V. ÉLÉMENTS DE PREUVE FOURNIS</p>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
              {data.preuves_fournies}
            </p>
          </div>
        </div>
      )}

      {/* Témoins */}
      {data.temoins && data.temoins.length > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">VI. LISTE DES TÉMOINS</p>
          </div>
          <div className="p-4">
            <ul className="list-disc list-inside space-y-1">
              {data.temoins.map((temoin, idx) => (
                <li key={idx} className="text-sm">{temoin}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Photos */}
      {data.photos && data.photos.length > 0 && (
        <div className="border-2 border-gray-900 mb-6 page-break-before">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">VII. PIÈCES PHOTOGRAPHIQUES ({data.photos.length})</p>
          </div>
          <div className="p-4 grid grid-cols-2 gap-4">
            {data.photos.map((photo, idx) => (
              <div key={idx} className="border-2 border-gray-300">
                <img src={photo.url} alt={`Photo ${idx + 1}`} className="w-full h-48 object-cover" />
                <div className="p-3 bg-gray-50 border-t-2 border-gray-300">
                  <p className="text-xs font-bold text-gray-600 mb-1">Photo n°{idx + 1}</p>
                  {photo.description && (
                    <p className="text-xs text-gray-700">{photo.description}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(photo.uploaded_at).toLocaleString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function EnqueteContent({ data, colorClass }) {
  return (
    <>
      {/* Informations du dossier */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">I. IDENTIFICATION DU DOSSIER</p>
        </div>
        <div className="p-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase w-1/3">Intitulé</td>
                <td className="py-2 px-3 font-semibold">{data.titre}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Enquêteur Principal</td>
                <td className="py-2 px-3">{data.enqueteur_nom}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date d'Ouverture</td>
                <td className="py-2 px-3">{new Date(data.date_ouverture || data.created_date).toLocaleString('fr-FR')}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Priorité</td>
                <td className="py-2 px-3">
                  <span className={`px-3 py-1 font-bold ${
                    data.priorite === 'Urgente' ? 'bg-red-100 text-red-800' :
                    data.priorite === 'Élevée' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.priorite}
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Statut</td>
                <td className="py-2 px-3">
                  <span className={`px-3 py-1 font-bold ${
                    data.statut === 'Clôturée' ? 'bg-green-100 text-green-800' :
                    data.statut === 'En cours' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.statut}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Description */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">II. DESCRIPTION DE L'ENQUÊTE</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
            {data.description}
          </p>
        </div>
      </div>

      {/* Notes d'enquête */}
      {data.notes_enquete && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">III. NOTES D'ENQUÊTE</p>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
              {data.notes_enquete}
            </p>
          </div>
        </div>
      )}

      {/* Panel assigné */}
      {data.assigned_to_panel && data.assigned_to_panel !== 'Aucun' && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">IV. AFFECTATION</p>
          </div>
          <div className="p-4">
            <p className="text-sm">
              <span className="font-bold">Division assignée :</span> {data.assigned_to_panel}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function AffaireContent({ data, colorClass }) {
  return (
    <>
      {/* Informations de l'affaire */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">I. IDENTIFICATION DE L'AFFAIRE</p>
        </div>
        <div className="p-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase w-1/3">Intitulé</td>
                <td className="py-2 px-3 font-semibold">{data.titre}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Type d'Affaire</td>
                <td className="py-2 px-3">{data.type}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Agent Responsable</td>
                <td className="py-2 px-3">{data.agent_nom}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date d'Ouverture</td>
                <td className="py-2 px-3">{new Date(data.date_ouverture).toLocaleString('fr-FR')}</td>
              </tr>
              {data.date_cloture && (
                <tr className="border-b border-gray-300">
                  <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Date de Clôture</td>
                  <td className="py-2 px-3">{new Date(data.date_cloture).toLocaleString('fr-FR')}</td>
                </tr>
              )}
              <tr className="border-b border-gray-300">
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Priorité</td>
                <td className="py-2 px-3">
                  <span className={`px-3 py-1 font-bold ${
                    data.priorite === 'Urgente' ? 'bg-red-100 text-red-800' :
                    data.priorite === 'Élevée' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.priorite}
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 bg-gray-100 font-bold text-xs uppercase">Statut</td>
                <td className="py-2 px-3">
                  <span className={`px-3 py-1 font-bold ${
                    data.statut === 'Clôturée' ? 'bg-green-100 text-green-800' :
                    data.statut === 'En cours' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.statut}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Description */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">II. DESCRIPTION DE L'AFFAIRE</p>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
            {data.description}
          </p>
        </div>
      </div>

      {/* Infractions */}
      {data.infractions && data.infractions.length > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">III. CHEFS D'INCULPATION</p>
          </div>
          <div className="p-4">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200 border-b-2 border-gray-400">
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Code</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Infraction</th>
                  <th className="py-2 px-3 text-right text-xs font-bold uppercase">Détention</th>
                  <th className="py-2 px-3 text-right text-xs font-bold uppercase">Amende</th>
                </tr>
              </thead>
              <tbody>
                {data.infractions.map((inf, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="py-3 px-3 font-mono text-sm font-bold">{inf.code}</td>
                    <td className="py-3 px-3 text-sm">{inf.libelle}</td>
                    <td className="py-3 px-3 text-right font-semibold">{inf.detention} mois</td>
                    <td className="py-3 px-3 text-right font-semibold">{inf.amende?.toLocaleString()} $</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 border-t-2 border-gray-400">
                  <td colSpan="2" className="py-3 px-3 font-bold text-sm uppercase">Total</td>
                  <td className="py-3 px-3 text-right font-bold">{data.total_detention || 0} mois</td>
                  <td className="py-3 px-3 text-right font-bold">{(data.total_amende || 0).toLocaleString()} $</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Probation */}
      {data.probation_mois > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">IV. MESURES COMPLÉMENTAIRES</p>
          </div>
          <div className="p-4">
            <p className="text-sm">
              <span className="font-bold">Période de probation :</span> {data.probation_mois} mois
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function InfoGrid({ data }) {
  return (
    <div className="grid grid-cols-2 gap-4 mb-8 bg-gray-50 p-6 rounded-lg border border-gray-200">
      {Object.entries(data).map(([key, value]) => (
        <div key={key}>
          <p className="text-xs text-gray-500 uppercase font-bold mb-1">{key}</p>
          <p className="font-semibold text-gray-900">{value || 'N/A'}</p>
        </div>
      ))}
    </div>
  );
}

function Section({ title, children, colorClass, variant = 'default' }) {
  const bgColors = {
    default: 'bg-gray-50',
    yellow: 'bg-yellow-50',
    red: 'bg-red-50',
    blue: 'bg-blue-50'
  };

  const borderColors = {
    default: colorClass?.border || 'border-blue-900',
    yellow: 'border-yellow-500',
    red: 'border-red-600',
    blue: 'border-blue-500'
  };

  return (
    <div className="mb-6">
      <h3 className={`text-sm font-bold ${colorClass?.text || 'text-blue-900'} mb-3 uppercase tracking-wide`}>
        {title}
      </h3>
      <div className={`${bgColors[variant]} p-6 rounded-lg border-l-4 ${borderColors[variant]}`}>
        {children}
      </div>
    </div>
  );
}

function PhotosSection({ photos, colorClass }) {
  return (
    <div className="mb-8 page-break-before">
      <h3 className={`text-sm font-bold ${colorClass.text} mb-3 uppercase tracking-wide flex items-center gap-2`}>
        <ImageIcon className="w-5 h-5" />
        PIÈCES PHOTOGRAPHIQUES ({photos.length})
      </h3>
      <div className="grid grid-cols-2 gap-4">
        {photos.map((photo, idx) => (
          <div key={idx} className="border-2 border-gray-300 rounded-lg overflow-hidden">
            <img src={photo.url} alt={`Preuve ${idx + 1}`} className="w-full h-48 object-cover" />
            {photo.description && (
              <div className="bg-gray-100 p-3 border-t-2 border-gray-300">
                <p className="text-sm text-gray-700">
                  <strong>Description :</strong> {photo.description}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(photo.uploaded_at).toLocaleString('fr-FR')}
                  {photo.uploaded_by && ` — ${photo.uploaded_by}`}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function CasierContent({ data, colorClass }) {
  const casier = data.casier || {};
  const calculateAge = (birthDate) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };
  
  return (
    <>
      {/* Identité Principale avec Photo */}
      <div className="border-4 border-gray-900 p-6 mb-6">
        <div className="flex gap-6">
          {data.photo_url && (
            <div className="flex-shrink-0">
              <div className="border-4 border-gray-900 p-1">
                <img 
                  src={data.photo_url} 
                  alt="Photo Identité" 
                  className="w-40 h-40 object-cover"
                />
              </div>
              <div className="text-center mt-2 text-xs text-gray-600 font-mono">
                ID: {data.id?.substring(0, 8).toUpperCase()}
              </div>
            </div>
          )}
          <div className="flex-1">
            <table className="w-full border-collapse">
              <tbody>
                <tr className="border-b-2 border-gray-300">
                  <td className="py-2 px-3 bg-gray-200 font-bold text-xs uppercase">Nom</td>
                  <td className="py-2 px-3 font-bold text-lg">{data.nom}</td>
                </tr>
                <tr className="border-b-2 border-gray-300">
                  <td className="py-2 px-3 bg-gray-200 font-bold text-xs uppercase">Prénom(s)</td>
                  <td className="py-2 px-3 font-bold text-lg">{data.prenom}</td>
                </tr>
                <tr className="border-b-2 border-gray-300">
                  <td className="py-2 px-3 bg-gray-200 font-bold text-xs uppercase">Né(e) le</td>
                  <td className="py-2 px-3">
                    {new Date(data.date_naissance).toLocaleDateString('fr-FR')}
                    <span className="ml-3 text-gray-600">({calculateAge(data.date_naissance)} ans)</span>
                  </td>
                </tr>
                <tr className="border-b-2 border-gray-300">
                  <td className="py-2 px-3 bg-gray-200 font-bold text-xs uppercase">Sexe</td>
                  <td className="py-2 px-3">{data.sexe || 'N/A'}</td>
                </tr>
                <tr className="border-b-2 border-gray-300">
                  <td className="py-2 px-3 bg-gray-200 font-bold text-xs uppercase">Nationalité</td>
                  <td className="py-2 px-3">{data.nationalite || 'San Andreas'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Adresse et Contact */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border-2 border-gray-300 p-4">
          <p className="text-xs font-bold uppercase text-gray-600 mb-2">Adresse</p>
          <p className="text-sm">{data.adresse || 'Non communiquée'}</p>
        </div>
        <div className="border-2 border-gray-300 p-4">
          <p className="text-xs font-bold uppercase text-gray-600 mb-2">Téléphone</p>
          <p className="text-sm font-mono">{data.telephone || 'Non communiqué'}</p>
        </div>
      </div>

      {/* Statuts Administratifs */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">I. SITUATION ADMINISTRATIVE</p>
        </div>
        <div className="p-4">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-3 px-4 font-semibold">Permis de Conduire</td>
                <td className="py-3 px-4 text-right">
                  <span className={`px-3 py-1 font-bold ${
                    data.permis_conduire === 'Valide' ? 'bg-green-100 text-green-800' :
                    data.permis_conduire === 'Suspendu' ? 'bg-orange-100 text-orange-800' :
                    data.permis_conduire === 'Révoqué' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.permis_conduire || 'AUCUN'}
                  </span>
                </td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-3 px-4 font-semibold">Permis Port d'Armes</td>
                <td className="py-3 px-4 text-right">
                  <span className={`px-3 py-1 font-bold ${
                    data.permis_armes === 'Valide' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {data.permis_armes || 'AUCUN'}
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Statut Judiciaire</td>
                <td className="py-3 px-4 text-right">
                  <span className={`px-3 py-1 font-bold ${
                    data.statut === 'Recherché' ? 'bg-red-100 text-red-800' :
                    data.statut === 'En détention' ? 'bg-orange-100 text-orange-800' :
                    data.statut === 'Probation' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {data.statut || 'AUCUN'}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Alerte Sécurité */}
      {data.dangereux && (
        <div className="border-4 border-red-900 bg-red-50 mb-6">
          <div className="bg-red-900 text-white px-4 py-2 text-center">
            <p className="font-black text-lg uppercase">⚠ ALERTE SÉCURITÉ ⚠</p>
          </div>
          <div className="p-6 text-center">
            <p className="text-2xl font-black text-red-900 mb-2">INDIVIDU DANGEREUX</p>
            <p className="text-lg text-red-800">Niveau de menace : <strong>{data.niveau_menace?.toUpperCase()}</strong></p>
            <p className="text-sm text-red-700 mt-3 border-t-2 border-red-300 pt-3">
              Les forces de l'ordre doivent faire preuve d'une prudence accrue lors de toute intervention concernant cet individu.
            </p>
          </div>
        </div>
      )}

      {/* Bilan Judiciaire */}
      <div className="border-2 border-gray-900 mb-6">
        <div className="bg-gray-900 text-white px-4 py-2">
          <p className="font-bold text-sm uppercase">II. BILAN DU CASIER JUDICIAIRE</p>
        </div>
        <div className="p-6">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b-2 border-gray-300">
                <td className="py-3 px-4 font-semibold">Nombre d'affaires</td>
                <td className="py-3 px-4 text-right font-bold text-xl">{casier.totalAffaires || 0}</td>
              </tr>
              <tr className="border-b-2 border-gray-300">
                <td className="py-3 px-4 font-semibold">Nombre de condamnations</td>
                <td className="py-3 px-4 text-right font-bold text-xl">{casier.totalCondamnations || 0}</td>
              </tr>
              <tr className="border-b-2 border-gray-300">
                <td className="py-3 px-4 font-semibold">Total peine privative de liberté</td>
                <td className="py-3 px-4 text-right font-bold text-xl">{casier.totalPeineDetention || 0} mois</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Total amendes</td>
                <td className="py-3 px-4 text-right font-bold text-xl">{(casier.totalAmendes || 0).toLocaleString()} $</td>
              </tr>
            </tbody>
          </table>

          {data.nb_recidives > 0 && (
            <div className="mt-4 bg-red-100 border-l-4 border-red-900 p-4">
              <p className="font-bold text-red-900 uppercase">Mention Récidive : {data.nb_recidives} fois</p>
            </div>
          )}

          {casier.enDetention && (
            <div className="mt-4 bg-orange-100 border-l-4 border-orange-900 p-4">
              <p className="font-bold text-orange-900 uppercase">Actuellement en détention</p>
            </div>
          )}
        </div>
      </div>

      {/* Casier Vierge */}
      {casier.totalAffaires === 0 && casier.totalCondamnations === 0 && (
        <div className="border-4 border-green-700 bg-green-50 p-8 text-center mb-6">
          <p className="text-3xl font-black text-green-900 mb-2">CASIER JUDICIAIRE VIERGE</p>
          <p className="text-green-800">Aucun antécédent judiciaire n'est enregistré à ce jour.</p>
        </div>
      )}

      {/* Détail des Condamnations */}
      {casier.condamnations && casier.condamnations.length > 0 && (
        <div className="border-2 border-gray-900 mb-6 page-break-before">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">III. CONDAMNATIONS PRONONCÉES</p>
          </div>
          <div className="p-4">
            {casier.condamnations.map((cond, idx) => (
              <div key={idx} className="mb-6 pb-4 border-b-2 border-gray-300 last:border-b-0">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold text-gray-900 text-lg">Condamnation n°{idx + 1}</p>
                    <p className="text-sm text-gray-600 font-mono">{cond.numero}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-600 uppercase">Date</p>
                    <p className="font-bold">{new Date(cond.date_condamnation).toLocaleDateString('fr-FR')}</p>
                  </div>
                </div>

                {cond.infractions && cond.infractions.length > 0 && (
                  <div className="bg-gray-50 p-4 mb-3">
                    <p className="font-bold text-xs uppercase text-gray-600 mb-2">Infractions retenues :</p>
                    <ul className="space-y-2">
                      {cond.infractions.map((inf, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-mono font-bold">{inf.code}</span> — {inf.libelle}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {cond.duree_detention_mois > 0 && (
                    <div className="border-2 border-gray-300 p-3">
                      <p className="text-xs text-gray-600 uppercase mb-1">Peine Prison</p>
                      <p className="font-bold text-lg">{cond.duree_detention_mois} mois</p>
                    </div>
                  )}
                  {cond.amende_totale > 0 && (
                    <div className="border-2 border-gray-300 p-3">
                      <p className="text-xs text-gray-600 uppercase mb-1">Amende</p>
                      <p className="font-bold text-lg">{cond.amende_totale.toLocaleString()} $</p>
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-600 mt-3">Prononcée par : {cond.juge_nom}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rapports d'Arrestation */}
      {casier.rapports && casier.rapports.length > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">IV. HISTORIQUE DES ARRESTATIONS</p>
          </div>
          <div className="p-4">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200 border-b-2 border-gray-400">
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Numéro</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Date</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Motif</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Agent</th>
                </tr>
              </thead>
              <tbody>
                {casier.rapports.map((rap, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="py-3 px-3 font-mono text-sm">{rap.numero}</td>
                    <td className="py-3 px-3 text-sm">{new Date(rap.date_intervention).toLocaleDateString('fr-FR')}</td>
                    <td className="py-3 px-3 text-sm">{rap.titre}</td>
                    <td className="py-3 px-3 text-sm">{rap.agent_nom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plaintes déposées */}
      {casier.plaintes && casier.plaintes.length > 0 && (
        <div className="border-2 border-gray-900 mb-6">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">V. PLAINTES DÉPOSÉES</p>
          </div>
          <div className="p-4">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200 border-b-2 border-gray-400">
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Numéro</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Date</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Type</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Contre</th>
                  <th className="py-2 px-3 text-left text-xs font-bold uppercase">Statut</th>
                </tr>
              </thead>
              <tbody>
                {casier.plaintes.map((plainte, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="py-3 px-3 font-mono text-sm">{plainte.numero}</td>
                    <td className="py-3 px-3 text-sm">{new Date(plainte.date_depot).toLocaleDateString('fr-FR')}</td>
                    <td className="py-3 px-3 text-sm">{plainte.type}</td>
                    <td className="py-3 px-3 text-sm">{plainte.contre_nom || 'Non spécifié'}</td>
                    <td className="py-3 px-3 text-sm">{plainte.statut}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Observations */}
      {data.notes && (
        <div className="border-2 border-gray-900">
          <div className="bg-gray-900 text-white px-4 py-2">
            <p className="font-bold text-sm uppercase">V. OBSERVATIONS</p>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{data.notes}</p>
          </div>
        </div>
      )}
    </>
  );
}