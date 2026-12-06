
import express from "express";

import {
  getAllSchemes,
  searchSchemes,
  getSchemesByCategory,
  getAdminSchemes,
  addScheme,
  updateScheme,
  toggleSchemeStatus
} from "../controllers/schemeController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// ==========================================
// USER ROUTES
// ==========================================

router.get("/", getAllSchemes);
router.get("/search", searchSchemes);
router.get("/category/:category", getSchemesByCategory);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.get(
  "/admin/all",
  authMiddleware,
  adminMiddleware,
  getAdminSchemes
);

router.post(
  "/admin/add",
  authMiddleware,
  adminMiddleware,
  addScheme
);

router.put(
  "/admin/:id",
  authMiddleware,
  adminMiddleware,
  updateScheme
);

router.put(
  "/admin/:id/status",
  authMiddleware,
  adminMiddleware,
  toggleSchemeStatus
);

export default router;
