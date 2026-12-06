
import pool from "../config/db.js";

// ==========================================
// USER: GET ALL ACTIVE SCHEMES
// ==========================================

export const getAllSchemes = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM schemes
       WHERE is_active = TRUE
       ORDER BY id DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      schemes: result.rows
    });
  } catch (error) {
    console.error("Get schemes error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch government schemes."
    });
  }
};

// ==========================================
// USER: SEARCH ACTIVE SCHEMES
// ==========================================

export const searchSchemes = async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword || !keyword.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search keyword."
      });
    }

    const searchValue = `%${keyword.trim()}%`;

    const result = await pool.query(
      `SELECT * FROM schemes
       WHERE is_active = TRUE
       AND (
         scheme_name ILIKE $1
         OR category ILIKE $1
         OR description ILIKE $1
         OR ministry ILIKE $1
       )
       ORDER BY id DESC`,
      [searchValue]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      schemes: result.rows
    });
  } catch (error) {
    console.error("Search schemes error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to search schemes."
    });
  }
};

// ==========================================
// USER: FILTER SCHEMES BY CATEGORY
// ==========================================

export const getSchemesByCategory = async (req, res) => {
  try {
    const { category } = req.params;

    const result = await pool.query(
      `SELECT * FROM schemes
       WHERE is_active = TRUE
       AND category ILIKE $1
       ORDER BY id DESC`,
      [category]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      schemes: result.rows
    });
  } catch (error) {
    console.error("Category filter error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to filter schemes."
    });
  }
};

// ==========================================
// ADMIN: GET ALL SCHEMES
// ==========================================

export const getAdminSchemes = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM schemes ORDER BY id DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      schemes: result.rows
    });
  } catch (error) {
    console.error("Admin get schemes error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch schemes."
    });
  }
};

// ==========================================
// ADMIN: ADD SCHEME
// ==========================================

export const addScheme = async (req, res) => {
  try {
    const {
      scheme_name,
      ministry,
      category,
      description,
      benefits,
      eligibility,
      required_documents,
      state,
      official_url
    } = req.body;

    if (
      !scheme_name?.trim() ||
      !ministry?.trim() ||
      !category?.trim() ||
      !description?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheme name, ministry, category and description are required."
      });
    }

    const result = await pool.query(
      `INSERT INTO schemes (
        scheme_name, ministry, category, description,
        benefits, eligibility, required_documents,
        state, official_url, is_active
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE)
      RETURNING *`,
      [
        scheme_name.trim(),
        ministry.trim(),
        category.trim(),
        description.trim(),
        benefits || "",
        eligibility || "",
        Array.isArray(required_documents) ? required_documents : [],
        state || "All India",
        official_url || ""
      ]
    );

    res.status(201).json({
      success: true,
      message: "Government scheme added successfully.",
      scheme: result.rows[0]
    });
  } catch (error) {
    console.error("Add scheme error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add scheme."
    });
  }
};

// ==========================================
// ADMIN: UPDATE SCHEME
// ==========================================

export const updateScheme = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      scheme_name,
      ministry,
      category,
      description,
      benefits,
      eligibility,
      required_documents,
      state,
      official_url
    } = req.body;

    if (
      !scheme_name?.trim() ||
      !ministry?.trim() ||
      !category?.trim() ||
      !description?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Scheme name, ministry, category and description are required."
      });
    }

    const result = await pool.query(
      `UPDATE schemes
       SET scheme_name = $1,
           ministry = $2,
           category = $3,
           description = $4,
           benefits = $5,
           eligibility = $6,
           required_documents = $7,
           state = $8,
           official_url = $9
       WHERE id = $10
       RETURNING *`,
      [
        scheme_name.trim(),
        ministry.trim(),
        category.trim(),
        description.trim(),
        benefits || "",
        eligibility || "",
        Array.isArray(required_documents) ? required_documents : [],
        state || "All India",
        official_url || "",
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Scheme not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Scheme updated successfully.",
      scheme: result.rows[0]
    });
  } catch (error) {
    console.error("Update scheme error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update scheme."
    });
  }
};

// ==========================================
// ADMIN: ACTIVATE / DEACTIVATE SCHEME
// ==========================================

export const toggleSchemeStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE schemes
       SET is_active = NOT is_active
       WHERE id = $1
       RETURNING id, scheme_name, is_active`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Scheme not found."
      });
    }

    res.status(200).json({
      success: true,
      message: result.rows[0].is_active
        ? "Scheme activated successfully."
        : "Scheme deactivated successfully.",
      scheme: result.rows[0]
    });
  } catch (error) {
    console.error("Toggle scheme error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to change scheme status."
    });
  }
};
