import pool from "../config/db.js";

// ======================================
// ADD A NEW APPLICATION
// ======================================

export const addApplication = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      scheme_id,
      application_number,
      application_date,
      remarks
    } = req.body;

    if (
      !scheme_id ||
      !application_number?.trim() ||
      !application_date
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required application details."
      });
    }

    const result = await pool.query(
      `INSERT INTO applications
       (user_id, scheme_id, application_number, application_date, remarks)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        userId,
        scheme_id,
        application_number.trim(),
        application_date,
        remarks || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Application added successfully!",
      application: result.rows[0]
    });

  } catch (error) {
    console.error("Add Application Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to add application."
    });
  }
};


// ======================================
// GET LOGGED-IN USER'S APPLICATIONS
// ======================================

export const getMyApplications = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
          a.*,
          s.scheme_name,
          s.category,
          s.ministry
       FROM applications a
       LEFT JOIN schemes s ON a.scheme_id = s.id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      applications: result.rows
    });

  } catch (error) {
    console.error("Get Applications Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch applications."
    });
  }
};


// ======================================
// ADMIN: UPDATE APPLICATION STATUS
// AND CREATE AUTOMATIC NOTIFICATION
// ======================================

export const updateApplicationStatus = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    const allowedStatuses = [
      "Submitted",
      "Under Review",
      "Approved",
      "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status."
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Find application and its owner
    const applicationResult = await client.query(
      `SELECT
          a.*,
          s.scheme_name
       FROM applications a
       LEFT JOIN schemes s ON a.scheme_id = s.id
       WHERE a.id = $1
       FOR UPDATE OF a`,
      [id]
    );

    if (applicationResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const application = applicationResult.rows[0];

    // Avoid duplicate history and notifications
    if (application.status === status) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "Application already has this status.",
        application
      });
    }

    // Update application status
    const updatedResult = await client.query(
      `UPDATE applications
       SET status = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    // Save status history
    await client.query(
      `INSERT INTO application_status_history
       (application_id, status, remarks)
       VALUES ($1, $2, $3)`,
      [id, status, remarks || null]
    );

    // Prepare notification
    const schemeName =
      application.scheme_name || "your scheme application";

    let notificationTitle = "Application Status Updated";
    let notificationMessage = "";

    switch (status) {
      case "Submitted":
        notificationMessage =
          `Your application for ${schemeName} has been submitted successfully.`;
        break;

      case "Under Review":
        notificationMessage =
          `Your application for ${schemeName} is currently under review.`;
        break;

      case "Approved":
        notificationTitle = "Application Approved";
        notificationMessage =
          `Congratulations! Your application for ${schemeName} has been approved.`;
        break;

      case "Rejected":
        notificationTitle = "Application Rejected";
        notificationMessage =
          `Your application for ${schemeName} has been rejected. Please check the remarks for further details.`;
        break;
    }

    // Create notification for application owner
    await client.query(
      `INSERT INTO notifications
       (user_id, application_id, title, message, type)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        application.user_id,
        application.id,
        notificationTitle,
        notificationMessage,
        "Application Update"
      ]
    );

    // Commit all changes together
    await client.query("COMMIT");
    transactionStarted = false;

    res.status(200).json({
      success: true,
      message: "Application status updated and notification sent!",
      application: updatedResult.rows[0]
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Update Application Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update application status."
    });

  } finally {
    if (client) {
      client.release();
    }
  }
};


// ======================================
// DELETE APPLICATION
// ======================================

export const deleteApplication = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM applications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Application deleted successfully!"
    });

  } catch (error) {
    console.error("Delete Application Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete application."
    });
  }
};


// ======================================
// GET APPLICATION STATUS HISTORY
// ======================================

export const getApplicationHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Verify application ownership
    const application = await pool.query(
      `SELECT id
       FROM applications
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (application.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const result = await pool.query(
      `SELECT
          id,
          application_id,
          status,
          remarks,
          changed_at
       FROM application_status_history
       WHERE application_id = $1
       ORDER BY changed_at ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      history: result.rows
    });

  } catch (error) {
    console.error("Get Application History Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch application history."
    });
  }
};