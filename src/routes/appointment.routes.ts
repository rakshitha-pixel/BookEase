
import { Router } from "express";

import {
    createAppointment,
    getAppointments,
    getAppointmentById,
    updateAppointment,
    cancelAppointment,
    getAvailableSlots
} from "../controllers/appointment.controller";

import { checkToken } from "../middleware/auth.middleware";

const router = Router();

// Protect all appointment routes
router.use(checkToken);

// Get available appointment slots
router.get("/available-slots", getAvailableSlots);

// Get all appointments
router.get("/", getAppointments);

// Create a new appointment
router.post("/", createAppointment);

// Get appointment by ID
router.get("/:id", getAppointmentById);

// Update / reschedule appointment
router.put("/:id", updateAppointment);

// Cancel appointment
router.patch("/:id/cancel", cancelAppointment);

// Default export
export default router;
