import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminApplications.css";
import API_BASE_URL from "../config/api";

const API_URL = `${API_BASE_URL}/api/admin/applications`;
const STATUS_API = `${API_BASE_URL}/api/applications`;

function AdminApplications() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const statuses = [
    "Submitted",
    "Under Review",
    "Approved",
    "Rejected"
  ];

  // FETCH APPLICATIONS

  const fetchApplications = async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch applications."
        );
      }

      setApplications(data.applications || []);

    } catch (err) {
      console.error("Fetch Applications Error:", err);
      setError(err.message || "Something went wrong.");

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApplications();

  }, []);

  // UPDATE APPLICATION STATUS

  const updateStatus = async (applicationId, newStatus) => {
    try {
      setUpdatingId(applicationId);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${STATUS_API}/${applicationId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: newStatus,
            remarks: "Status updated by administrator."
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update status."
        );
      }

      // Update only the changed application.
      setApplications((previousApplications) =>
        previousApplications.map((application) =>
          application.id === applicationId
            ? {
                ...application,
                status: newStatus,
                remarks: "Status updated by administrator."
              }
            : application
        )
      );

      alert("Application status updated successfully!");

    } catch (err) {
      console.error("Update Status Error:", err);
      setError(err.message);

    } finally {
      setUpdatingId(null);
    }
  };

  // SEARCH AND FILTER

  const filteredApplications = applications.filter(
    (application) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        application.full_name?.toLowerCase().includes(searchText) ||
        application.email?.toLowerCase().includes(searchText) ||
        application.application_number?.toLowerCase().includes(searchText) ||
        application.scheme_name?.toLowerCase().includes(searchText);

      const matchesStatus =
        filterStatus === "All" ||
        application.status === filterStatus;

      return matchesSearch && matchesStatus;
    }
  );

  // STATISTICS

  const totalApplications = applications.length;

  const pendingApplications = applications.filter(
    (app) =>
      app.status === "Submitted" ||
      app.status === "Under Review"
  ).length;

  const approvedApplications = applications.filter(
    (app) => app.status === "Approved"
  ).length;

  const rejectedApplications = applications.filter(
    (app) => app.status === "Rejected"
  ).length;

  // REFRESH

  const handleRefresh = () => {
    setRefreshing(true);
    fetchApplications(false);
  };

  return (
    <div className="admin-applications-page">

      {/* HEADER */}

      <div className="admin-applications-header">

        <button
          className="back-dashboard-btn"
          onClick={() => navigate("/admin")}
        >
          ← Back to Dashboard
        </button>

        <h1>Application Management</h1>

        <p>
          Manage and monitor government scheme applications.
        </p>

      </div>

      {/* STATISTICS */}

      <div className="application-statistics">

        <div className="application-stat-card">
          <h3>Total Applications</h3>
          <h2>{totalApplications}</h2>
        </div>

        <div className="application-stat-card">
          <h3>Pending Applications</h3>
          <h2>{pendingApplications}</h2>
        </div>

        <div className="application-stat-card">
          <h3>Approved Applications</h3>
          <h2>{approvedApplications}</h2>
        </div>

        <div className="application-stat-card">
          <h3>Rejected Applications</h3>
          <h2>{rejectedApplications}</h2>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <div className="application-controls">

        <input
          type="text"
          placeholder="Search by name, email, scheme or application number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="All">All Statuses</option>

          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}

        </select>

      </div>

      {/* ERROR */}

      {error && (
        <div className="application-error">
          {error}
        </div>
      )}

      {/* APPLICATION TABLE */}

      <div className="applications-table-container">

        {loading ? (

          <p className="application-message">
            Loading applications...
          </p>

        ) : filteredApplications.length === 0 ? (

          <p className="application-message">
            No applications found.
          </p>

        ) : (

          <table className="admin-applications-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Applicant</th>
                <th>Email</th>
                <th>Scheme</th>
                <th>Application Number</th>
                <th>Application Date</th>
                <th>Status</th>
                <th>Update Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredApplications.map((application) => (

                <tr key={application.id}>

                  <td>{application.id}</td>

                  <td>{application.full_name}</td>

                  <td>{application.email}</td>

                  <td>
                    {application.scheme_name || "Not available"}
                  </td>

                  <td>
                    {application.application_number || "Not available"}
                  </td>

                  <td>
                    {application.application_date
                      ? new Date(
                          application.application_date
                        ).toLocaleDateString("en-IN")
                      : "Not available"}
                  </td>

                  <td>
                    <span
                      className={`application-status ${
                        application.status?.toLowerCase().replace(/\s+/g, "-")
                      }`}
                    >
                      {application.status}
                    </span>
                  </td>

                  <td>

                    <select
                      value={application.status}
                      disabled={updatingId === application.id}
                      onChange={(e) =>
                        updateStatus(
                          application.id,
                          e.target.value
                        )
                      }
                    >

                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}

                    </select>

                    {updatingId === application.id && (
                      <small>Updating...</small>
                    )}

                  </td>

                  <td>

                    <button
                      className="view-details-btn"
                      onClick={() =>
                        navigate(
                          `/admin/applications/${application.id}`
                        )
                      }
                    >
                      View Details
                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </div>

      {/* REFRESH */}

      <button
        className="refresh-applications-btn"
        onClick={handleRefresh}
        disabled={loading || refreshing}
      >
        {refreshing ? "Refreshing..." : "🔄 Refresh Applications"}
      </button>

    </div>
  );
}

export default AdminApplications;