import React, { useState, useEffect, useRef } from 'react';
import { Conversation as ConversationType, Message } from '../../types';
import { chatAPI } from '../../utils/api';
import { useAuth } from '../../Contexts/AuthContext';
import { socket } from '../../socket';

interface ConversationProps {
  conversation: ConversationType | null;
}

const Conversation: React.FC<ConversationProps> = ({ conversation }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (conversation) {
      fetchMessages();
      socket.emit('join_conversation', conversation.id);
    }

    return () => {
      if (conversation) {
        socket.off('receive_message');
      }
    };
  }, [conversation]);

  useEffect(() => {
    const handleReceiveMessage = (message: Message) => {
      if (message.conversationId === conversation?.id) {
        setMessages(prev => [...prev, message]);
      }
    };

    const handleUserTyping = () => setIsTyping(true);
    const handleUserStopTyping = () => setIsTyping(false);

    socket.on('receive_message', handleReceiveMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
    };
  }, [conversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    if (!conversation) return;
    
    setLoading(true);
    try {
      const response = await chatAPI.getMessages(conversation.id);
      setMessages(response.data.data.messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !conversation) return;

    try {
      const response = await chatAPI.sendMessage(conversation.id, newMessage.trim());
      const message = response.data.data.message;
      
      // The message will be added via socket event
      setNewMessage('');
      socket.emit('typing_stop', conversation.id);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = () => {
    if (conversation) {
      socket.emit('typing_start', conversation.id);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!conversation) {
    return <div className="conversation-empty">Select a conversation to start chatting</div>;
  }

  return (
    <div className="conversation">
      <div className="conversation-header">
        <h3>
          {conversation.isGroup
            ? conversation.groupName
            : conversation.participants.find(p => p.id !== user?.id)?.username}
        </h3>
        {conversation.isGroup && (
          <div className="group-info">
            {conversation.participants.length} members
          </div>
        )}
      </div>

      <div className="messages-container">
        {loading ? (
          <div className="loading">Loading messages...</div>
        ) : (
          <>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message ${
                  message.sender.id === user?.id ? 'own-message' : 'other-message'
                }`}
              >
                <div className="message-sender">
                  {conversation.isGroup && message.sender.id !== user?.id && (
                    <span className="sender-name">{message.sender.username}</span>
                  )}
                </div>
                <div className="message-content">{message.content}</div>
                <div className="message-time">
                  {new Date(message.createdAt).toLocaleTimeString()}
                  {message.isEdited && (
                    <span className="edited-indicator"> (edited)</span>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="typing-indicator">
                <span>Someone is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="message-input">
        <textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          onInput={handleTyping}
          placeholder="Type a message..."
          rows={3}
          disabled={loading}
        />
        <button onClick={sendMessage} disabled={!newMessage.trim() || loading}>
          Send
        </button>
      </div>
    </div>
  );
};

export default Conversation;