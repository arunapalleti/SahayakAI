import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./AdminApplicationDetails.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/api/admin/applications`;

function AdminApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${API_URL}/${id}/details`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch details.");
        }

        setApplication(data.application);
        setHistory(data.history || []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id]);

  if (loading) {
    return <div className="admin-details-loading">Loading application details...</div>;
  }

  if (error) {
    return (
      <div className="admin-details-page">
        <button onClick={() => navigate("/admin/applications")}>
          ← Back to Applications
        </button>
        <p className="admin-details-error">{error}</p>
      </div>
    );
  }

  if (!application) return null;

  return (
    <div className="admin-details-page">

      <button
        className="admin-details-back"
        onClick={() => navigate("/admin/applications")}
      >
        ← Back to Applications
      </button>

      <h1>Application Details</h1>
      <p className="admin-details-subtitle">
        Review applicant information and application progress.
      </p>

      {/* Applicant Information */}

      <section className="admin-details-card">
        <h2>Applicant Information</h2>

        <div className="admin-details-grid">
          <div>
            <label>Applicant Name</label>
            <p>{application.full_name || "Not available"}</p>
          </div>

          <div>
            <label>Email</label>
            <p>{application.email || "Not available"}</p>
          </div>

          <div>
            <label>Phone</label>
            <p>{application.phone || "Not available"}</p>
          </div>

          <div>
            <label>User ID</label>
            <p>{application.user_id}</p>
          </div>
        </div>
      </section>

      {/* Scheme Information */}

      <section className="admin-details-card">
        <h2>Scheme Information</h2>

        <div className="admin-details-grid">
          <div>
            <label>Scheme Name</label>
            <p>{application.scheme_name || "Not available"}</p>
          </div>

          <div>
            <label>Category</label>
            <p>{application.category || "Not available"}</p>
          </div>

          <div>
            <label>Ministry</label>
            <p>{application.ministry || "Not available"}</p>
          </div>

          <div>
            <label>Scheme ID</label>
            <p>{application.scheme_id}</p>
          </div>
        </div>

        {application.description && (
          <div className="admin-details-description">
            <label>Description</label>
            <p>{application.description}</p>
          </div>
        )}
      </section>

      {/* Application Information */}

      <section className="admin-details-card">
        <h2>Application Information</h2>

        <div className="admin-details-grid">
          <div>
            <label>Application Number</label>
            <p>{application.application_number || "Not available"}</p>
          </div>

          <div>
            <label>Application Date</label>
            <p>
              {application.application_date
                ? new Date(application.application_date).toLocaleDateString()
                : "Not available"}
            </p>
          </div>

          <div>
            <label>Current Status</label>
            <p className={`admin-status ${application.status?.toLowerCase().replaceAll(" ", "-")}`}>
              {application.status}
            </p>
          </div>

          <div>
            <label>Last Updated</label>
            <p>
              {application.updated_at
                ? new Date(application.updated_at).toLocaleString()
                : "Not available"}
            </p>
          </div>
        </div>

        <div className="admin-details-description">
          <label>Latest Admin Remarks</label>
          <p>{application.remarks || "No remarks added."}</p>
        </div>
      </section>

      {/* Application Timeline */}

      <section className="admin-details-card">
        <h2>Application Status History</h2>

        {history.length === 0 ? (
          <p className="admin-details-empty">
            No status history available.
          </p>
        ) : (
          <div className="admin-timeline">
            {history.map((item) => (
              <div className="admin-timeline-item" key={item.id}>
                <div className="admin-timeline-dot"></div>

                <div className="admin-timeline-content">
                  <h3>{item.status}</h3>

                  <p>
                    {item.remarks || "No remarks provided."}
                  </p>

                  <small>
                    {new Date(item.created_at).toLocaleString()}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}

export default AdminApplicationDetails;