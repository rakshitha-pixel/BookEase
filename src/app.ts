import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes";
import appointmentRoutes from "./routes/appointment.routes";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "Appointment Booking API is running"
    });
});

app.use("/api/auth", authRoutes);

app.use("/api/appointments", appointmentRoutes);

app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

app.use(errorHandler);

export default app;