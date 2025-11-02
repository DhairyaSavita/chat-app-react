// Base User interface
export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Base Reaction interface
export interface Reaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  user: User;
  createdAt: string;
  updatedAt: string;
}

// Base Message interface
export interface Message {
  id: string;
  conversationId: string;
  sender: User;
  content: string;
  messageType: 'text' | 'image' | 'file' | 'audio' | 'video' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  thumbnailUrl?: string;
  isEdited?: boolean;
  editedAt?: string;
  replyTo?: Message;
  isDeleted?: boolean;
  reactions?: Reaction[];
  createdAt: string;
  updatedAt: string;
}

// Base Conversation interface
export interface Conversation {
  id: string;
  participants: User[];
  isGroup: boolean;
  groupName?: string;
  groupDescription?: string;
  groupAvatar?: string;
  groupAdmin?: string;
  lastMessageAt?: string;
  Messages?: Message[];
  createdAt: string;
  updatedAt: string;
}

// Call interface
export interface Call {
  id: string;
  conversationId: string;
  initiatorId: string;
  recipientId?: string;
  callType: 'audio' | 'video';
  status: 'initiated' | 'ringing' | 'active' | 'ended' | 'missed' | 'rejected';
  startedAt?: string;
  endedAt?: string;
  duration: number;
  initiator?: User;
  recipient?: User;
  createdAt: string;
  updatedAt: string;
}

// Notification interface
export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'call' | 'reaction' | 'group_invite' | 'system';
  title: string;
  body?: string;
  data?: any;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}