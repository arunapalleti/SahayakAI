import pool from "../config/db.js";

// ======================================
// GET ALL NOTIFICATIONS
// ======================================

export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT *
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      notifications: result.rows
    });

  } catch (error) {
    console.error("Get Notifications Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications"
    });
  }
};


// ======================================
// GET UNREAD NOTIFICATION COUNT
// ======================================

export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT COUNT(*) AS unread_count
       FROM notifications
       WHERE user_id = $1
       AND is_read = FALSE`,
      [userId]
    );

    res.json({
      success: true,
      unreadCount: Number(result.rows[0].unread_count)
    });

  } catch (error) {
    console.error("Unread Count Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch unread count"
    });
  }
};


// ======================================
// MARK ONE NOTIFICATION AS READ
// ======================================

export const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;

    const result = await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [notificationId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.json({
      success: true,
      message: "Notification marked as read",
      notification: result.rows[0]
    });

  } catch (error) {
    console.error("Mark Read Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notification"
    });
  }
};


// ======================================
// MARK ALL NOTIFICATIONS AS READ
// ======================================

export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1
       AND is_read = FALSE`,
      [userId]
    );

    res.json({
      success: true,
      message: "All notifications marked as read"
    });

  } catch (error) {
    console.error("Mark All Read Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notifications"
    });
  }
};


// ======================================
// DELETE NOTIFICATION
// ======================================

export const deleteNotification = async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;

    const result = await pool.query(
      `DELETE FROM notifications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [notificationId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.json({
      success: true,
      message: "Notification deleted successfully"
    });

  } catch (error) {
    console.error("Delete Notification Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete notification"
    });
  }
};