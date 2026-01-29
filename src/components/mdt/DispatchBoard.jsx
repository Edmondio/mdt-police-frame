import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { AlertCircle, Clock, CheckCircle, MapPin, Radio, User } from 'lucide-react';
import EnergyButton from './EnergyButton';

const colonnes = [
  { id: 'Ouverte', titre: 'En Attente', icon: Clock, color: 'amber' },
  { id: 'En cours', titre: 'En Cours', icon: AlertCircle, color: 'red' },
  { id: 'Résolue', titre: 'Résolues', icon: CheckCircle, color: 'green' }
];

export default function DispatchBoard({ interventions = [], onStatusChange, onAssign, onCardClick }) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    if (result.destination.droppableId === result.source.droppableId) return;
    
    const { draggableId, destination } = result;
    const patrouilleId = draggableId;
    const newStatus = destination.droppableId;
    
    // Sauvegarder immédiatement
    if (onStatusChange) {
      onStatusChange(patrouilleId, newStatus);
    }
  };

  const getInterventionsForColumn = (statutId) => {
    return interventions.filter(i => i.statut === statutId);
  };

  const priorityColors = {
    'Code 1 - Faible': 'border-blue-500/50 bg-blue-500/10',
    'Code 2 - Moyen': 'border-amber-500/50 bg-amber-500/10',
    'Code 3 - Urgence': 'border-red-500/50 bg-red-500/10'
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-3 gap-4 h-full">
        {colonnes.map((colonne) => {
          const Icon = colonne.icon;
          const interventionsColonne = getInterventionsForColumn(colonne.id);

          return (
            <div key={colonne.id} className="flex flex-col">
              {/* En-tête de colonne */}
              <div className={`
                p-4 rounded-t-xl backdrop-blur-xl border-b-2
                ${colonne.color === 'amber' ? 'bg-amber-500/10 border-amber-500/30' :
                  colonne.color === 'red' ? 'bg-red-500/10 border-red-500/30' :
                  colonne.color === 'green' ? 'bg-green-500/10 border-green-500/30' :
                  colonne.color === 'cyan' ? 'bg-cyan-500/10 border-cyan-500/30' :
                  'bg-slate-500/10 border-slate-500/30'}
              `}>
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${
                    colonne.color === 'amber' ? 'text-amber-400' :
                    colonne.color === 'red' ? 'text-red-400' :
                    colonne.color === 'green' ? 'text-green-400' :
                    colonne.color === 'cyan' ? 'text-cyan-400' :
                    'text-slate-400'
                  }`} />
                  <h3 className="font-black text-white uppercase tracking-wider text-sm">
                    {colonne.titre}
                  </h3>
                  <span className={`
                    ml-auto px-2 py-1 rounded-full text-xs font-bold
                    ${colonne.color === 'amber' ? 'bg-amber-500/20 text-amber-400' :
                      colonne.color === 'red' ? 'bg-red-500/20 text-red-400' :
                      colonne.color === 'green' ? 'bg-green-500/20 text-green-400' :
                      colonne.color === 'cyan' ? 'bg-cyan-500/20 text-cyan-400' :
                      'bg-slate-500/20 text-slate-400'}
                  `}>
                    {interventionsColonne.length}
                  </span>
                </div>
              </div>

              {/* Zone de drop */}
              <Droppable droppableId={colonne.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`
                      flex-1 p-3 space-y-3 rounded-b-xl
                      bg-slate-900/30 backdrop-blur-sm border border-t-0
                      ${snapshot.isDraggingOver ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-slate-700/30'}
                      min-h-[600px] overflow-y-auto
                    `}
                  >
                    {interventionsColonne.map((intervention, index) => (
                      <Draggable
                        key={intervention.id}
                        draggableId={intervention.id}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`
                              p-4 rounded-lg border-l-4 cursor-move
                              backdrop-blur-xl transition-colors duration-150
                              ${priorityColors[intervention.priorite] || 'border-slate-500/50 bg-slate-800/50'}
                              ${snapshot.isDragging ? 'shadow-2xl shadow-cyan-500/50 opacity-90' : 'hover:bg-white/5'}
                            `}
                            onClick={() => onCardClick && onCardClick(intervention)}
                          >
                            {/* Header de la carte */}
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <span className="font-mono text-cyan-400 font-bold text-xs">
                                {intervention.numero}
                              </span>
                              <span className={`
                                px-2 py-0.5 rounded text-xs font-bold
                                ${intervention.priorite?.includes('Code 3') ? 'bg-red-500/30 text-red-300' :
                                  intervention.priorite?.includes('Code 2') ? 'bg-amber-500/30 text-amber-300' :
                                  'bg-blue-500/30 text-blue-300'}
                              `}>
                                {intervention.priorite?.replace(' - ', ' ')}
                              </span>
                            </div>

                            {/* Type */}
                            <h4 className="text-white font-bold text-sm mb-2">
                              {intervention.type}
                            </h4>

                            {/* Description */}
                            <p className="text-slate-300 text-xs mb-3 line-clamp-2">
                              {intervention.description}
                            </p>

                            {/* Localisation */}
                            <div className="flex items-center gap-2 text-slate-400 text-xs mb-3">
                              <MapPin className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{intervention.localisation}</span>
                            </div>

                            {/* Unités assignées */}
                            {intervention.unites_assignees && intervention.unites_assignees.length > 0 && (
                              <div className="flex items-center gap-2 flex-wrap mb-2">
                                <Radio className="w-3 h-3 text-cyan-400" />
                                {intervention.unites_assignees.map((u, i) => (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 rounded text-xs font-mono font-bold"
                                  >
                                    {u.indicatif}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Dispatcher */}
                            {intervention.dispatcher_nom && (
                              <div className="flex items-center gap-2 text-slate-500 text-xs pt-2 border-t border-slate-700/50">
                                <User className="w-3 h-3" />
                                <span>{intervention.dispatcher_nom}</span>
                              </div>
                            )}

                            {/* Action rapide */}
                            {colonne.id === 'Ouverte' && (
                              <div className="mt-3">
                                <EnergyButton
                                  variant="primary"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAssign && onAssign(intervention);
                                  }}
                                  className="w-full"
                                >
                                  Assigner
                                </EnergyButton>
                              </div>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    {interventionsColonne.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                        <Icon className="w-12 h-12 mb-3 opacity-30" />
                        <p className="text-sm">Aucune intervention</p>
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}