import { Router } from "express";

import {
    signup,
    login,
    getProfile
} from "../controllers/auth.controller";

import {
    checkToken
} from "../middleware/auth.middleware";

const router = Router();

router.post("/signup", signup);

router.post("/login", login);

router.get("/profile", checkToken, getProfile);

export default router;