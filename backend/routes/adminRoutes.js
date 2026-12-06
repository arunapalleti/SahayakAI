import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Protect all admin routes
router.use(authMiddleware);
router.use(adminMiddleware);

// ======================================
// ADMIN DASHBOARD STATISTICS
// ======================================

router.get("/dashboard", async (req, res) => {
  try {
    const usersResult = await pool.query(
      "SELECT COUNT(*) FROM users"
    );

    // Count ALL schemes, including inactive schemes
    const schemesResult = await pool.query(
      "SELECT COUNT(*) FROM schemes"
    );

    const applicationsResult = await pool.query(
      "SELECT COUNT(*) FROM applications"
    );

    res.status(200).json({
      success: true,
      message: "Admin dashboard data fetched successfully.",
      statistics: {
        totalUsers: Number(usersResult.rows[0].count),
        totalSchemes: Number(schemesResult.rows[0].count),
        totalApplications: Number(applicationsResult.rows[0].count)
      }
    });

  } catch (error) {
    console.error("Admin Dashboard Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch admin dashboard data."
    });
  }
});
    
// ======================================
// GET ALL REGISTERED USERS
// ======================================

router.get("/users", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        full_name,
        email,
        phone,
        role,
        is_active,
        created_at
       FROM users
       ORDER BY created_at DESC`
    );

    res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      totalUsers: result.rows.length,
      users: result.rows
    });

  } catch (error) {
    console.error("Fetch Users Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch users."
    });
  }
});

// ======================================
// ACTIVATE / DEACTIVATE USER
// ======================================

router.put("/users/:id/status", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { is_active } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid account status."
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2 AND role = 'user'
       RETURNING id, full_name, email, is_active`,
      [is_active, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found or account cannot be modified."
      });
    }

    res.status(200).json({
      success: true,
      message: is_active
        ? "User account activated successfully."
        : "User account deactivated successfully.",
      user: result.rows[0]
    });

  } catch (error) {
    console.error("Update User Status Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update user account status."
    });
  }
});

// ======================================
// GET ALL USERS' APPLICATIONS
// ======================================

router.get("/applications", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        a.id,
        a.user_id,
        a.scheme_id,
        a.application_number,
        a.application_date,
        a.status,
        a.remarks,
        a.created_at,
        a.updated_at,
        u.full_name,
        u.email,
        u.phone,
        s.scheme_name,
        s.category,
        s.ministry
       FROM applications a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN schemes s ON a.scheme_id = s.id
       ORDER BY a.created_at DESC`
    );

    res.status(200).json({
      success: true,
      message: "All applications fetched successfully.",
      totalApplications: result.rows.length,
      applications: result.rows
    });

  } catch (error) {
    console.error("Admin Applications Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch applications."
    });
  }
});
// ======================================
// GET APPLICATION DETAILS AND HISTORY
// ======================================

router.get("/applications/:id/details", async (req, res) => {
  try {
    const applicationId = Number(req.params.id);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID."
      });
    }

    // Fetch application and applicant details
    const applicationResult = await pool.query(
      `SELECT
        a.id,
        a.user_id,
        a.scheme_id,
        a.application_number,
        a.application_date,
        a.status,
        a.remarks,
        a.created_at,
        a.updated_at,
        u.full_name,
        u.email,
        u.phone,
        s.scheme_name,
        s.category,
        s.ministry,
        s.description
       FROM applications a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN schemes s ON a.scheme_id = s.id
       WHERE a.id = $1`,
      [applicationId]
    );

    if (applicationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    // Fetch complete status history

const historyResult = await pool.query(
  `SELECT
    id,
    application_id,
    status,
    remarks,
    changed_at
   FROM application_status_history
   WHERE application_id = $1
   ORDER BY changed_at ASC`,
  [applicationId]
);


    res.status(200).json({
      success: true,
      message: "Application details fetched successfully.",
      application: applicationResult.rows[0],
      history: historyResult.rows
    });

  } catch (error) {
    console.error("Admin Application Details Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch application details."
    });
  }
});

// ======================================
// ADMIN UPDATE APPLICATION STATUS
// ======================================

router.put("/applications/:id/status", async (req, res) => {
  const client = await pool.connect();

  try {
    const applicationId = Number(req.params.id);
    const { status, remarks } = req.body;

    const allowedStatuses = [
      "Submitted",
      "Under Review",
      "Approved",
      "Rejected"
    ];

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID."
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status."
      });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE applications
       SET status = $1,
           remarks = COALESCE($2, remarks),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [status, remarks || null, applicationId]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    await client.query(
      `INSERT INTO application_status_history
       (application_id, status, remarks)
       VALUES ($1, $2, $3)`,
      [
        applicationId,
        status,
        remarks || "Status updated by administrator."
      ]
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      application: result.rows[0]
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Admin Update Application Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update application status."
    });

  } finally {
    client.release();
  }
});

export default router;