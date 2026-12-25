import {Router} from "express";
import notificationController from "./notification.controller.js";
import {authMiddleware} from "../middleware/auth.middleware.js";
const router=Router();router.use(authMiddleware);
router.get("/",notificationController.getMine);
router.patch("/read-all",notificationController.markAllAsRead);
router.patch("/:id/read",notificationController.markAsRead);
export default router;
