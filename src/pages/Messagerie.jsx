import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import HolographicCard from '../components/mdt/HolographicCard';
import EnergyButton from '../components/mdt/EnergyButton';
import { MessageCircle, Send, Users, Plus, Search, X } from 'lucide-react';
import { format } from 'date-fns';

export default function Messagerie() {
  const [selectedContact, setSelectedContact] = useState(null);
  const [messageText, setMessageText] = useState('');
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const messagesEndRef = useRef(null);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [searchContact, setSearchContact] = useState('');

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
              email: compte.email_genere
            });
          }
        }
      } catch (err) {
        console.error('Error loading user:', err);
      }
    };
    loadUser();
  }, []);

  // Charger tous les messages impliquant l'utilisateur
  const { data: allMessages = [] } = useQuery({
    queryKey: ['messages', currentUser?.email],
    queryFn: async () => {
      if (!currentUser?.email) return [];
      const messages = await base44.entities.Message.list('-created_date');
      return messages.filter(m => 
        m.destinataire_email === currentUser.email || 
        m.expediteur_email === currentUser.email
      );
    },
    enabled: !!currentUser?.email,
    refetchInterval: 3000 // Auto-refresh toutes les 3 secondes
  });

  const { data: comptes = [] } = useQuery({
    queryKey: ['comptes'],
    queryFn: () => base44.entities.DemandeCompte.filter({ statut: 'Validé' }),
    enabled: !!currentUser
  });

  const availableContacts = React.useMemo(() => {
    if (!comptes || !currentUser) return [];
    return comptes
      .filter(c => c.email_genere !== currentUser.email)
      .filter(c => {
        const fullName = `${c.prenom} ${c.nom}`.toLowerCase();
        return fullName.includes(searchContact.toLowerCase()) || 
               c.email_genere.toLowerCase().includes(searchContact.toLowerCase());
      });
  }, [comptes, currentUser, searchContact]);

  // Scroll vers le bas quand de nouveaux messages arrivent
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages, selectedContact]);

  // Grouper les messages par conversation
  const conversations = React.useMemo(() => {
    if (!currentUser?.email) return [];
    
    const contactsMap = new Map();
    
    allMessages.forEach(msg => {
      const otherUserEmail = msg.expediteur_email === currentUser.email 
        ? msg.destinataire_email 
        : msg.expediteur_email;
      const otherUserName = msg.expediteur_email === currentUser.email 
        ? msg.destinataire_nom 
        : msg.expediteur_nom;
      
      if (!contactsMap.has(otherUserEmail)) {
        contactsMap.set(otherUserEmail, {
          email: otherUserEmail,
          name: otherUserName,
          messages: [],
          lastMessageDate: msg.created_date,
          unreadCount: 0
        });
      }
      
      const contact = contactsMap.get(otherUserEmail);
      contact.messages.push(msg);
      
      if (msg.destinataire_email === currentUser.email && !msg.lu) {
        contact.unreadCount++;
      }
      
      if (new Date(msg.created_date) > new Date(contact.lastMessageDate)) {
        contact.lastMessageDate = msg.created_date;
      }
    });
    
    return Array.from(contactsMap.values()).sort((a, b) => 
      new Date(b.lastMessageDate) - new Date(a.lastMessageDate)
    );
  }, [allMessages, currentUser]);

  // Messages de la conversation sélectionnée
  const conversationMessages = React.useMemo(() => {
    if (!selectedContact) return [];
    return allMessages
      .filter(msg => 
        (msg.expediteur_email === currentUser?.email && msg.destinataire_email === selectedContact.email) ||
        (msg.destinataire_email === currentUser?.email && msg.expediteur_email === selectedContact.email)
      )
      .sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
  }, [allMessages, selectedContact, currentUser]);

  const sendMessageMutation = useMutation({
    mutationFn: (data) => base44.entities.Message.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      setMessageText('');
    }
  });

  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedContact || !currentUser) return;
    
    try {
      await sendMessageMutation.mutateAsync({
        expediteur_email: currentUser.email,
        expediteur_nom: currentUser.full_name,
        destinataire_email: selectedContact.email,
        destinataire_nom: selectedContact.name,
        sujet: 'Chat',
        contenu: messageText.trim(),
        type: 'Interne',
        priorite: 'Normale',
        lu: false
      });
      setMessageText('');
    } catch (err) {
      console.error('Erreur envoi message:', err);
    }
  };

  return (
    <div className="p-6 h-[calc(100vh-4rem)]">
      <div className="mb-4">
        <h1 className="text-3xl font-black text-white mb-2">MESSAGERIE</h1>
        <p className="text-slate-400">Communication en temps réel</p>
      </div>

      <div className="grid grid-cols-12 gap-4 h-[calc(100%-5rem)]">
        {/* Liste des conversations */}
        <div className="col-span-4">
          <HolographicCard title="Conversations" icon={Users} glowColor="cyan" className="h-full">
            <div className="mb-3">
              <EnergyButton
                onClick={() => setShowNewConversation(!showNewConversation)}
                icon={showNewConversation ? X : Plus}
                variant={showNewConversation ? "danger" : "primary"}
                className="w-full"
              >
                {showNewConversation ? 'Annuler' : 'Nouvelle Conversation'}
              </EnergyButton>
            </div>

            {showNewConversation && (
              <div className="mb-3 space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={searchContact}
                    onChange={(e) => setSearchContact(e.target.value)}
                    placeholder="Rechercher un contact..."
                    className="w-full bg-slate-800/50 border border-cyan-500/30 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 text-sm"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {availableContacts.map((contact) => (
                    <div
                      key={contact.id}
                      onClick={() => {
                        setSelectedContact({
                          email: contact.email_genere,
                          name: `${contact.prenom} ${contact.nom}`,
                          messages: []
                        });
                        setShowNewConversation(false);
                        setSearchContact('');
                      }}
                      className="p-2 rounded-lg bg-slate-800/50 border border-cyan-500/20 hover:border-cyan-500/40 cursor-pointer transition-all text-sm"
                    >
                      <div className="text-white font-semibold">{contact.prenom} {contact.nom}</div>
                      <div className="text-xs text-slate-400">{contact.pole} - {contact.division_police || contact.pole}</div>
                    </div>
                  ))}
                  {availableContacts.length === 0 && (
                    <div className="text-center py-4 text-slate-400 text-sm">
                      Aucun contact trouvé
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-24rem)]">
              {conversations.map((contact) => (
                <motion.div
                  key={contact.email}
                  onClick={() => setSelectedContact(contact)}
                  whileHover={{ x: 5 }}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedContact?.email === contact.email
                      ? 'bg-cyan-500/20 border-cyan-500/40'
                      : 'bg-slate-800/50 border-cyan-500/20 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-sm font-bold text-white">{contact.name}</span>
                    {contact.unreadCount > 0 && (
                      <span className="bg-cyan-400 text-slate-900 text-xs font-bold px-2 py-0.5 rounded-full">
                        {contact.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {contact.messages[contact.messages.length - 1]?.contenu}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {format(new Date(contact.lastMessageDate), 'dd/MM HH:mm')}
                  </div>
                </motion.div>
              ))}
              {conversations.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Aucune conversation</p>
                </div>
              )}
            </div>
          </HolographicCard>
        </div>

        {/* Zone de chat */}
        <div className="col-span-8">
          {selectedContact ? (
            <HolographicCard 
              title={selectedContact.name} 
              icon={MessageCircle} 
              glowColor="purple"
              className="h-full flex flex-col"
            >
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 max-h-[calc(100vh-20rem)]">
                {conversationMessages.map((msg, idx) => {
                  const isMe = msg.expediteur_email === currentUser?.email;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div className={`rounded-lg p-3 ${
                          isMe 
                            ? 'bg-cyan-500/20 border border-cyan-500/40' 
                            : 'bg-slate-800/80 border border-slate-700/50'
                        }`}>
                          <p className="text-white text-sm whitespace-pre-wrap">{msg.contenu}</p>
                        </div>
                        <span className="text-xs text-slate-500 mt-1 px-2">
                          {format(new Date(msg.created_date), 'HH:mm')}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input message */}
              <div className="border-t border-cyan-500/20 pt-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Écrire un message..."
                    className="flex-1 bg-slate-800/50 border border-cyan-500/30 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
                  />
                  <EnergyButton
                    onClick={handleSendMessage}
                    icon={Send}
                    variant="primary"
                    disabled={!messageText.trim()}
                  >
                    Envoyer
                  </EnergyButton>
                </div>
              </div>
            </HolographicCard>
          ) : (
            <HolographicCard title="Aucune conversation sélectionnée" icon={MessageCircle} glowColor="cyan" className="h-full">
              <div className="text-center py-12 text-slate-400 flex items-center justify-center h-full">
                <div>
                  <MessageCircle className="w-20 h-20 mx-auto mb-4 opacity-30" />
                  <p className="text-lg">Sélectionnez une conversation pour commencer</p>
                </div>
              </div>
            </HolographicCard>
          )}
        </div>
      </div>
    </div>
  );
}