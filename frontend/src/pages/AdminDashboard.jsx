import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import API_BASE_URL from "../config/api";

function AdminDashboard() {
  const navigate = useNavigate();

  const [statistics, setStatistics] = useState({
    totalUsers: 0,
    totalSchemes: 0,
    totalApplications: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAdminDashboard = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "`${API_BASE_URL}/api/admin/dashboard`",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load dashboard.");
        }

        setStatistics(data.statistics);

      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminDashboard();
  }, []);

  if (loading) {
    return <h2>Loading Admin Dashboard...</h2>;
  }

  if (error) {
    return <h2>{error}</h2>;
  }

  return (
    <div className="admin-dashboard">

      <header className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Welcome to Sahayak AI Administration Panel</p>
      </header>

      <section className="admin-navigation">

        <button
          className="admin-nav-button active"
          onClick={() => navigate("/admin")}
        >
          🏠 Dashboard
        </button>

        <button
          className="admin-nav-button"
          onClick={() => navigate("/admin/users")}
        >
          👥 User Management
        </button>

        <button
          className="admin-nav-button"
          onClick={() => navigate("/admin/applications")}
        >
          📄 Application Management
        </button>

        <button
          className="admin-nav-button"
          onClick={() => navigate("/admin/schemes")}
        >
          📚 Scheme Management
        </button>

      </section>

      <section className="admin-stats">

        <div className="admin-card">
          <div className="admin-icon">👥</div>
          <h3>Total Users</h3>
          <h2>{statistics.totalUsers}</h2>
        </div>

        <div
          className="admin-card clickable-admin-card"
          onClick={() => navigate("/admin/schemes")}
          role="button"
          tabIndex={0}
          title="Click to manage all government schemes"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate("/admin/schemes");
            }
          }}
        >
          <div className="admin-icon">📚</div>
          <h3>Total Schemes</h3>
          <h2>{statistics.totalSchemes}</h2>
          <p>Click to manage schemes →</p>
        </div>

        <div className="admin-card">
          <div className="admin-icon">📄</div>
          <h3>Total Applications</h3>
          <h2>{statistics.totalApplications}</h2>
        </div>

      </section>

    </div>
  );
}

export default AdminDashboard;