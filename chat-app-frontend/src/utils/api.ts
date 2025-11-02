import axios from 'axios';


const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (username: string, email: string, password: string) =>
    api.post('/auth/register', { username, email, password }),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const chatAPI = {
  getConversations: () => api.get('/chat/conversations'),
  createConversation: (participantId: string) =>
    api.post('/chat/conversations', { participantId }),
  createGroup: (groupName: string, participants: string[]) =>
    api.post('/chat/groups', { groupName, participants }),
  getMessages: (conversationId: string, page = 1, limit = 50) =>
    api.get(`/chat/conversations/${conversationId}/messages?page=${page}&limit=${limit}`),
  sendMessage: (conversationId: string, content: string, replyToId?: string) =>
    api.post(`/chat/conversations/${conversationId}/messages`, { content, replyToId }),
  deleteMessage: (messageId: string) =>
    api.delete(`/chat/messages/${messageId}`),
};

export const uploadAPI = {
  uploadFile: (conversationId: string, file: File, content?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('conversationId', conversationId);
    if (content) {
      formData.append('content', content);
    }
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const reactionAPI = {
  addReaction: (messageId: string, emoji: string) =>
    api.post(`/reactions/messages/${messageId}/reactions`, { emoji }),
  removeReaction: (messageId: string, emoji: string) =>
    api.delete(`/reactions/messages/${messageId}/reactions/${emoji}`),
  getReactions: (messageId: string) =>
    api.get(`/reactions/messages/${messageId}/reactions`),
};

export const searchAPI = {
  searchMessages: (query: string, conversationId?: string, page = 1, limit = 20) => {
    const params: any = { q: query, page, limit };
    if (conversationId) params.conversationId = conversationId;
    return api.get('/search/messages', { params });
  },
  searchConversations: (query: string) =>
    api.get('/search/conversations', { params: { q: query } }),
};

export const notificationAPI = {
  subscribe: (subscription: any) =>
    api.post('/notifications/subscribe', subscription),
  unsubscribe: (endpoint: string) =>
    api.post('/notifications/unsubscribe', { endpoint }),
  getNotifications: (page = 1, limit = 20) =>
    api.get('/notifications', { params: { page, limit } }),
  markAsRead: (notificationId: string) =>
    api.patch(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.post('/notifications/read-all'),
  deleteNotification: (notificationId: string) =>
    api.delete(`/notifications/${notificationId}`),
};

export const callAPI = {
  initiateCall: (conversationId: string, callType: 'audio' | 'video') =>
    api.post('/calls/initiate', { conversationId, callType }),
  joinCall: (callId: string) => api.post(`/calls/${callId}/join`),
  leaveCall: (callId: string) => api.post(`/calls/${callId}/leave`),
  endCall: (callId: string) => api.post(`/calls/${callId}/end`),
  getCall: (callId: string) => api.get(`/calls/${callId}`),
  getCallHistory: (conversationId: string, page = 1, limit = 20) =>
    api.get(`/calls/conversations/${conversationId}/history`, { 
      params: { page, limit } 
    }),
};

export const userAPI = {
  getUsers: () => api.get('/users'),
  getUser: (userId: string) => api.get(`/users/${userId}`),
  updateProfile: (data: { username?: string; status?: string; avatar?: string }) =>
    api.put('/users/profile', data),
  getCommonGroups: (userId: string) => api.get(`/users/${userId}/common-groups`),
};

export default api;