import mongoose from "mongoose";
import app from "./app";

const PORT = Number(process.env.PORT || 8000);
const MONGO_URI = process.env.MONGO_URI;

async function startServer() {
    try {
        if (!MONGO_URI || !process.env.JWT_SECRET) {
            throw new Error("Environment variables are missing");
        }

        await mongoose.connect(MONGO_URI);

        console.log("MongoDB connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
}

startServer();