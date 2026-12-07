import type {
    Request,
    Response,
    NextFunction
} from "express";

import jwt from "jsonwebtoken";
import User from "../models/user.model";

export const checkToken = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Token missing"
        });
    }

    const token = header.slice(7);

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET as string,
            { algorithms: ["HS256"] }
        );
    } catch {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

    if (
        typeof decoded === "string" ||
        typeof decoded.userId !== "string"
    ) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }

    const user = await User.exists({
        _id: decoded.userId
    });

    if (!user) {
        return res.status(401).json({
            message: "User no longer exists"
        });
    }

    res.locals.userId = decoded.userId;

    next();
};