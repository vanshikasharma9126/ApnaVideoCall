
import express from "express";
import { createServer } from "node:http";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";

import { connectToSocket } from "./controllers/socketManager.js";
import userRoutes from "./routes/users.routes.js";

dotenv.config();

const app = express();
const server = createServer(app);

connectToSocket(server);

const PORT = process.env.PORT || 8000;

app.set("port", PORT);

app.use(cors());

app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({
    limit: "40kb",
    extended: true
}));

app.use("/api/v1/users", userRoutes);

const start = async () => {

    try {

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from environment variables.");
        }

        const connectionDb = await mongoose.connect(
            process.env.MONGO_URI
        );

        console.log(
            `MongoDB connected: ${connectionDb.connection.host}`
        );

        server.listen(PORT, () => {
            console.log(`Server listening on port ${PORT}`);
        });

    } catch (error) {

        console.error("Backend startup failed:", error.message);
        process.exit(1);

    }

};

start();
