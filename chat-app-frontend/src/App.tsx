import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './Contexts/AuthContext';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Sidebar from './components/Chat/Sidebar';
import Conversation from './components/Chat/Conversation';
import { Conversation as ConversationType } from './types';
import { chatAPI } from './utils/api';
import './App.css';

const ChatApp: React.FC = () => {
  const [conversations, setConversations] = useState<ConversationType[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationType | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  const fetchConversations = async () => {
    try {
      const response = await chatAPI.getConversations();
      setConversations(response.data.data.conversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const handleNewConversation = (conversation: ConversationType) => {
    setConversations(prev => [conversation, ...prev]);
    setSelectedConversation(conversation);
  };

  if (!user) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="app">
      <div className="chat-container">
        <Sidebar
          conversations={conversations}
          onSelectConversation={setSelectedConversation}
          selectedConversation={selectedConversation}
          onNewConversation={handleNewConversation}
        />
        <Conversation conversation={selectedConversation} />
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<ChatApp />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;