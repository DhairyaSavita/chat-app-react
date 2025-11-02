import React, { useState, useEffect } from 'react';
import { Conversation, User } from '../../types';
import { chatAPI, userAPI } from '../../utils/api';

interface SidebarProps {
  conversations: Conversation[];
  onSelectConversation: (conversation: Conversation) => void;
  selectedConversation: Conversation | null;
  onNewConversation: (conversation: Conversation) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  onSelectConversation,
  selectedConversation,
  onNewConversation,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [showUserList, setShowUserList] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await userAPI.getUsers();
      setUsers(response.data.data.users);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const startConversation = async (userId: string) => {
    try {
      const response = await chatAPI.createConversation(userId);
      onNewConversation(response.data.data.conversation);
      setShowUserList(false);
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  const createGroup = async () => {
    try {
      const response = await chatAPI.createGroup(groupName, selectedUsers);
      onNewConversation(response.data.data.conversation);
      setShowGroupModal(false);
      setGroupName('');
      setSelectedUsers([]);
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Chats</h2>
        <div className="sidebar-actions">
          <button onClick={() => setShowUserList(true)}>New Chat</button>
          <button onClick={() => setShowGroupModal(true)}>New Group</button>
        </div>
      </div>

      <div className="conversation-list">
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`conversation-item ${
              selectedConversation?.id === conversation.id ? 'active' : ''
            }`}
            onClick={() => onSelectConversation(conversation)}
          >
            <div className="conversation-name">
              {conversation.isGroup
                ? conversation.groupName
                : conversation.participants.find(p => p.id !== selectedConversation?.participants.find(sp => sp.id !== p.id)?.id)?.username || conversation.participants[0]?.username}
            </div>
            <div className="conversation-preview">
              {conversation.isGroup && 'Group • '}
              {conversation.participants.length} participants
            </div>
          </div>
        ))}
      </div>

      {/* User List Modal */}
      {showUserList && (
        <div className="modal">
          <div className="modal-content">
            <h3>Select User</h3>
            {users.map((user) => (
              <div
                key={user.id}
                className="user-item"
                onClick={() => startConversation(user.id)}
              >
                {user.username}
              </div>
            ))}
            <button onClick={() => setShowUserList(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Group Creation Modal */}
      {showGroupModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Create Group</h3>
            <input
              type="text"
              placeholder="Group Name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
            <div className="user-selection">
              {users.map((user) => (
                <div key={user.id} className="user-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(user.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedUsers([...selectedUsers, user.id]);
                      } else {
                        setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                      }
                    }}
                  />
                  <label>{user.username}</label>
                </div>
              ))}
            </div>
            <button onClick={createGroup}>Create Group</button>
            <button onClick={() => setShowGroupModal(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;