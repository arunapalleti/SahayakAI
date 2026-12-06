import express from "express";

import {
  addApplication,
  getMyApplications,
  updateApplicationStatus,
  deleteApplication,
  getApplicationHistory
} from "../controllers/applicationController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", addApplication);

router.get("/", getMyApplications);

router.get("/:id/history", getApplicationHistory);

// Admin only
router.put(
  "/:id/status",
  adminMiddleware,
  updateApplicationStatus
);

router.delete("/:id", deleteApplication);

export default router;