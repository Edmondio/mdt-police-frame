import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { UserCircle, MapPin, Radio, Users, Clock } from 'lucide-react';

const STATUTS = [
  { id: 'Disponible', label: 'Disponible', color: 'emerald', icon: '✓' },
  { id: 'En patrouille', label: 'En Patrouille', color: 'blue', icon: '🚓' },
  { id: 'En intervention', label: 'En Intervention', color: 'red', icon: '🚨' },
  { id: 'En procédure', label: 'En Procédure', color: 'amber', icon: '📋' },
  { id: 'Hôpital', label: 'Hôpital', color: 'purple', icon: '🏥' },
  { id: 'Mécano', label: 'Mécano', color: 'orange', icon: '🔧' },
  { id: 'PDP', label: 'PDP', color: 'indigo', icon: '🏢' },
  { id: 'Mission ROW', label: 'Mission ROW', color: 'violet', icon: '👑' },
  { id: 'Palais Royal', label: 'Palais Royal', color: 'yellow', icon: '🏰' },
  { id: 'Opération: Convoi', label: 'Opération: Convoi', color: 'teal', icon: '🚛' },
  { id: 'Braquage', label: 'Braquage', color: 'rose', icon: '💰' },
  { id: 'Bijouterie', label: 'Bijouterie', color: 'pink', icon: '💎' },
  { id: "Prise d'otage", label: "Prise d'otage", color: 'fuchsia', icon: '🆘' },
  { id: 'En pause', label: 'En Pause', color: 'slate', icon: '⏸️' }
];

export default function PatrouilleBoard({ patrouilles = [], onStatusChange, readOnly = false }) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    if (result.destination.droppableId === result.source.droppableId) return;
    if (readOnly) return;
    
    const patrouilleId = result.draggableId;
    const newStatus = result.destination.droppableId;
    
    if (onStatusChange) {
      onStatusChange(patrouilleId, newStatus);
    }
  };

  const getPatrouillesForStatut = (statut) => {
    return patrouilles.filter(p => p.statut === statut && !p.heure_fin);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {STATUTS.map((statut) => {
          const patrouillesColonne = getPatrouillesForStatut(statut.id);
          const colorClasses = {
            emerald: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
            blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
            red: 'bg-red-500/10 border-red-500/30 text-red-400',
            amber: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
            purple: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
            orange: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
            indigo: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
            violet: 'bg-violet-500/10 border-violet-500/30 text-violet-400',
            yellow: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
            teal: 'bg-teal-500/10 border-teal-500/30 text-teal-400',
            rose: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
            pink: 'bg-pink-500/10 border-pink-500/30 text-pink-400',
            fuchsia: 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-400',
            slate: 'bg-slate-500/10 border-slate-500/30 text-slate-400'
          };

          return (
            <div key={statut.id} className="flex flex-col">
              {/* En-tête */}
              <div className={`p-3 rounded-t-xl border-2 border-b-0 ${colorClasses[statut.color]}`}>
                <div className="flex items-center gap-2 justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{statut.icon}</span>
                    <span className="font-bold text-xs uppercase tracking-wider">
                      {statut.label}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-black ${colorClasses[statut.color]}`}>
                    {patrouillesColonne.length}
                  </span>
                </div>
              </div>

              {/* Zone de drop */}
              <Droppable droppableId={statut.id} isDropDisabled={readOnly}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`
                      flex-1 p-2 space-y-2 rounded-b-xl border-2 border-t-0
                      ${colorClasses[statut.color]}
                      ${snapshot.isDraggingOver && !readOnly ? 'bg-cyan-500/10 ring-2 ring-cyan-400' : ''}
                      min-h-[200px] max-h-[600px] overflow-y-auto
                    `}
                  >
                    {patrouillesColonne.map((patrouille, index) => (
                      <Draggable
                        key={patrouille.id}
                        draggableId={patrouille.id}
                        index={index}
                        isDragDisabled={readOnly}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`
                              p-3 rounded-lg bg-slate-800/60 backdrop-blur-sm
                              border border-slate-600/30 transition-colors duration-150
                              ${!readOnly ? 'cursor-move hover:bg-slate-800/80' : 'cursor-default'}
                              ${snapshot.isDragging ? 'shadow-2xl shadow-cyan-500/50 opacity-90' : ''}
                            `}
                          >
                            {/* Indicatif */}
                            <div className="flex items-center gap-2 mb-2">
                              <Radio className="w-4 h-4 text-cyan-400" />
                              <span className="font-mono font-black text-cyan-400 text-sm">
                                {patrouille.unite}
                              </span>
                            </div>

                            {/* Agent principal */}
                            <div className="flex items-center gap-2 mb-1 text-xs text-white">
                              <UserCircle className="w-3 h-3 text-slate-400" />
                              <span className="truncate">{patrouille.agent_nom}</span>
                            </div>

                            {/* Partenaire */}
                            {patrouille.partenaire_nom && (
                              <div className="flex items-center gap-2 mb-1 text-xs text-slate-300">
                                <Users className="w-3 h-3 text-slate-400" />
                                <span className="truncate">{patrouille.partenaire_nom}</span>
                              </div>
                            )}

                            {/* Membres supplémentaires */}
                            {patrouille.membres && patrouille.membres.length > 1 && (
                              <div className="text-xs text-slate-400 mb-2">
                                <Users className="w-3 h-3 inline mr-1" />
                                {patrouille.membres.length} membres
                              </div>
                            )}

                            {/* Position */}
                            {patrouille.position_actuelle && (
                              <div className="flex items-center gap-1 text-xs text-slate-400 mt-2 pt-2 border-t border-slate-700/50">
                                <MapPin className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{patrouille.position_actuelle}</span>
                              </div>
                            )}

                            {/* Heure de début */}
                            {patrouille.heure_debut && (
                              <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                                <Clock className="w-3 h-3" />
                                <span>
                                  {new Date(patrouille.heure_debut).toLocaleTimeString('fr-FR', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                              </div>
                            )}

                            {/* Indicateur read-only */}
                            {readOnly && (
                              <div className="mt-2 text-xs text-slate-600 italic">
                                👁️ Vue seule
                              </div>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    {patrouillesColonne.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-8 text-slate-500">
                        <span className="text-2xl mb-2 opacity-30">{statut.icon}</span>
                        <p className="text-xs">Vide</p>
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