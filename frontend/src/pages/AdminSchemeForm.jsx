import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminSchemeForm.css";
import API_BASE_URL from "../config/api";

function AdminSchemeForm() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    scheme_name: "",
    ministry: "",
    category: "",
    description: "",
    benefits: "",
    eligibility: "",
    required_documents: "",
    state: "All India",
    official_url: ""
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const response = await fetch(
        "`${API_BASE_URL}/api/schemes/admin/add`",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...formData,
            required_documents: formData.required_documents
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add scheme.");
      }

      alert("Government scheme added successfully!");

      navigate("/admin/schemes");

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-scheme-form-page">

      <button
        className="scheme-form-back"
        onClick={() => navigate("/admin/schemes")}
      >
        ← Back to Schemes
      </button>

      <div className="admin-scheme-form-container">

        <h1>Add Government Scheme</h1>
        <p>Enter the government scheme details below.</p>

        <form onSubmit={handleSubmit}>

          <label>Scheme Name *</label>
          <input
            name="scheme_name"
            value={formData.scheme_name}
            onChange={handleChange}
            required
          />

          <label>Ministry *</label>
          <input
            name="ministry"
            value={formData.ministry}
            onChange={handleChange}
            required
          />

          <label>Category *</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          >
            <option value="">Select Category</option>
            <option>Agriculture</option>
            <option>Education</option>
            <option>Healthcare</option>
            <option>Housing</option>
            <option>Employment</option>
            <option>Women Welfare</option>
            <option>Other</option>
          </select>

          <label>Description *</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />

          <label>Benefits</label>
          <textarea
            name="benefits"
            value={formData.benefits}
            onChange={handleChange}
          />

          <label>Eligibility</label>
          <textarea
            name="eligibility"
            value={formData.eligibility}
            onChange={handleChange}
          />

          <label>Required Documents</label>
          <input
            name="required_documents"
            placeholder="Aadhaar Card, Income Certificate"
            value={formData.required_documents}
            onChange={handleChange}
          />

          <label>State</label>
          <input
            name="state"
            value={formData.state}
            onChange={handleChange}
          />

          <label>Official Website URL</label>
          <input
            name="official_url"
            type="url"
            value={formData.official_url}
            onChange={handleChange}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Adding Scheme..." : "Add Scheme"}
          </button>

        </form>

      </div>
    </div>
  );
}

export default AdminSchemeForm;