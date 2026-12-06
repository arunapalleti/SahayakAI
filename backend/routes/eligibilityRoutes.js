import express from "express";
import { checkEligibility } from "../controllers/eligibilityController.js";

const router = express.Router();

// Check user eligibility for government schemes
router.post("/check", checkEligibility);

export default router;