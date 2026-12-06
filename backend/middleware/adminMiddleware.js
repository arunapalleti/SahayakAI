const adminMiddleware = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please login first."
      });
    }

    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required."
      });
    }

    next();

  } catch (error) {
    console.error("Admin Middleware Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Server error."
    });
  }
};

export default adminMiddleware;