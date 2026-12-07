import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./DocumentChecklist.css";
import API_BASE_URL from "../config/api";

function DocumentChecklist() {
  const [schemes, setSchemes] = useState([]);
  const [selectedScheme, setSelectedScheme] = useState("");
  const [checkedDocuments, setCheckedDocuments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load saved checklist data
  useEffect(() => {
    try {
      const savedData = localStorage.getItem("sahayak_document_checklist");

      if (savedData) {
        setCheckedDocuments(JSON.parse(savedData));
      }
    } catch (err) {
      console.error("Unable to load saved checklist:", err);
    }
  }, []);

  // Save checklist automatically
  useEffect(() => {
    localStorage.setItem(
      "sahayak_document_checklist",
      JSON.stringify(checkedDocuments)
    );
  }, [checkedDocuments]);

  // Fetch government schemes
  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const response = await fetch("`${API_BASE_URL}/api/schemes`");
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
        setError("Unable to load schemes. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  const currentScheme = schemes.find(
    (scheme) => String(scheme.id) === String(selectedScheme)
  );

  const documents = Array.isArray(currentScheme?.required_documents)
    ? currentScheme.required_documents
    : [];

  const currentCheckedDocuments =
    checkedDocuments[selectedScheme] || [];

  const checkedCount = documents.filter((document) =>
    currentCheckedDocuments.includes(document)
  ).length;

  const pendingCount = documents.length - checkedCount;

  const progress =
    documents.length > 0
      ? Math.round((checkedCount / documents.length) * 100)
      : 0;

  // Mark document as collected or pending
  const handleDocumentChange = (document) => {
    setCheckedDocuments((previous) => {
      const current = previous[selectedScheme] || [];

      const updated = current.includes(document)
        ? current.filter((item) => item !== document)
        : [...current, document];

      return {
        ...previous,
        [selectedScheme]: updated
      };
    });
  };

  // Reset checklist for selected scheme
  const handleReset = () => {
    if (!selectedScheme) return;

    const confirmReset = window.confirm(
      "Are you sure you want to reset this scheme's checklist?"
    );

    if (!confirmReset) return;

    setCheckedDocuments((previous) => {
      const updated = { ...previous };
      delete updated[selectedScheme];
      return updated;
    });
  };

  return (
    <div className="document-checklist-page">

      <nav className="checklist-navbar">
        <h2>📋 Sahayak AI</h2>

        <Link to="/dashboard" className="checklist-back-button">
          Back to Dashboard
        </Link>
      </nav>

      <div className="checklist-container">

        <div className="checklist-heading">
          <h1>Document Checklist</h1>

          <p>
            Keep track of the documents required before applying
            for a government scheme.
          </p>
        </div>

        {loading ? (
          <p className="checklist-message">Loading schemes...</p>
        ) : error ? (
          <p className="checklist-error">{error}</p>
        ) : (
          <>
            <div className="scheme-selection">
              <label>Select Government Scheme</label>

              <select
                value={selectedScheme}
                onChange={(e) => setSelectedScheme(e.target.value)}
              >
                <option value="">Choose a scheme</option>

                {schemes.map((scheme) => (
                  <option key={scheme.id} value={scheme.id}>
                    {scheme.scheme_name}
                  </option>
                ))}
              </select>
            </div>

            {currentScheme && (
              <div className="document-card">

                <h2>{currentScheme.scheme_name}</h2>

                <p className="document-ministry">
                  {currentScheme.ministry}
                </p>

                <h3>Required Documents</h3>

                {documents.length > 0 ? (
                  <>
                    {/* Progress section */}
                    <div className="document-progress">

                      <div className="progress-info">
                        <span>Document Collection Progress</span>
                        <strong>
                          {checkedCount} / {documents.length}
                        </strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>

                      <p className="progress-percentage">
                        {progress}% completed
                      </p>

                      <div className="document-summary">

                        <div className="summary-box collected-box">
                          <span>Collected</span>
                          <strong>{checkedCount}</strong>
                        </div>

                        <div className="summary-box pending-box">
                          <span>Pending</span>
                          <strong>{pendingCount}</strong>
                        </div>

                        <div className="summary-box total-box">
                          <span>Total</span>
                          <strong>{documents.length}</strong>
                        </div>

                      </div>
                    </div>

                    {/* Document list */}
                    <div className="document-list">

                      {documents.map((document, index) => {
                        const isChecked =
                          currentCheckedDocuments.includes(document);

                        return (
                          <label
                            className={`document-item ${
                              isChecked ? "document-collected" : ""
                            }`}
                            key={`${document}-${index}`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                handleDocumentChange(document)
                              }
                            />

                            <span>{document}</span>

                            <small>
                              {isChecked ? "Collected" : "Pending"}
                            </small>
                          </label>
                        );
                      })}

                    </div>

                    {/* Completion message */}
                    {progress === 100 ? (
                      <div className="checklist-success">
                        🎉 Congratulations! You have collected all
                        the listed documents.
                      </div>
                    ) : (
                      <div className="checklist-pending">
                        📌 You still need to collect {pendingCount} more
                        document(s).
                      </div>
                    )}

                    <button
                      type="button"
                      className="reset-checklist-button"
                      onClick={handleReset}
                    >
                      Reset Checklist
                    </button>

                  </>
                ) : (
                  <p className="checklist-message">
                    No document information is currently available
                    for this scheme.
                  </p>
                )}

                {currentScheme.official_url && (
                  <a
                    href={currentScheme.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="official-link"
                  >
                    Visit Official Website ↗
                  </a>
                )}

              </div>
            )}

            {!selectedScheme && (
              <div className="checklist-empty">
                <h3>📄 Select a Government Scheme</h3>
                <p>
                  Choose a scheme above to view its required documents
                  and track your collection progress.
                </p>
              </div>
            )}

          </>
        )}

      </div>
    </div>
  );
}

export default DocumentChecklist;