import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

// Create socket instance
export const socket: Socket = io(SOCKET_URL, {
  autoConnect: false,
  auth: (cb: (data: { token: string | null }) => void) => {
    const token = localStorage.getItem('token');
    cb({ token });
  }
});

// Connect socket when user is authenticated
export const connectSocket = (): void => {
  if (!socket.connected) {
    socket.connect();
  }
};

// Disconnect socket when user logs out
export const disconnectSocket = (): void => {
  if (socket.connected) {
    socket.disconnect();
  }
};