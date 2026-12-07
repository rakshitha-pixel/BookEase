import type {
    Request,
    Response,
    NextFunction
} from "express";

export const errorHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err.code === 11000) {
        return res.status(409).json({
            message: "Email or appointment slot already exists"
        });
    }

    if (
        err.name === "ValidationError" ||
        err.name === "CastError" ||
        err.type === "entity.parse.failed"
    ) {
        return res.status(400).json({
            message: "Invalid request data"
        });
    }

    console.error(err);

    res.status(500).json({
        message: "Internal server error"
    });
};