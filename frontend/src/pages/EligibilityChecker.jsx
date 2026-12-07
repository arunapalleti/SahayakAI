import { useState } from "react";
import { Link } from "react-router-dom";
import "./EligibilityChecker.css";
import API_BASE_URL from "../config/api";

// ==========================================
// COMMON OPTIONS
// ==========================================

const yesNoOptions = ["Yes", "No"];

const parentOccupations = [
  "Farmer",
  "Agricultural Labourer",
  "Government Employee",
  "Private Employee",
  "Self-Employed / Business",
  "Daily Wage Worker",
  "Construction Worker",
  "Driver",
  "Domestic Worker",
  "Unemployed",
  "Other",
];

const educationLevels = [
  "School",
  "Intermediate",
  "Diploma",
  "Undergraduate",
  "Postgraduate",
  "Overseas Higher Education",
];

const schoolClasses = Array.from(
  { length: 12 },
  (_, index) => `Class ${index + 1}`
);

const studyYears = [
  "First Year",
  "Second Year",
  "Third Year",
  "Fourth Year",
  "Fifth Year",
];

const courseTypes = [
  "Technical",
  "Non-Technical",
  "Professional",
  "General",
];

const courseModes = [
  "Regular",
  "Distance",
  "Online",
];

const initialFormData = {
  age: "",
  annualIncome: "",
  occupation: "",
  gender: "",
  state: "",
  category: "",
  disability: "",
  ruralUrban: "",

  educationLevel: "",
  currentClass: "",
  studyYear: "",
  courseStream: "",
  academicPercentage: "",
  class12Percentile: "",
  class7Percentage: "",

  courseType: "",
  courseMode: "",
  institutionName: "",
  schoolType: "",
  isRegularCourse: "",
  isFullTimeCourse: "",
  isTechnicalCourse: "",
  aicteApprovedInstitution: "",
  isNotifiedInstitution: "",

  applicationType: "",
  previousScholarship: "",
  receivedPreviousClassScholarship: "",
  repeatedCurrentClass: "",
  promotedToCurrentClass: "",
  parentOccupation: "",
  familyGirlCount: "",

  passedStateSelectionTest: "",

  countryOfStudy: "",
  ruralResident: "",
  hasLand: "",
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const toNumberOrNull = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const number = Number(value);

  return Number.isNaN(number) ? null : number;
};

const toBooleanOrUndefined = (value) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  return value === "Yes";
};

// ==========================================
// INPUT COMPONENT
// ==========================================

function Input({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
  min,
  max,
  step,
}) {
  return (
    <div className="form-group">
      <label htmlFor={name}>
        {label}
        {required && <span className="required">*</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
      />
    </div>
  );
}

// ==========================================
// SELECT COMPONENT
// ==========================================

function Select({
  label,
  name,
  value,
  onChange,
  options = [],
  required = false,
  placeholder = "Select an option",
}) {
  return (
    <div className="form-group">
      <label htmlFor={name}>
        {label}
        {required && <span className="required">*</span>}
      </label>

      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
      >
        <option value="">{placeholder}</option>

        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

// ==========================================
// SECTION COMPONENT
// ==========================================

function Section({ title, children }) {
  return (
    <div className="eligibility-section">
      <h2>{title}</h2>

      <div className="form-grid">
        {children}
      </div>
    </div>
  );
}

// ==========================================
// RESULT LIST COMPONENT
// ==========================================

function ResultList({ title, items }) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className="result-list">
      <h4>{title}</h4>

      <ul>
        {items.map((item, index) => (
          <li key={index}>
            {typeof item === "string"
              ? item
              : item.label || item.message || JSON.stringify(item)}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ==========================================
// RESULT CARD COMPONENT
// ==========================================

function ResultCard({ scheme, index, rejected = false }) {
  const status =
    scheme.matching_status ||
    scheme.status ||
    "Potential Match";

  const matchPercentage = Math.min(
    100,
    Math.max(0, Number(scheme.match_percentage ?? 0))
  );

  const rank = scheme.recommendation_rank ?? index + 1;

  const statusClass =
    status === "Potential Match"
      ? "potential-match"
      : status === "Needs More Information"
      ? "needs-information"
      : status === "Needs Official Verification"
      ? "needs-verification"
      : "not-eligible";

  const statusDescription = {
    "Potential Match":
      "The provided information matches the configured eligibility rules. Final eligibility is subject to official verification.",

    "Needs Official Verification":
      "Your details match the configured rules, but some conditions must be verified through official sources.",

    "Needs More Information":
      "Some additional information is required to evaluate this scheme accurately.",

    "Not Eligible Based on Provided Rules":
      "One or more configured eligibility conditions are not satisfied.",
  };

  const scoreDetails = scheme.match_score_details;

  const verificationStatus =
    scheme.verification_status || "Not Recorded";

  const lastVerifiedDate = scheme.last_verified_at
    ? new Date(scheme.last_verified_at).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      )
    : "Date not recorded";

  return (
    <div className={`eligibility-result-card ${rejected ? "rejected-result-card" : ""}`}>

      {/* RECOMMENDATION HEADER */}

      <div className="result-card-header">
        <span className="result-number">
          #{rank}
        </span>

        <h3>
          {scheme.scheme_name || scheme.schemeName}
        </h3>
      </div>

      {/* MATCH SCORE */}

      <div className="enhanced-score-card">

        <div className="enhanced-score-top">

          <div>
            <span className="score-label">
              Eligibility Match Score
            </span>

            <p className="score-description">
              Based on your provided information
            </p>
          </div>

          <strong className="score-percentage">
            {matchPercentage}%
          </strong>

        </div>

        <div
          className="enhanced-progress-track"
          role="progressbar"
          aria-valuenow={matchPercentage}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Eligibility match score"
        >
          <div
            className="enhanced-progress-fill"
            style={{
              width: `${matchPercentage}%`,
            }}
          />
        </div>

        {scoreDetails && (
          <div className="score-details">

            <span>
              Matched: {scoreDetails.matched_conditions ?? 0}
            </span>

            <span>
              Missing: {scoreDetails.missing_conditions ?? 0}
            </span>

            {scoreDetails.failed_conditions > 0 && (
              <span>
                Not satisfied: {scoreDetails.failed_conditions}
              </span>
            )}

          </div>
        )}

      </div>

      {/* STATUS */}

      <div className="enhanced-status-section">

        <span className="status-label">
          Recommendation Status
        </span>

        <span className={`enhanced-status-badge ${statusClass}`}>
          {status}
        </span>

        <p className="status-description">
          {statusDescription[status] ||
            "Please review the scheme conditions and verify your eligibility officially."}
        </p>

      </div>

      {/* VERIFICATION INFORMATION */}

      <div className="verisication-info-card">

        <h4>Scheme Verification Information</h4>

        <div className="verification-detail">
          <strong>Verification Status:</strong>

          <span>
            {verificationStatus.replace(
              /([a-z])([A-Z])/g,
              "$1 $2"
            )}
          </span>
        </div>

        <div className="verification-detail">
          <strong>Last Verified:</strong>

          <span>
            {lastVerifiedDate}
          </span>
        </div>

        {scheme.source_url && (
          <a
            href={scheme.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="verification-source-link"
          >
            View Verification Source ↗
          </a>
        )}

        <p className="verification-note">
          Always check the latest official government guidelines before applying.
        </p>

      </div>

      {/* BASIC INFORMATION */}

      <div className="scheme-information">

        <p>
          <strong>Category:</strong>{" "}
          {scheme.category || "Not specified"}
        </p>

        <p>
          <strong>Ministry:</strong>{" "}
          {scheme.ministry || "Not specified"}
        </p>

        {scheme.description && (
          <p>
            <strong>Description:</strong>{" "}
            {scheme.description}
          </p>
        )}

        {scheme.benefits && (
          <p>
            <strong>Benefits:</strong>{" "}
            {scheme.benefits}
          </p>
        )}

      </div>

      {/* MATCHED CONDITIONS */}

      <ResultList
        title="Why This Scheme Matches"
        items={
          scheme.match_reasons ||
          scheme.matchedConditions
        }
      />

      {/* FAILED CONDITIONS */}

      <ResultList
        title="Why This Scheme Was Not Matched"
        items={
          scheme.unmet_conditions ||
          scheme.unmetConditions
        }
      />

      {/* MISSING INFORMATION */}

      <ResultList
        title="Information Still Required"
        items={
          scheme.missing_information ||
          scheme.missingInformation
        }
      />

      {/* MANUAL VERIFICATION */}

      <ResultList
        title="Conditions Requiring Official Verification"
        items={
          scheme.manual_verification ||
          scheme.manualChecks
        }
      />

      {/* ELIGIBILITY */}

      {scheme.eligibility && (
        <div className="scheme-information">
          <p>
            <strong>Eligibility:</strong>{" "}
            {scheme.eligibility}
          </p>
        </div>
      )}

      {/* REQUIRED DOCUMENTS */}

      {Array.isArray(scheme.required_documents) &&
        scheme.required_documents.length > 0 && (
          <div className="result-list">

            <h4>Required Documents</h4>

            <ul>
              {scheme.required_documents.map(
                (document, index) => (
                  <li key={index}>
                    {document}
                  </li>
                )
              )}
            </ul>

          </div>
        )}

      {/* OFFICIAL WEBSITE */}

      {scheme.official_url && (
        <a
          href={scheme.official_url}
          target="_blank"
          rel="noopener noreferrer"
          className="official-link"
        >
          Visit Official Website ↗
        </a>
      )}

    </div>
  );
}

// ==========================================
// MAIN ELIGIBILITY CHECKER
// ==========================================

function EligibilityChecker() {

  const [formData, setFormData] = useState(initialFormData);

  // Potential matches and schemes needing more information
  const [results, setResults] = useState([]);

  // Schemes that failed configured eligibility conditions
  const [notEligibleResults, setNotEligibleResults] = useState([]);

  // Total evaluated schemes
  const [totalEvaluated, setTotalEvaluated] = useState(0);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [hasChecked, setHasChecked] = useState(false);

  // ==========================================
  // DYNAMIC FORM CONDITIONS
  // ==========================================

  const isStudent = formData.occupation === "Student";

  const isSchool =
    isStudent && formData.educationLevel === "School";

  const isHigherEducation =
    isStudent &&
    [
      "Intermediate",
      "Diploma",
      "Undergraduate",
      "Postgraduate",
    ].includes(formData.educationLevel);

  const isOverseas =
    isStudent &&
    formData.educationLevel === "Overseas Higher Education";

  const requiresTechnicalCourseAnswer =
    isStudent &&
    ["Diploma", "Undergraduate"].includes(formData.educationLevel);

  // ==========================================
  // HANDLE FORM CHANGES
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {

      if (name === "occupation" && value !== "Student") {
        return {
          ...previous,
          occupation: value,

          educationLevel: "",
          currentClass: "",
          studyYear: "",
          courseStream: "",
          academicPercentage: "",
          class12Percentile: "",
          class7Percentage: "",

          courseType: "",
          courseMode: "",
          institutionName: "",
          schoolType: "",
          isRegularCourse: "",
          isFullTimeCourse: "",
          isTechnicalCourse: "",
          aicteApprovedInstitution: "",
          isNotifiedInstitution: "",

          applicationType: "",
          previousScholarship: "",

          receivedPreviousClassScholarship: "",
          repeatedCurrentClass: "",
          promotedToCurrentClass: "",

          parentOccupation: "",
          familyGirlCount: "",
          passedStateSelectionTest: "",
          countryOfStudy: "",
        };
      }

      if (name === "educationLevel") {
        return {
          ...previous,
          educationLevel: value,

          isTechnicalCourse:
            ["Diploma", "Undergraduate"].includes(value)
              ? previous.isTechnicalCourse
              : "",
        };
      }

      if (name === "applicationType" && value === "Fresh") {
        return {
          ...previous,
          applicationType: value,
          receivedPreviousClassScholarship: "",
          repeatedCurrentClass: "",
          promotedToCurrentClass: "",
        };
      }

      return {
        ...previous,
        [name]: value,
      };

    });
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const handleReset = () => {
    setFormData(initialFormData);

    setResults([]);
    setNotEligibleResults([]);

    setTotalEvaluated(0);

    setError("");
    setHasChecked(false);
  };

  // ==========================================
  // SUBMIT ELIGIBILITY FORM
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);

    setError("");

    setResults([]);
    setNotEligibleResults([]);

    setTotalEvaluated(0);

    setHasChecked(false);

    try {

      const payload = {

        // Personal details

        age: toNumberOrNull(formData.age),

        annualIncome: toNumberOrNull(
          formData.annualIncome
        ),

        occupation: formData.occupation,

        gender: formData.gender,

        state: formData.state,

        category: formData.category,

        disability: formData.disability,

        ruralUrban: formData.ruralUrban,

        // Education details

        educationLevel: formData.educationLevel,

        currentClass: formData.currentClass,

        studyYear: formData.studyYear,

        courseStream: formData.courseStream,

        academicPercentage: toNumberOrNull(
          formData.academicPercentage
        ),

        class12Percentile: toNumberOrNull(
          formData.class12Percentile
        ),

        class7Percentage: toNumberOrNull(
          formData.class7Percentage
        ),

        // Course and institution details

        courseType: formData.courseType,

        courseMode: formData.courseMode,

        institutionName: formData.institutionName,

        schoolType: formData.schoolType,

        isRegularCourse: toBooleanOrUndefined(
          formData.isRegularCourse
        ),

        isFullTimeCourse: toBooleanOrUndefined(
          formData.isFullTimeCourse
        ),

        isTechnicalCourse: toBooleanOrUndefined(
          formData.isTechnicalCourse
        ),

        aicteApprovedInstitution: toBooleanOrUndefined(
          formData.aicteApprovedInstitution
        ),

        isNotifiedInstitution: toBooleanOrUndefined(
          formData.isNotifiedInstitution
        ),

        // Scholarship details

        applicationType: formData.applicationType,

        previousScholarship: toBooleanOrUndefined(
          formData.previousScholarship
        ),

        receivedPreviousClassScholarship: toBooleanOrUndefined(
          formData.receivedPreviousClassScholarship
        ),

        repeatedCurrentClass: toBooleanOrUndefined(
          formData.repeatedCurrentClass
        ),

        promotedToCurrentClass: toBooleanOrUndefined(
          formData.promotedToCurrentClass
        ),

        parentOccupation: formData.parentOccupation,

        familyGirlCount: toNumberOrNull(
          formData.familyGirlCount
        ),

        // NMMSS selection examination

        stateSelectionTestQualified: toBooleanOrUndefined(
          formData.passedStateSelectionTest
        ),

        // Additional details

        countryOfStudy: formData.countryOfStudy,

        ruralResident: toBooleanOrUndefined(
          formData.ruralResident
        ),

        hasLand: toBooleanOrUndefined(
          formData.hasLand
        ),

      };
const response = await fetch(
  `${API_BASE_URL}/api/eligibility/check`,
  {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(payload),
  }
);

const responseText = await response.text();

let data = {};

try {
  data = responseText ? JSON.parse(responseText) : {};
} catch {
  throw new Error("The server returned an invalid response. Please try again.");
}

if (!response.ok) {
  throw new Error(
    data.message || "Unable to check eligibility."
  );
}
      // ======================================
      // READ BACKEND RESPONSE
      // ======================================

      const schemeResults =
        data.schemes ||
        data.results ||
        data.matches ||
        data.eligibleSchemes ||
        [];

      const rejectedSchemes =
        data.not_eligible_schemes || [];

      setResults(schemeResults);

      setNotEligibleResults(rejectedSchemes);

      setTotalEvaluated(
        data.total_evaluated ??
        schemeResults.length + rejectedSchemes.length
      );

      setHasChecked(true);

      // Show error only if nothing was evaluated.

      if (
        schemeResults.length === 0 &&
        rejectedSchemes.length === 0
      ) {
        setError(
          data.message ||
          "No schemes were available for evaluation."
        );
      }

    } catch (err) {

      console.error("Eligibility check error:", err);

      setError(
        err.message ||
        "Something went wrong. Please try again."
      );

    } finally {

      setLoading(false);

    }
  };

  // ==========================================
  // MAIN JSX
  // ==========================================

  return (
    <div className="eligibility-page">

      {/* PAGE HEADER */}

      <div className="eligibility-header">

        <Link to="/dashboard" className="back-link">
          ← Back to Dashboard
        </Link>

        <h1>Smart Eligibility Checker</h1>

        <p>
          Enter your details to discover government
          schemes that may match your eligibility.
        </p>

      </div>

      {/* ======================================
          ELIGIBILITY FORM
      ====================================== */}

      <form
        onSubmit={handleSubmit}
        className="eligibility-form"
      >

        {/* PERSONAL DETAILS */}

        <Section title="1. Personal Details">

          <Input
            label="Age"
            name="age"
            type="number"
            value={formData.age}
            onChange={handleChange}
            min="1"
            max="120"
            required
          />

          <Input
            label="Annual Family Income (₹)"
            name="annualIncome"
            type="number"
            value={formData.annualIncome}
            onChange={handleChange}
            min="0"
            required
          />

          <Select
            label="Occupation"
            name="occupation"
            value={formData.occupation}
            onChange={handleChange}
            options={[
              "Student",
              "Farmer",
              "Agricultural Labourer",
              "Daily Wage Worker",
              "Government Employee",
              "Private Employee",
              "Self-Employed",
              "Business Owner",
              "Unemployed",
              "Other",
            ]}
            required
          />

          <Select
            label="Gender"
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            options={[
              "Male",
              "Female",
              "Other",
            ]}
            required
          />

          <Select
            label="State"
            name="state"
            value={formData.state}
            onChange={handleChange}
            options={[
              "Telangana",
              "Andhra Pradesh",
              "Other",
            ]}
            required
          />

          <Select
            label="Social Category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            options={[
              "General",
              "EWS",
              "OBC",
              "BC",
              "SC",
              "ST",
              "Minority",
            ]}
            required
          />

          <Select
            label="Person with Disability?"
            name="disability"
            value={formData.disability}
            onChange={handleChange}
            options={yesNoOptions}
            required
          />

          <Select
            label="Residential Area"
            name="ruralUrban"
            value={formData.ruralUrban}
            onChange={handleChange}
            options={[
              "Rural",
              "Urban",
            ]}
          />

        </Section>

        {/* EDUCATION DETAILS */}

        {isStudent && (
          <Section title="2. Education Details">

            <Select
              label="Education Level"
              name="educationLevel"
              value={formData.educationLevel}
              onChange={handleChange}
              options={educationLevels}
              required
            />

            {/* SCHOOL STUDENTS */}

            {isSchool && (
              <>

                <Select
                  label="Current Class"
                  name="currentClass"
                  value={formData.currentClass}
                  onChange={handleChange}
                  options={schoolClasses}
                  required
                />

                <Select
                  label="School Type"
                  name="schoolType"
                  value={formData.schoolType}
                  onChange={handleChange}
                  options={[
                    "Government",
                    "Government-aided",
                    "Local Body",
                    "Private",
                    "Other",
                  ]}
                  required
                />

                <Input
                  label="Class 7 Percentage (%)"
                  name="class7Percentage"
                  type="number"
                  value={formData.class7Percentage}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.01"
                />

                <Select
                  label="Application Type"
                  name="applicationType"
                  value={formData.applicationType}
                  onChange={handleChange}
                  options={[
                    "Fresh",
                    "Renewal",
                  ]}
                  required
                />

                {formData.currentClass === "Class 9" &&
                  formData.applicationType === "Fresh" && (
                    <Select
                      label="Have you qualified the NMMSS State Selection Examination (MAT + SAT)?"
                      name="passedStateSelectionTest"
                      value={formData.passedStateSelectionTest}
                      onChange={handleChange}
                      options={yesNoOptions}
                    />
                  )}

                {formData.applicationType === "Renewal" && (
                  <>

                    <Select
                      label="Did you receive the scholarship in the previous class?"
                      name="receivedPreviousClassScholarship"
                      value={formData.receivedPreviousClassScholarship}
                      onChange={handleChange}
                      options={yesNoOptions}
                      required
                    />

                    <Select
                      label="Have you repeated your current class?"
                      name="repeatedCurrentClass"
                      value={formData.repeatedCurrentClass}
                      onChange={handleChange}
                      options={yesNoOptions}
                      required
                    />

                    <Select
                      label="Were you promoted to your current class?"
                      name="promotedToCurrentClass"
                      value={formData.promotedToCurrentClass}
                      onChange={handleChange}
                      options={yesNoOptions}
                      required
                    />

                  </>
                )}

                <Select
                  label="Are you currently receiving another scholarship?"
                  name="previousScholarship"
                  value={formData.previousScholarship}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

                <Select
                  label="Parent Occupation"
                  name="parentOccupation"
                  value={formData.parentOccupation}
                  onChange={handleChange}
                  options={parentOccupations}
                />

              </>
            )}

            {/* HIGHER EDUCATION */}

            {isHigherEducation && (
              <>

                <Select
                  label="Current Study Year"
                  name="studyYear"
                  value={formData.studyYear}
                  onChange={handleChange}
                  options={studyYears}
                />

                <Input
                  label="Course Name / Stream"
                  name="courseStream"
                  value={formData.courseStream}
                  onChange={handleChange}
                  placeholder="Example: MPC, B.Tech CSE, B.Com"
                />

                <Select
                  label="Course Type"
                  name="courseType"
                  value={formData.courseType}
                  onChange={handleChange}
                  options={courseTypes}
                />

                {requiresTechnicalCourseAnswer && (
                  <Select
                    label="Is your degree or diploma course an eligible technical course?"
                    name="isTechnicalCourse"
                    value={formData.isTechnicalCourse}
                    onChange={handleChange}
                    options={yesNoOptions}
                    required
                  />
                )}

                <Select
                  label="Course Mode"
                  name="courseMode"
                  value={formData.courseMode}
                  onChange={handleChange}
                  options={courseModes}
                />

                <Input
                  label="College / Institution Name"
                  name="institutionName"
                  value={formData.institutionName}
                  onChange={handleChange}
                  placeholder="Enter institution name"
                />

                <Select
                  label="Is this a regular course?"
                  name="isRegularCourse"
                  value={formData.isRegularCourse}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

                <Select
                  label="Is this a full-time course?"
                  name="isFullTimeCourse"
                  value={formData.isFullTimeCourse}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

                <Select
                  label="Is your institution AICTE approved?"
                  name="aicteApprovedInstitution"
                  value={formData.aicteApprovedInstitution}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

                <Select
                  label="Is your institution notified / empanelled?"
                  name="isNotifiedInstitution"
                  value={formData.isNotifiedInstitution}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

                <Input
                  label="Academic Percentage (%)"
                  name="academicPercentage"
                  type="number"
                  value={formData.academicPercentage}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.01"
                />

                <Input
                  label="Class 12 Percentile"
                  name="class12Percentile"
                  type="number"
                  value={formData.class12Percentile}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.01"
                />

                <Input
                  label="Number of Girl Students in Family"
                  name="familyGirlCount"
                  type="number"
                  value={formData.familyGirlCount}
                  onChange={handleChange}
                  min="0"
                  max="20"
                />

                <Select
                  label="Application Type"
                  name="applicationType"
                  value={formData.applicationType}
                  onChange={handleChange}
                  options={[
                    "Fresh",
                    "Renewal",
                  ]}
                />

                <Select
                  label="Have you previously received another scholarship?"
                  name="previousScholarship"
                  value={formData.previousScholarship}
                  onChange={handleChange}
                  options={yesNoOptions}
                />

              </>
            )}

            {/* OVERSEAS EDUCATION */}

            {isOverseas && (
              <>

                <Input
                  label="Country of Study"
                  name="countryOfStudy"
                  value={formData.countryOfStudy}
                  onChange={handleChange}
                  placeholder="Enter country name"
                  required
                />

                <Input
                  label="Course Name / Stream"
                  name="courseStream"
                  value={formData.courseStream}
                  onChange={handleChange}
                  placeholder="Enter course name"
                />

                <Input
                  label="Graduation Percentage (%)"
                  name="academicPercentage"
                  type="number"
                  value={formData.academicPercentage}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.01"
                />

                <Select
                  label="Application Type"
                  name="applicationType"
                  value={formData.applicationType}
                  onChange={handleChange}
                  options={[
                    "Fresh",
                    "Renewal",
                  ]}
                />

              </>
            )}

          </Section>
        )}

        {/* ADDITIONAL INFORMATION */}

        <Section title="3. Additional Information">

          <Select
            label="Do you belong to a rural area?"
            name="ruralResident"
            value={formData.ruralResident}
            onChange={handleChange}
            options={yesNoOptions}
          />

          <Select
            label="Does your family own agricultural land?"
            name="hasLand"
            value={formData.hasLand}
            onChange={handleChange}
            options={yesNoOptions}
          />

        </Section>

        {/* FORM BUTTONS */}

        <div className="eligibility-buttons">

          <button
            type="submit"
            className="check-eligibility-btn"
            disabled={loading}
          >
            {loading
              ? "Checking Eligibility..."
              : "Find Eligible Schemes"}
          </button>

          <button
            type="button"
            className="reset-form-btn"
            onClick={handleReset}
          >
            Reset Form
          </button>

        </div>

      </form>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="eligibility-error">
          {error}
        </div>
      )}

      {/* ======================================
          RESULTS SECTION
      ====================================== */}

      {hasChecked && (
        <div className="eligibility-results">

          <h2>Your Scheme Recommendations</h2>

          {/* SUMMARY */}

          <div className="eligibility-summary">

            <div className="summary-card">
              <h3>{totalEvaluated}</h3>
              <p>Total Evaluated</p>
            </div>

            <div className="summary-card">
              <h3>{results.length}</h3>
              <p>Potential Matches</p>
            </div>

            <div className="summary-card">
              <h3>{notEligibleResults.length}</h3>
              <p>Not Eligible</p>
            </div>

          </div>

          {/* ==================================
              POTENTIAL MATCHES
          ================================== */}

          <div className="recommendation-group">

            <h2>
              Potential Scheme Matches
            </h2>

            <p>
              These schemes match your provided information or require additional information or official verification.
            </p>

            {results.length > 0 ? (
              results.map((scheme, index) => (
                <ResultCard
                  key={scheme.id || index}
                  scheme={scheme}
                  index={index}
                />
              ))
            ) : (
              <div className="no-results-message">
                <p>
                  No potential matches were found.
                </p>
              </div>
            )}

          </div>

          {/* ==================================
              NOT ELIGIBLE SCHEMES
          ================================== */}

          <div className="not-eligible-section">

            <h2>
              Schemes You Are Not Eligible For
            </h2>

            <p>
              The following schemes were evaluated, but one or more configured eligibility conditions were not satisfied.
            </p>

            {notEligibleResults.length > 0 ? (
              notEligibleResults.map((scheme, index) => (
                <ResultCard
                  key={scheme.id || index}
                  scheme={scheme}
                  index={index}
                  rejected={true}
                />
              ))
            ) : (
              <div className="no-results-message">
                <p>
                  No rejected schemes were found.
                </p>
              </div>
            )}

          </div>

          {/* DISCLAIMER */}

          <div className="eligibility-disclaimer">
            <strong>Important:</strong>

            <p>
              These results are based on the eligibility rules currently configured in Sahayak AI. They are preliminary recommendations, not official approval or rejection. Always verify the latest conditions through the official government scheme website before applying.
            </p>
          </div>

        </div>
      )}

    </div>
  );
}

export default EligibilityChecker;