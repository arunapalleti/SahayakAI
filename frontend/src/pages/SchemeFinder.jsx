import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./SchemeFinder.css";
import API_BASE_URL from "../config/api";

function SchemeFinder() {
  const [schemes, setSchemes] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch schemes from the backend
   // Fetch schemes from the backend
  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/schemes`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to fetch schemes."
          );
        }

        setSchemes(data.schemes || []);
      } catch (err) {
        console.error("Scheme fetching error:", err);
        setError(
          "Unable to load government schemes. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  // Get available categories
  const categories = [
    "All",
    ...new Set(schemes.map((scheme) => scheme.category))
  ];

  // Search and category filtering
  const filteredSchemes = schemes.filter((scheme) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      scheme.scheme_name?.toLowerCase().includes(searchText) ||
      scheme.category?.toLowerCase().includes(searchText) ||
      scheme.description?.toLowerCase().includes(searchText) ||
      scheme.ministry?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      scheme.category?.toLowerCase() ===
        selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="scheme-page">

      {/* HEADER */}
      <header className="scheme-header">
        <Link to="/dashboard" className="back-link">
          ← Back to Dashboard
        </Link>

        <h1>🔍 Government Scheme Finder</h1>

        <p>
          Discover government schemes and benefits designed for you.
        </p>
      </header>

      {/* SEARCH SECTION */}
      <section className="scheme-search-section">
        <input
          type="text"
          placeholder="Search schemes by name, category or ministry..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button type="button">
          Search
        </button>
      </section>

      {/* CATEGORY SECTION */}
      <section className="scheme-category-section">
        <h2>Browse Categories</h2>

        <div className="scheme-category-buttons">
          {categories.map((category) => (
            <button
              key={category}
              className={
                selectedCategory === category ? "selected" : ""
              }
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      {/* SCHEME RESULTS */}
      <section className="scheme-results">
        <h2>Available Government Schemes</h2>

        {loading && (
          <p>Loading government schemes...</p>
        )}

        {error && (
          <p className="scheme-error">{error}</p>
        )}

        {!loading &&
          !error &&
          filteredSchemes.length === 0 && (
            <p className="no-schemes">
              No schemes found. Try another search.
            </p>
          )}

        <div className="scheme-grid">

          {filteredSchemes.map((scheme) => (
            <div className="scheme-card" key={scheme.id}>

              <span className="scheme-category-tag">
                {scheme.category}
              </span>

              <h3>{scheme.scheme_name}</h3>

              <p className="scheme-ministry">
                {scheme.ministry}
              </p>

              <p>{scheme.description}</p>

              <div className="scheme-details">

                <h4>Benefits</h4>
                <p>{scheme.benefits}</p>

                <h4>Eligibility</h4>
                <p>{scheme.eligibility}</p>

                <h4>Required Documents</h4>

                <ul>
                  {scheme.required_documents?.map(
                    (document, index) => (
                      <li key={index}>{document}</li>
                    )
                  )}
                </ul>

              </div>

              <a
                href={scheme.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="scheme-apply-btn"
              >
                Visit Official Website →
              </a>

            </div>
          ))}

        </div>
      </section>

    </div>
  );
}

export default SchemeFinder;