import type { Request, Response } from "express";
import Appointment from "../models/appointment.model";

// Generate 30-minute slots from 9 AM to 5 PM
const slots = Array.from({ length: 16 }, (_, i) => {
    const hour = 9 + Math.floor(i / 2);
    const minute = i % 2 === 0 ? "00" : "30";

    return `${String(hour).padStart(2, "0")}:${minute}`;
});

// Validate calendar date
function validDate(date: unknown): date is string {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );
}

// Validate appointment date and time
function validSlot(date: unknown, time: unknown) {
    if (
        !validDate(date) ||
        typeof time !== "string" ||
        !slots.includes(time)
    ) {
        return false;
    }

    const appointmentTime = new Date(
        `${date}T${time}:00+05:30`
    );

    return appointmentTime.getTime() > Date.now();
}

// CREATE APPOINTMENT
export const createAppointment = async (
    req: Request,
    res: Response
) => {
    const { date, time, reason } = req.body || {};

    if (
        !validSlot(date, time) ||
        typeof reason !== "string" ||
        !reason.trim()
    ) {
        return res.status(400).json({
            message: "Valid future slot and reason required"
        });
    }

    const appointment = await Appointment.create({
        userId: res.locals.userId,
        date,
        time,
        reason
    });

    res.status(201).json({
        message: "Appointment booked successfully",
        data: appointment
    });
};

// GET ALL USER APPOINTMENTS
export const getAppointments = async (
    req: Request,
    res: Response
) => {
    const appointments = await Appointment.find({
        userId: res.locals.userId
    });

    res.status(200).json({
        data: appointments
    });
};

// GET APPOINTMENT BY ID
export const getAppointmentById = async (
    req: Request,
    res: Response
) => {
    const appointment = await Appointment.findOne({
        _id: req.params.id,
        userId: res.locals.userId
    });

    if (!appointment) {
        return res.status(404).json({
            message: "Appointment not found"
        });
    }

    res.status(200).json({
        data: appointment
    });
};

// UPDATE APPOINTMENT
export const updateAppointment = async (
    req: Request,
    res: Response
) => {
    const { date, time, reason } = req.body || {};

    if (
        !validSlot(date, time) ||
        typeof reason !== "string" ||
        !reason.trim()
    ) {
        return res.status(400).json({
            message: "Valid future slot and reason required"
        });
    }

    const appointment = await Appointment.findOneAndUpdate(
        {
            _id: req.params.id,
            userId: res.locals.userId,
            status: { $in: ["Pending", "Confirmed"] },
            active: true
        },
        {
            $set: { date, time, reason }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!appointment) {
        return res.status(404).json({
            message: "Appointment not found or cannot be updated"
        });
    }

    res.status(200).json({
        message: "Appointment updated successfully",
        data: appointment
    });
};

// CANCEL APPOINTMENT
export const cancelAppointment = async (
    req: Request,
    res: Response
) => {
    const appointment = await Appointment.findOneAndUpdate(
        {
            _id: req.params.id,
            userId: res.locals.userId,
            status: { $in: ["Pending", "Confirmed"] },
            active: true
        },
        {
            $set: {
                status: "Cancelled",
                active: false
            }
        },
        { new: true }
    );

    if (!appointment) {
        return res.status(404).json({
            message: "Appointment not found or cannot be cancelled"
        });
    }

    res.status(200).json({
        message: "Appointment cancelled successfully",
        data: appointment
    });
};

// GET AVAILABLE SLOTS
export const getAvailableSlots = async (
    req: Request,
    res: Response
) => {
    const date = req.query.date;

    if (!validDate(date)) {
        return res.status(400).json({
            message: "Provide date in YYYY-MM-DD format"
        });
    }

    const booked = await Appointment.find({
        date,
        active: true
    });

    const bookedTimes = new Set(
        booked.map(a => a.time)
    );

    const availableSlots = slots.filter(
        time =>
            !bookedTimes.has(time) &&
            validSlot(date, time)
    );

    res.status(200).json({
        date,
        availableSlots
    });
};