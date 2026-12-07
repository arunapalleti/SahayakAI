import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminUsers.css";
import API_BASE_URL from "../config/api";
function AdminUsers() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Fetch all users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        "`${API_BASE_URL}/api/admin/users`",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch users.");
      }

      setUsers(data.users || []);

    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Activate or deactivate a user
  const toggleUserStatus = async (user) => {
    const newStatus = !user.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${user.full_name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user.id);

      const token = localStorage.getItem("token");

      const response = await fetch(
       `${API_BASE_URL}/api/admin/users/${user.id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            is_active: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status.");
      }

      alert(data.message);

      await fetchUsers();

      if (selectedUser?.id === user.id) {
        setSelectedUser({
          ...user,
          is_active: newStatus
        });
      }

    } catch (error) {
      alert(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Search users
  const filteredUsers = users.filter((user) =>
    user.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    user.email?.toLowerCase().includes(search.toLowerCase())
  );

  // User statistics
  const activeUsers = users.filter(
    (user) => user.is_active
  ).length;

  const inactiveUsers = users.filter(
    (user) => !user.is_active
  ).length;

  return (
    <div className="admin-users">

      {/* Header */}
      <div className="users-header">

        <button
          className="back-dashboard-btn"
          onClick={() => navigate("/admin")}
        >
          ← Back to Dashboard
        </button>

        <h1>User Management</h1>

        <p>Manage registered Sahayak AI users.</p>

      </div>

      {/* Loading */}
      {loading && (
        <h2 className="users-message">Loading users...</h2>
      )}

      {/* Error */}
      {!loading && error && (
        <h2 className="users-message">{error}</h2>
      )}

      {!loading && !error && (
        <>

          {/* ACCOUNT SUMMARY */}
          <div className="users-summary">

            <div>
              <h3>Total Users</h3>
              <h2>{users.length}</h2>
            </div>

            <div>
              <h3>Active Users</h3>
              <h2 className="active-count">{activeUsers}</h2>
            </div>

            <div>
              <h3>Inactive Users</h3>
              <h2 className="inactive-count">{inactiveUsers}</h2>
            </div>

          </div>

          {/* SEARCH */}
          <div className="users-search">

            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          {/* USERS TABLE */}
          <div className="users-table-container">

            <table className="users-table">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Status</th>
                  <th>Registered Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredUsers.length > 0 ? (

                  filteredUsers.map((user) => (

                    <tr key={user.id}>

                      <td>{user.id}</td>

                      <td>{user.full_name}</td>

                      <td>{user.email}</td>

                      <td>
                        <span className={`user-role ${user.role}`}>
                          {user.role}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            user.is_active
                              ? "account-status active"
                              : "account-status inactive"
                          }
                        >
                          {user.is_active ? "● Active" : "● Inactive"}
                        </span>
                      </td>

                      <td>
                        {new Date(user.created_at).toLocaleDateString(
                          "en-IN",
                          { timeZone: "Asia/Kolkata" }
                        )}
                      </td>

                      <td className="user-action-buttons">

                        <button
                          className="view-user-btn"
                          onClick={() => setSelectedUser(user)}
                        >
                          View
                        </button>

                        {user.role === "user" && (

                          <button
                            className={
                              user.is_active
                                ? "deactivate-user-btn"
                                : "activate-user-btn"
                            }
                            disabled={updatingId === user.id}
                            onClick={() => toggleUserStatus(user)}
                          >
                            {updatingId === user.id
                              ? "Updating..."
                              : user.is_active
                                ? "Deactivate"
                                : "Activate"}
                          </button>

                        )}

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="7">
                      No users found.
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

          {/* Refresh Button */}
          <button
            className="refresh-users-btn"
            onClick={fetchUsers}
          >
            🔄 Refresh Users
          </button>

        </>
      )}

      {/* USER DETAILS POPUP */}
      {selectedUser && (

        <div
          className="user-modal-overlay"
          onClick={() => setSelectedUser(null)}
        >

          <div
            className="user-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="close-user-modal"
              onClick={() => setSelectedUser(null)}
            >
              ×
            </button>

            <h2>User Details</h2>

            <div className="user-detail-item">
              <strong>User ID:</strong>
              <span>{selectedUser.id}</span>
            </div>

            <div className="user-detail-item">
              <strong>Full Name:</strong>
              <span>{selectedUser.full_name}</span>
            </div>

            <div className="user-detail-item">
              <strong>Email:</strong>
              <span>{selectedUser.email}</span>
            </div>

            <div className="user-detail-item">
              <strong>Phone Number:</strong>
              <span>{selectedUser.phone || "Not available"}</span>
            </div>

            <div className="user-detail-item">
              <strong>Account Role:</strong>
              <span>{selectedUser.role}</span>
            </div>

            <div className="user-detail-item">
              <strong>Account Status:</strong>
              <span>
                {selectedUser.is_active ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="user-detail-item">
              <strong>Registration Date:</strong>
              <span>
                {new Date(selectedUser.created_at).toLocaleDateString(
                  "en-IN",
                  { timeZone: "Asia/Kolkata" }
                )}
              </span>
            </div>

            <button
              className="close-details-btn"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminUsers;