
import { Server } from "socket.io";

const connections = {};
const messages = {};

/*
    Normalize meeting URL.

    Examples:
    http://localhost:3000/Pathak
    http://127.0.0.1:3000/pathak
    https://example.com/PATHAK/

    All become:
    /pathak
*/

const normalizeRoomId = (path) => {

    try {

        const url = new URL(String(path), "http://localhost");

        const roomId = (
            decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/"
        ).toLowerCase();

        return roomId;

    } catch (error) {

        console.error("Invalid meeting URL:", path);
        return null;

    }

};

export const connectToSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });

    io.on("connection", (socket) => {

        console.log("Socket connected:", socket.id);

        // =====================================
        // JOIN MEETING ROOM
        // =====================================

        socket.on("join-call", async (path) => {

            const roomId = normalizeRoomId(path);

            if (!roomId) {
                console.error("Could not determine meeting room:", path);
                return;
            }

            // Avoid duplicate joining
            if (socket.data.roomId === roomId) {
                return;
            }

            // Leave previous meeting room
            if (socket.data.roomId) {

                const previousRoom = socket.data.roomId;

                socket.to(previousRoom).emit("user-left", socket.id);

                socket.leave(previousRoom);

                if (connections[previousRoom]) {

                    connections[previousRoom] =
                        connections[previousRoom].filter(
                            id => id !== socket.id
                        );

                    if (connections[previousRoom].length === 0) {
                        delete connections[previousRoom];
                    }

                }

            }

            socket.data.roomId = roomId;

            // Create room if it does not exist
            if (!connections[roomId]) {
                connections[roomId] = [];
            }

            // Add participant
            if (!connections[roomId].includes(socket.id)) {
                connections[roomId].push(socket.id);
            }

            // Join Socket.IO room
            await socket.join(roomId);

            const participants = [...connections[roomId]];

            console.log("--------------------------------");
            console.log("Participant joined meeting");
            console.log("Meeting room:", roomId);
            console.log("Socket ID:", socket.id);
            console.log("Total participants:", participants.length);
            console.log("Participants:", participants);
            console.log("--------------------------------");

            // Notify participants about room state
            io.to(roomId).emit(
                "user-joined",
                socket.id,
                participants
            );

            // Send previous chat messages to new participant
            if (messages[roomId]) {

                messages[roomId].forEach(chat => {

                    socket.emit(
                        "chat-message",
                        chat.data,
                        chat.sender,
                        chat.socketIdSender
                    );

                });

            }

        });

        // =====================================
        // WEBRTC SIGNALING
        // =====================================

        socket.on("signal", (toId, message) => {

            console.log(
                "Sending WebRTC signal:",
                socket.id,
                "->",
                toId
            );

            io.to(toId).emit(
                "signal",
                socket.id,
                message
            );

        });

        // =====================================
        // CHAT MESSAGES
        // =====================================

        socket.on("chat-message", (data, sender) => {

            const roomId = socket.data.roomId;

            if (!roomId || !connections[roomId]) {
                return;
            }

            if (!messages[roomId]) {
                messages[roomId] = [];
            }

            const chatMessage = {
                sender: sender,
                data: data,
                socketIdSender: socket.id
            };

            messages[roomId].push(chatMessage);

            console.log(
                "Chat message in",
                roomId,
                ":",
                sender,
                data
            );

            // Broadcast message to all participants
            io.to(roomId).emit(
                "chat-message",
                data,
                sender,
                socket.id
            );

        });

        // =====================================
        // PARTICIPANT DISCONNECT
        // =====================================

        socket.on("disconnect", () => {

            const roomId = socket.data.roomId;

            console.log("Socket disconnected:", socket.id);

            if (!roomId || !connections[roomId]) {
                return;
            }

            // Notify remaining participants
            socket.to(roomId).emit("user-left", socket.id);

            // Remove participant
            connections[roomId] = connections[roomId].filter(
                id => id !== socket.id
            );

            // Delete empty room
            if (connections[roomId].length === 0) {

                delete connections[roomId];
                delete messages[roomId];

                console.log("Meeting room removed:", roomId);

            } else {

                console.log(
                    "Remaining participants:",
                    connections[roomId]
                );

            }

        });

    });

    return io;

};
