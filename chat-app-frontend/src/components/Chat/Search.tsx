import React, { useState, useEffect } from 'react';
import { Message, Conversation } from '../../types';
import { searchAPI } from '../../utils/api';

interface SearchProps {
  onSearchResultClick: (result: Message | Conversation) => void;
}

const Search: React.FC<SearchProps> = ({ onSearchResultClick }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    messages: Message[];
    conversations: Conversation[];
  }>({ messages: [], conversations: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'messages' | 'conversations'>('messages');

  // Debounce search
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults({ messages: [], conversations: [] });
      return;
    }

    const searchTimeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const [messagesResponse, conversationsResponse] = await Promise.all([
          searchAPI.searchMessages(query),
          searchAPI.searchConversations(query)
        ]);

        setSearchResults({
          messages: messagesResponse.data.data.messages,
          conversations: conversationsResponse.data.data.conversations
        });
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  const formatMessagePreview = (message: Message) => {
    if (message.messageType === 'image') return '📷 Image';
    if (message.messageType === 'file') return `📄 ${message.fileName || 'File'}`;
    return message.content.length > 50 
      ? message.content.substring(0, 50) + '...' 
      : message.content;
  };

  return (
    <div className="search-container">
      <div className="search-input-container">
        <input
          type="text"
          placeholder="Search messages and conversations..."
          value={query}
          onChange={handleSearchChange}
          className="search-input"
        />
        {isSearching && <div className="search-spinner">🔍</div>}
      </div>

      {query && (
        <div className="search-results">
          <div className="search-tabs">
            <button
              className={activeTab === 'messages' ? 'active' : ''}
              onClick={() => setActiveTab('messages')}
            >
              Messages ({searchResults.messages.length})
            </button>
            <button
              className={activeTab === 'conversations' ? 'active' : ''}
              onClick={() => setActiveTab('conversations')}
            >
              Conversations ({searchResults.conversations.length})
            </button>
          </div>

          <div className="search-results-list">
            {activeTab === 'messages' ? (
              searchResults.messages.length > 0 ? (
                searchResults.messages.map(message => (
                  <div
                    key={message.id}
                    className="search-result-item"
                    onClick={() => onSearchResultClick(message)}
                  >
                    <div className="result-sender">
                      {message.sender.username}
                    </div>
                    <div className="result-content">
                      {formatMessagePreview(message)}
                    </div>
                    <div className="result-time">
                      {new Date(message.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-results">No messages found</div>
              )
            ) : (
              searchResults.conversations.length > 0 ? (
                searchResults.conversations.map(conversation => (
                  <div
                    key={conversation.id}
                    className="search-result-item"
                    onClick={() => onSearchResultClick(conversation)}
                  >
                    <div className="conversation-name">
                      {conversation.isGroup 
                        ? `👥 ${conversation.groupName}`
                        : `💬 ${conversation.participants[0]?.username}`
                      }
                    </div>
                    <div className="participants-count">
                      {conversation.participants.length} participants
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-results">No conversations found</div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Search;