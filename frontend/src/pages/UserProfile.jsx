import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./UserProfile.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/api/auth`;

function UserProfile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    role: "",
    createdAt: ""
  });

  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const token = localStorage.getItem("token");

  // =====================================
  // FETCH PROFILE
  // =====================================

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_URL}/profile`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return;
        }

        throw new Error(data.message || "Unable to load profile.");
      }

      setProfile(data.user);

      // Keep dashboard user information updated
      localStorage.setItem("user", JSON.stringify(data.user));

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetchProfile();
  }, []);

  // =====================================
  // HANDLE PROFILE INPUT
  // =====================================

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // =====================================
  // UPDATE PROFILE
  // =====================================

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName: profile.fullName,
          phone: profile.phone
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed.");
      }

      setProfile(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      setEditMode(false);
      setMessage("Profile updated successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // HANDLE PASSWORD INPUT
  // =====================================

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // =====================================
  // CHANGE PASSWORD
  // =====================================

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (passwordData.newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await fetch(`${API_URL}/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password change failed.");
      }

      setMessage("Password changed successfully. Please login again.");

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setChangingPassword(false);

      // End the current local session
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  // =====================================
  // FORMAT REGISTRATION DATE
  // =====================================

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  // =====================================
  // LOADING SCREEN
  // =====================================

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="user-profile-page">

      {/* Header */}

      <header className="profile-header">

        <div>
          <h1>👤 My Profile</h1>
          <p>Manage your Sahayak AI account information.</p>
        </div>

        <Link to="/dashboard" className="profile-back-button">
          ← Back to Dashboard
        </Link>

      </header>

      {/* Messages */}

      {message && (
        <div className="profile-success">
          {message}
        </div>
      )}

      {error && (
        <div className="profile-error">
          {error}
        </div>
      )}

      {/* Profile Information */}

      <section className="profile-main-card">

        <div className="profile-card-heading">

          <div className="profile-avatar">
            👤
          </div>

          <div>
            <h2>{profile.fullName}</h2>
            <span className="profile-role">
              {profile.role || "User"}
            </span>
          </div>

        </div>

        <div className="profile-divider"></div>

        <div className="profile-section-heading">

          <h3>Personal Information</h3>

          {!editMode && (
            <button
              className="profile-edit-button"
              onClick={() => {
                setMessage("");
                setError("");
                setEditMode(true);
              }}
            >
              ✏️ Edit Profile
            </button>
          )}

        </div>

        <form onSubmit={handleProfileUpdate}>

          <div className="profile-form-grid">

            <div className="profile-field">

              <label>Full Name</label>

              <input
                type="text"
                name="fullName"
                value={profile.fullName || ""}
                onChange={handleProfileChange}
                disabled={!editMode}
                required
              />

            </div>

            <div className="profile-field">

              <label>Email Address</label>

              <input
                type="email"
                value={profile.email || ""}
                disabled
              />

              <small>Email address cannot be changed here.</small>

            </div>

            <div className="profile-field">

              <label>Phone Number</label>

              <input
                type="tel"
                name="phone"
                value={profile.phone || ""}
                onChange={handleProfileChange}
                disabled={!editMode}
                maxLength="10"
                pattern="[0-9]{10}"
                required
              />

            </div>

            <div className="profile-field">

              <label>Account Role</label>

              <input
                type="text"
                value={profile.role || "User"}
                disabled
              />

            </div>

            <div className="profile-field">

              <label>Registration Date</label>

              <input
                type="text"
                value={formatDate(profile.createdAt)}
                disabled
              />

            </div>

          </div>

          {editMode && (
            <div className="profile-form-actions">

              <button
                type="submit"
                className="profile-save-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="profile-cancel-button"
                onClick={() => {
                  setEditMode(false);
                  fetchProfile();
                }}
              >
                Cancel
              </button>

            </div>
          )}

        </form>

      </section>

      {/* Password Section */}

      <section className="password-main-card">

        <div className="password-heading">

          <div>
            <h3>🔐 Security & Password</h3>

            <p>
              Keep your account secure by updating your password.
            </p>
          </div>

          {!changingPassword && (
            <button
              className="profile-edit-button"
              onClick={() => {
                setMessage("");
                setError("");
                setChangingPassword(true);
              }}
            >
              Change Password
            </button>
          )}

        </div>

        {changingPassword && (

          <form onSubmit={handleChangePassword}>

            <div className="password-form-grid">

              <div className="profile-field">

                <label>Current Password</label>

                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  required
                />

              </div>

              <div className="profile-field">

                <label>New Password</label>

                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  minLength="8"
                  required
                />

              </div>

              <div className="profile-field">

                <label>Confirm New Password</label>

                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  minLength="8"
                  required
                />

              </div>

            </div>

            <div className="profile-form-actions">

              <button
                type="submit"
                className="profile-save-button"
                disabled={passwordLoading}
              >
                {passwordLoading ? "Updating..." : "Update Password"}
              </button>

              <button
                type="button"
                className="profile-cancel-button"
                onClick={() => {
                  setChangingPassword(false);

                  setPasswordData({
                    currentPassword: "",
                    newPassword: "",
                    confirmPassword: ""
                  });
                }}
              >
                Cancel
              </button>

            </div>

          </form>

        )}

      </section>

      <footer className="profile-footer">
        © 2026 Sahayak AI | Making Government Benefits Accessible to Everyone.
      </footer>

    </div>
  );
}

export default UserProfile;