const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const notificationService = require("../services/notificationService");

function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication error"));
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.user?.id);

    socket.on("sendMessage", async (data) => {
      io.emit("receiveMessage", data);
      await notificationService.notifyUser(data.receiverId, data.message);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.user?.id);
    });
  });

  return io;
}

module.exports = initializeSocket;
