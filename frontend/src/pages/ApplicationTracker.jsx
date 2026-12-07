import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./ApplicationTracker.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/api`;

function ApplicationTracker() {
  const [applications, setApplications] = useState([]);
  const [schemes, setSchemes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Timeline states
  const [history, setHistory] = useState({});
  const [expandedApplication, setExpandedApplication] = useState(null);
  const [historyLoading, setHistoryLoading] = useState({});
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [deletingApplication, setDeletingApplication] = useState(null);

  const [formData, setFormData] = useState({
    scheme_id: "",
    application_number: "",
    application_date: "",
    remarks: ""
  });

  const token = localStorage.getItem("token");

  // Fetch data when page loads
  useEffect(() => {
    fetchSchemes();
    fetchApplications();
  }, []);

  // Fetch schemes
  const fetchSchemes = async () => {
    try {
      const response = await fetch(`${API_URL}/schemes`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error("Unable to load schemes.");
      }

      const schemeList = Array.isArray(data)
        ? data
        : data.schemes || data.data || [];

      setSchemes(schemeList);
    } catch (err) {
      console.error("Scheme loading error:", err);
    }
  };

  // Fetch applications
  const fetchApplications = async () => {
    try {
      const response = await fetch(`${API_URL}/applications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load applications.");
      }

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch application history
  const fetchApplicationHistory = async (id) => {
    setHistoryLoading(prev => ({
      ...prev,
      [id]: true
    }));

    try {
      const response = await fetch(
        `${API_URL}/applications/${id}/history`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load history.");
      }

      setHistory(prev => ({
        ...prev,
        [id]: data.history || []
      }));

    } catch (err) {
      setError(err.message || "Unable to fetch application history.");
    } finally {
      setHistoryLoading(prev => ({
        ...prev,
        [id]: false
      }));
    }
  };

  // Open or close timeline
  const toggleTimeline = async (id) => {
    if (expandedApplication === id) {
      setExpandedApplication(null);
      return;
    }

    setExpandedApplication(id);
    setError("");

    if (!history[id]) {
      await fetchApplicationHistory(id);
    }
  };

  // Handle form input
  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  // Add new application
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setMessage("");
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add application.");
      }

      setMessage("Application added successfully!");

      setFormData({
        scheme_id: "",
        application_number: "",
        application_date: "",
        remarks: ""
      });

      await fetchApplications();

    } catch (err) {
      setError(err.message || "Server connection failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // Update application status
  const updateStatus = async (id, status) => {
    setMessage("");
    setError("");
    setUpdatingStatus(id);

    try {
      const response = await fetch(
        `${API_URL}/applications/${id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status.");
      }

      setMessage("Application status updated successfully!");

      await fetchApplications();

      // Clear old timeline history
      setHistory(prev => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });

      // Reload timeline if currently open
      if (expandedApplication === id) {
        await fetchApplicationHistory(id);
      }

    } catch (err) {
      setError(err.message || "Unable to update application status.");
      await fetchApplications();
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Delete application
  const deleteApplication = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    setMessage("");
    setError("");
    setDeletingApplication(id);

    try {
      const response = await fetch(
        `${API_URL}/applications/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete application.");
      }

      setMessage("Application deleted successfully!");

      setHistory(prev => {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      });

      if (expandedApplication === id) {
        setExpandedApplication(null);
      }

      await fetchApplications();

    } catch (err) {
      setError(err.message || "Unable to delete application.");
    } finally {
      setDeletingApplication(null);
    }
  };

  // Status CSS class
  const getStatusClass = (status) => {
    switch (status) {
      case "Approved":
        return "approved";

      case "Rejected":
        return "rejected";

      case "Under Review":
        return "under-review";

      default:
        return "submitted";
    }
  };

  // Format date and time
  const formatDateTime = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Format application date
  const formatDate = (date) => {
    if (!date) return "Not available";

    const formattedDate = new Date(date);

    if (isNaN(formattedDate.getTime())) {
      return "Not available";
    }

    return formattedDate.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // Statistics
  const totalApplications = applications.length;

  const submittedCount = applications.filter(
    a => a.status === "Submitted"
  ).length;

  const reviewCount = applications.filter(
    a => a.status === "Under Review"
  ).length;

  const approvedCount = applications.filter(
    a => a.status === "Approved"
  ).length;

  const rejectedCount = applications.filter(
    a => a.status === "Rejected"
  ).length;

  if (loading) {
    return (
      <div className="tracker-loading">
        Loading applications...
      </div>
    );
  }

  return (
    <div className="tracker-page">

      {/* Header */}
      <div className="tracker-header">
        <div>
          <h1>📄 Application Tracker</h1>
          <p>
            Track and manage your government scheme applications.
          </p>
        </div>

        <Link to="/dashboard" className="tracker-back">
          ← Dashboard
        </Link>
      </div>

      {/* Messages */}
      {message && (
        <div className="tracker-success">
          ✓ {message}
        </div>
      )}

      {error && (
        <div className="tracker-error">
          ⚠ {error}
        </div>
      )}

      {/* Statistics */}
      <div className="tracker-stats">

        <div className="tracker-stat-card total-stat">
          <h3>{totalApplications}</h3>
          <p>Total Applications</p>
        </div>

        <div className="tracker-stat-card submitted-stat">
          <h3>{submittedCount}</h3>
          <p>Submitted</p>
        </div>

        <div className="tracker-stat-card review-stat">
          <h3>{reviewCount}</h3>
          <p>Under Review</p>
        </div>

        <div className="tracker-stat-card approved-stat">
          <h3>{approvedCount}</h3>
          <p>Approved</p>
        </div>

        <div className="tracker-stat-card rejected-stat">
          <h3>{rejectedCount}</h3>
          <p>Rejected</p>
        </div>

      </div>

      {/* Add Application Form */}
      <div className="tracker-form-card">

        <h2>➕ Add New Application</h2>

        <form onSubmit={handleSubmit}>

          <div className="tracker-form-grid">

            <div className="tracker-input-group">
              <label>Select Government Scheme</label>

              <select
                name="scheme_id"
                value={formData.scheme_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Scheme</option>

                {schemes.map(scheme => (
                  <option key={scheme.id} value={scheme.id}>
                    {scheme.scheme_name}
                  </option>
                ))}

              </select>
            </div>

            <div className="tracker-input-group">
              <label>Application Number</label>

              <input
                type="text"
                name="application_number"
                placeholder="Enter application number"
                value={formData.application_number}
                onChange={handleChange}
                required
              />
            </div>

            <div className="tracker-input-group">
              <label>Application Date</label>

              <input
                type="date"
                name="application_date"
                value={formData.application_date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="tracker-input-group">
              <label>Remarks</label>

              <input
                type="text"
                name="remarks"
                placeholder="Optional remarks"
                value={formData.remarks}
                onChange={handleChange}
              />
            </div>

          </div>

          <button
            type="submit"
            className="tracker-submit"
            disabled={submitting}
          >
            {submitting ? "Adding Application..." : "Add Application"}
          </button>

        </form>

      </div>

      {/* Application List */}
      <div className="tracker-list-card">

        <h2>📋 My Applications</h2>

        {applications.length === 0 ? (

          <div className="tracker-empty">
            <h3>📭 No Applications Found</h3>
            <p>
              You haven't added any government scheme applications yet.
            </p>
            <p>Add your first application using the form above.</p>
          </div>

        ) : (

          <div className="tracker-table-wrapper">

            <table className="tracker-table">

              <thead>
                <tr>
                  <th>Scheme Name</th>
                  <th>Application Number</th>
                  <th>Application Date</th>
                  <th>Status</th>
                  <th>Update Status</th>
                  <th>Progress</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {applications.map(application => (

                  <React.Fragment key={application.id}>

                    <tr>

                      <td>
                        {application.scheme_name || "Scheme unavailable"}
                      </td>

                      <td>{application.application_number}</td>

                      <td>
                        {formatDate(application.application_date)}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${getStatusClass(application.status)}`}
                        >
                          {application.status}
                        </span>
                      </td>

                      <td>
                        <select
                          value={application.status}
                          disabled={updatingStatus === application.id}
                          onChange={(e) =>
                            updateStatus(application.id, e.target.value)
                          }
                        >
                          <option value="Submitted">Submitted</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>

                        {updatingStatus === application.id && (
                          <small className="tracker-action-loading">
                            Updating...
                          </small>
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="tracker-progress-button"
                          onClick={() => toggleTimeline(application.id)}
                        >
                          {expandedApplication === application.id
                            ? "Hide Progress ↑"
                            : "View Progress →"}
                        </button>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="tracker-delete"
                          disabled={deletingApplication === application.id}
                          onClick={() => deleteApplication(application.id)}
                        >
                          {deletingApplication === application.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </td>

                    </tr>

                    {/* Application Timeline */}
                    {expandedApplication === application.id && (

                      <tr className="timeline-table-row">

                        <td colSpan="7">

                          <div className="application-timeline">

                            <h3>📊 Application Progress</h3>

                            {historyLoading[application.id] ? (

                              <p>Loading application history...</p>

                            ) : history[application.id]?.length > 0 ? (

                              <div className="timeline-list">

                                {history[application.id].map(item => (

                                  <div
                                    className="timeline-item"
                                    key={item.id}
                                  >

                                    <div
                                      className={`timeline-marker ${getStatusClass(item.status)}`}
                                    >
                                      {item.status === "Rejected"
                                        ? "✕"
                                        : "✓"}
                                    </div>

                                    <div className="timeline-content">

                                      <h4>{item.status}</h4>

                                      <p>
                                        {item.remarks || "Status updated"}
                                      </p>

                                      <span>
                                        {formatDateTime(item.changed_at)}
                                      </span>

                                    </div>

                                  </div>

                                ))}

                              </div>

                            ) : (

                              <p>
                                No progress history available yet.
                              </p>

                            )}

                          </div>

                        </td>

                      </tr>

                    )}

                  </React.Fragment>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default ApplicationTracker;