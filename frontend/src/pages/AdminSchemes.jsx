import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminSchemes.css";
import API_BASE_URL from "../config/api";

const API_URL = `${API_BASE_URL}/api/schemes/admin/all`;
const STATUS_API = `${API_BASE_URL}/api/schemes/admin`;
function AdminSchemes() {
  const navigate = useNavigate();

  const [schemes, setSchemes] = useState([]);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch schemes.");
        }

        setSchemes(data.schemes || []);
      } catch (err) {
        console.error("Admin Schemes Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  // ACTIVATE / DEACTIVATE SCHEME
  const handleToggleStatus = async (scheme) => {
    const action = scheme.is_active ? "deactivate" : "activate";

    if (
      scheme.is_active &&
      !window.confirm(
        `Are you sure you want to deactivate "${scheme.scheme_name}"?`
      )
    ) {
      return;
    }

    try {
      setUpdatingId(scheme.id);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${STATUS_API}/${scheme.id}/status`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update scheme status.");
      }

      // Update scheme immediately without refreshing
      setSchemes((previousSchemes) =>
        previousSchemes.map((item) =>
          item.id === scheme.id
            ? { ...item, is_active: data.scheme.is_active }
            : item
        )
      );

      alert(data.message);
    } catch (err) {
      console.error("Scheme Status Error:", err);
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const categories = [
    "All",
    ...new Set(schemes.map((scheme) => scheme.category).filter(Boolean))
  ];

  const filteredSchemes = schemes.filter((scheme) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      scheme.scheme_name?.toLowerCase().includes(searchText) ||
      scheme.category?.toLowerCase().includes(searchText) ||
      scheme.ministry?.toLowerCase().includes(searchText);

    const matchesCategory =
      filterCategory === "All" ||
      scheme.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  const activeCount = schemes.filter(
    (scheme) => scheme.is_active === true
  ).length;

  const inactiveCount = schemes.length - activeCount;

  return (
    <div className="admin-schemes-page">

      <header className="admin-schemes-header">

        <button
          className="schemes-back-btn"
          onClick={() => navigate("/admin")}
        >
          ← Back to Dashboard
        </button>

        <h1>Government Schemes Management</h1>

        <p>View and manage all government schemes in Sahayak AI.</p>

      </header>
<button
  className="scheme-form-back"
  onClick={() => navigate("/admin/schemes/add")}
>
  + Add New Scheme
</button>
      <section className="admin-schemes-stats">

        <div className="admin-scheme-stat-card">
          <h3>Total Schemes</h3>
          <h2>{schemes.length}</h2>
        </div>

        <div className="admin-scheme-stat-card">
          <h3>Active Schemes</h3>
          <h2>{activeCount}</h2>
        </div>

        <div className="admin-scheme-stat-card">
          <h3>Inactive Schemes</h3>
          <h2>{inactiveCount}</h2>
        </div>

      </section>

      <section className="admin-schemes-controls">

        <input
          type="text"
          placeholder="Search scheme name, category or ministry..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All Categories" : category}
            </option>
          ))}
        </select>

      </section>

      {error && (
        <div className="admin-schemes-error">
          {error}
        </div>
      )}

      <div className="admin-schemes-table-container">

        {loading ? (

          <p className="admin-schemes-message">
            Loading government schemes...
          </p>

        ) : filteredSchemes.length === 0 ? (

          <p className="admin-schemes-message">
            No schemes found.
          </p>

        ) : (

          <table className="admin-schemes-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Scheme Name</th>
                <th>Category</th>
                <th>Ministry</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {filteredSchemes.map((scheme) => (

                <tr key={scheme.id}>

                  <td>{scheme.id}</td>

                  <td>{scheme.scheme_name}</td>

                  <td>{scheme.category || "Not available"}</td>

                  <td>{scheme.ministry || "Not available"}</td>

                  <td>
                    <span
                      className={
                        scheme.is_active
                          ? "scheme-active"
                          : "scheme-inactive"
                      }
                    >
                      {scheme.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <button
                      className={
                        scheme.is_active
                          ? "scheme-deactivate-btn"
                          : "scheme-activate-btn"
                      }
                      onClick={() => handleToggleStatus(scheme)}
                      disabled={updatingId === scheme.id}
                    >
                      {updatingId === scheme.id
                        ? "Updating..."
                        : scheme.is_active
                        ? "Deactivate"
                        : "Activate"}
                    </button>
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </div>

      {!loading && (
        <p className="admin-schemes-count">
          Showing {filteredSchemes.length} of {schemes.length} schemes
        </p>
      )}

    </div>
  );
}

export default AdminSchemes;