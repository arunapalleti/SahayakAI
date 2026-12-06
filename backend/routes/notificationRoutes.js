import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(authMiddleware);

// Get unread count
router.get("/unread-count", getUnreadCount);

// Get all notifications
router.get("/", getNotifications);

// Mark all as read
router.put("/read-all", markAllAsRead);

// Mark one notification as read
router.put("/:id/read", markAsRead);

// Delete notification
router.delete("/:id", deleteNotification);

export default router;