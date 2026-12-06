import pool from "../config/db.js";

// ==========================================
// COMMON HELPER FUNCTIONS
// ==========================================

const normalize = (value) =>
  String(value ?? "").trim().toLowerCase();

const isMissing = (value) =>
  value === undefined ||
  value === null ||
  String(value).trim() === "";

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (["yes", "true", "1"].includes(normalized)) return true;
    if (["no", "false", "0"].includes(normalized)) return false;
  }

  return null;
};

const toNumber = (value) => {
  if (isMissing(value)) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const matchesValue = (actual, expected) => {
  if (isMissing(actual) || isMissing(expected)) return false;
  return normalize(actual) === normalize(expected);
};

const matchesArray = (actual, allowed) => {
  if (!Array.isArray(allowed)) return true;

  return allowed.some((item) => matchesValue(actual, item));
};

const normalizeCriteria = (criteria) => {
  if (!criteria) return {};

  if (typeof criteria === "string") {
    try {
      return JSON.parse(criteria);
    } catch {
      return {};
    }
  }

  return criteria;
};

const normalizeClass = (value) => {
  const normalized = normalize(value).replace(/\s+/g, " ");

  const romanToNumber = {
    i: "1",
    ii: "2",
    iii: "3",
    iv: "4",
    v: "5",
    vi: "6",
    vii: "7",
    viii: "8",
    ix: "9",
    x: "10",
    xi: "11",
    xii: "12"
  };

  const match = normalized.match(
    /^(?:class\s*)?(i{1,3}|iv|v|vi{0,3}|ix|x|xi|xii|\d{1,2})$/
  );

  if (!match) return normalized;

  const classNumber = romanToNumber[match[1]] || match[1];

  return `class ${classNumber}`;
};

const addFailure = (result, message) => {
  if (!result.unmet_conditions.includes(message)) {
    result.unmet_conditions.push(message);
  }
};

const addMissing = (result, message) => {
  if (!result.missing_information.includes(message)) {
    result.missing_information.push(message);
  }
};

const addMatch = (result, message) => {
  if (!result.match_reasons.includes(message)) {
    result.match_reasons.push(message);
  }
};

// ==========================================
// WEIGHTED MATCH SCORING
// ==========================================

const getConditionWeight = (message) => {
  const value = normalize(message);

  if (
    /income|age|gender|category|disability|state requirement|not available in the applicant's state|occupation requirement|landholding|residence requirement/.test(value)
  ) {
    return 3;
  }

  if (
    /education level|school-level|current class|academic percentage|class 12|class 7|course stream|study\/admission year|application type|school type|regular course|full-time course|technical degree|eligible technical course|institution|selection examination|mat\/sat|parent occupation|overseas education/.test(value)
  ) {
    return 2;
  }

  return 1;
};

const calculateMatchScore = (evaluation) => {
  const matched = evaluation.match_reasons.map((message) => ({
    message,
    weight: getConditionWeight(message)
  }));

  const missing = evaluation.missing_information.map((message) => ({
    message,
    weight: getConditionWeight(message)
  }));

  const failed = evaluation.unmet_conditions.map((message) => ({
    message,
    weight: getConditionWeight(message)
  }));

  const earnedWeight = matched.reduce(
    (total, item) => total + item.weight,
    0
  );

  const possibleWeight = [...matched, ...missing, ...failed].reduce(
    (total, item) => total + item.weight,
    0
  );

  const percentage =
    possibleWeight === 0
      ? 0
      : Math.round((earnedWeight / possibleWeight) * 100);

  return {
    percentage,
    earned_weight: earnedWeight,
    possible_weight: possibleWeight,
    matched_conditions: matched.length,
    missing_conditions: missing.length,
    failed_conditions: failed.length,
    scoring_method: "Weighted eligibility rule match"
  };
};

// ==========================================
// STATE MATCHING
// ==========================================

const checkState = (schemeState, applicantState) => {
  if (
    isMissing(schemeState) ||
    normalize(schemeState) === "all india"
  ) {
    return true;
  }

  if (isMissing(applicantState)) return null;

  return matchesValue(schemeState, applicantState);
};

// ==========================================
// STUDENT ELIGIBILITY ENGINE
// ==========================================

const evaluateEducationScheme = (scheme, applicant) => {
  const criteria = normalizeCriteria(
    scheme.eligibility_criteria
  );

  const result = {
    match_reasons: [],
    unmet_conditions: [],
    missing_information: [],
    manual_verification: []
  };

  const income = toNumber(applicant.annualIncome);
  const age = toNumber(applicant.age);

  // ----------------------------------------
  // 1. Annual income
  // ----------------------------------------

  if (criteria.max_annual_income !== undefined) {
    if (income === null) {
      addMissing(result, "Annual family income");
    } else if (income > Number(criteria.max_annual_income)) {
      addFailure(
        result,
        `Annual income exceeds ₹${criteria.max_annual_income}`
      );
    } else {
      addMatch(
        result,
        "Annual income is within the prescribed limit"
      );
    }
  }

  // ----------------------------------------
  // 2. Category-specific income
  // ----------------------------------------

  if (criteria.maximum_income_by_category) {
    const incomeRules = criteria.maximum_income_by_category;

    const categoryKeys = {
      SC: ["SC"],
      ST: ["ST"],
      BC: ["BC_Rural", "BC_Urban"],
      EBC: ["EBC_Rural", "EBC_Urban"],
      Minority: ["Minority_Rural", "Minority_Urban"],
      "Disabled Welfare": ["Disabled_Welfare"]
    };

    const applicantCategory = Object.keys(categoryKeys).find(
      (key) => normalize(key) === normalize(applicant.category)
    );

    const possibleKeys = categoryKeys[applicantCategory] || [];

    if (possibleKeys.length === 0) {
      addMissing(result, "Category-specific income eligibility");
    } else {
      let selectedKey = null;

      if (applicant.ruralUrban && possibleKeys.length > 1) {
        selectedKey =
          `${applicantCategory}_${normalize(applicant.ruralUrban) === "rural" ? "Rural" : "Urban"}`;
      } else if (possibleKeys.length === 1) {
        selectedKey = possibleKeys[0];
      }

      if (!selectedKey || incomeRules[selectedKey] === undefined) {
        addMissing(
          result,
          "Rural/urban residence for category-specific income limit"
        );
      } else if (income === null) {
        addMissing(result, "Annual family income");
      } else if (income > Number(incomeRules[selectedKey])) {
        addFailure(result, `Income exceeds the ${selectedKey} limit`);
      } else {
        addMatch(
          result,
          "Income satisfies the category-specific limit"
        );
      }
    }
  }

  // ----------------------------------------
  // 3. Age
  // ----------------------------------------

  if (criteria.min_age !== undefined) {
    if (age === null) {
      addMissing(result, "Age");
    } else if (age < Number(criteria.min_age)) {
      addFailure(result, "Applicant is below the minimum age");
    } else {
      addMatch(result, "Minimum age requirement satisfied");
    }
  }

  if (criteria.max_age !== undefined) {
    if (age === null) {
      addMissing(result, "Age");
    } else if (age > Number(criteria.max_age)) {
      addFailure(result, "Applicant exceeds the maximum age");
    } else {
      addMatch(result, "Maximum age requirement satisfied");
    }
  }

  // ----------------------------------------
  // 4. Gender
  // ----------------------------------------

  if (criteria.gender) {
    if (isMissing(applicant.gender)) {
      addMissing(result, "Gender");
    } else if (!matchesValue(criteria.gender, applicant.gender)) {
      addFailure(result, "Gender requirement not satisfied");
    } else {
      addMatch(result, "Gender requirement satisfied");
    }
  }

  // ----------------------------------------
  // 5. Category
  // ----------------------------------------

  if (criteria.category) {
    if (isMissing(applicant.category)) {
      addMissing(result, "Social category");
    } else if (!matchesValue(criteria.category, applicant.category)) {
      addFailure(result, "Category requirement not satisfied");
    } else {
      addMatch(result, "Category requirement satisfied");
    }
  }

  // ----------------------------------------
  // 6. Eligible categories
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_categories)) {
    if (isMissing(applicant.category)) {
      addMissing(result, "Social category");
    } else if (
      !matchesArray(applicant.category, criteria.eligible_categories)
    ) {
      addFailure(result, "Applicant category is not included");
    } else {
      addMatch(result, "Applicant category is accepted");
    }
  }

  // ----------------------------------------
  // 7. State
  // ----------------------------------------

  if (criteria.state) {
    const allowedStates = Array.isArray(criteria.state)
      ? criteria.state
      : [criteria.state];

    if (isMissing(applicant.state)) {
      addMissing(result, "State");
    } else if (!matchesArray(applicant.state, allowedStates)) {
      addFailure(result, "State requirement not satisfied");
    } else {
      addMatch(result, "State requirement satisfied");
    }
  }

  const stateResult = checkState(scheme.state, applicant.state);

  if (stateResult === false) {
    addFailure(
      result,
      "Scheme is not available in the applicant's state"
    );
  } else if (stateResult === null) {
    addMissing(result, "State");
  }

  // ----------------------------------------
  // 8. Disability
  // ----------------------------------------

  if (criteria.minimum_disability_percentage !== undefined) {
    const disabilityPercentage = toNumber(
      applicant.disabilityPercentage
    );

    if (normalize(applicant.disability) !== "yes") {
      if (normalize(applicant.disability) === "no") {
        addFailure(result, "Disability requirement not satisfied");
      } else {
        addMissing(result, "Disability status");
      }
    } else if (disabilityPercentage === null) {
      addMissing(result, "Disability percentage");
    } else if (
      disabilityPercentage <
      Number(criteria.minimum_disability_percentage)
    ) {
      addFailure(
        result,
        "Disability percentage is below the required limit"
      );
    } else {
      addMatch(result, "Disability percentage requirement satisfied");
    }
  }

  // ----------------------------------------
  // 9. Academic percentage
  // ----------------------------------------

  if (criteria.minimum_academic_percentage !== undefined) {
    const percentage = toNumber(applicant.academicPercentage);

    if (percentage === null) {
      addMissing(result, "Academic percentage");
    } else if (
      percentage < Number(criteria.minimum_academic_percentage)
    ) {
      addFailure(
        result,
        "Academic percentage is below the required limit"
      );
    } else {
      addMatch(result, "Academic percentage requirement satisfied");
    }
  }

  // ----------------------------------------
  // 10. Class 12 percentile
  // ----------------------------------------

  if (
    criteria.minimum_class_12_percentile !== undefined ||
    criteria.requires_above_80th_percentile
  ) {
    const percentile = toNumber(applicant.class12Percentile);

    if (percentile === null) {
      addMissing(result, "Class 12 percentile");
    } else if (
      criteria.minimum_class_12_percentile !== undefined &&
      percentile < Number(criteria.minimum_class_12_percentile)
    ) {
      addFailure(
        result,
        "Class 12 percentile is below the required limit"
      );
    } else if (
      criteria.requires_above_80th_percentile &&
      percentile < 80
    ) {
      addFailure(
        result,
        "Top 20 percent academic performance requirement not satisfied"
      );
    } else {
      addMatch(result, "Class 12 percentile requirement satisfied");
    }

    if (criteria.requires_above_80th_percentile) {
      result.manual_verification.push(
        "Official Class 12 board merit position must be checked to confirm the top 20 percent requirement"
      );
    }
  }

  // ----------------------------------------
  // 11. Class 7 percentage
  // ----------------------------------------

  if (criteria.minimum_class_7_percentage !== undefined) {
    const percentage = toNumber(applicant.class7Percentage);

    if (percentage === null) {
      addMissing(result, "Class 7 academic percentage");
    } else {
      const category = normalize(applicant.category);

      const minimum =
        ["sc", "st"].includes(category) &&
        criteria.sc_st_minimum_class_7_percentage !== undefined
          ? Number(criteria.sc_st_minimum_class_7_percentage)
          : Number(criteria.minimum_class_7_percentage);

      if (percentage < minimum) {
        addFailure(
          result,
          "Class 7 percentage is below the required limit"
        );
      } else {
        addMatch(result, "Class 7 percentage requirement satisfied");
      }
    }
  }

  // ----------------------------------------
  // 12. Education level
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_education_levels)) {
    if (isMissing(applicant.educationLevel)) {
      addMissing(result, "Education level");
    } else if (
      !matchesArray(
        applicant.educationLevel,
        criteria.eligible_education_levels
      )
    ) {
      addFailure(result, "Education level is not eligible");
    } else {
      addMatch(result, "Education level is accepted");
    }
  }

  // ----------------------------------------
  // 12A. NMMSS school-level validation
  // ----------------------------------------

  if (
    criteria.fresh_application_class &&
    Array.isArray(criteria.eligible_school_types)
  ) {
    const educationLevel = normalize(applicant.educationLevel);
    const currentClass = normalizeClass(applicant.currentClass);

    if (isMissing(applicant.educationLevel)) {
      addMissing(result, "Education level");
    } else if (educationLevel !== "school") {
      addFailure(
        result,
        "This scholarship is restricted to school students from Class IX to XII"
      );
    } else if (isMissing(applicant.currentClass)) {
      addMissing(result, "Current class");
    } else if (!/^class (9|10|11|12)$/.test(currentClass)) {
      addFailure(
        result,
        "Current class is outside the NMMSS eligible classes"
      );
    } else {
      addMatch(result, "School-level education requirement satisfied");
    }
  }

  // ----------------------------------------
  // 13. Eligible classes
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_classes)) {
    if (isMissing(applicant.currentClass)) {
      addMissing(result, "Current class");
    } else if (
      !matchesArray(applicant.currentClass, criteria.eligible_classes)
    ) {
      addFailure(result, "Current class is not eligible");
    } else {
      addMatch(result, "Current class is accepted");
    }
  }

  // ----------------------------------------
  // 14. Fresh application / renewal
  // ----------------------------------------

  const applicationType = normalize(applicant.applicationType);

  if (criteria.fresh_application_class) {
    if (!applicationType) {
      addMissing(result, "Application type");
    } else if (applicationType === "fresh") {
      if (isMissing(applicant.currentClass)) {
        addMissing(result, "Current class");
      } else if (
        normalizeClass(applicant.currentClass) !==
        normalizeClass(criteria.fresh_application_class)
      ) {
        addFailure(
          result,
          "Fresh application class requirement not satisfied"
        );
      } else {
        addMatch(
          result,
          "Fresh application class requirement satisfied"
        );
      }
    } else if (applicationType === "renewal") {
      const renewalClasses =
        criteria.renewal_classes ||
        ["Class 10", "Class 11", "Class 12"];

      if (isMissing(applicant.currentClass)) {
        addMissing(result, "Current class");
      } else if (
        !renewalClasses.some(
          (item) =>
            normalizeClass(item) ===
            normalizeClass(applicant.currentClass)
        )
      ) {
        addFailure(
          result,
          "Renewal class requirement not satisfied"
        );
      }

      const previous = toBoolean(applicant.previousScholarship);

      if (previous === null) {
        addMissing(result, "Previous scholarship status");
      } else if (!previous) {
        addFailure(
          result,
          "Previous scholarship is required for renewal"
        );
      }
    }
  }

  // ----------------------------------------
  // 14A. Pre-Matric renewal conditions
  // ----------------------------------------

  if (criteria.renewal_requires_previous_scholarship) {
    if (!applicationType) {
      addMissing(result, "Application type");
    } else if (applicationType === "renewal") {
      const receivedPrevious = toBoolean(
        applicant.receivedPreviousClassScholarship
      );

      if (receivedPrevious === null) {
        addMissing(
          result,
          "Previous class scholarship status"
        );
      } else if (!receivedPrevious) {
        addFailure(
          result,
          "Previous class scholarship is required for renewal"
        );
      } else {
        addMatch(
          result,
          "Previous class scholarship requirement satisfied"
        );
      }

      // Same class repetition

      if (criteria.same_class_repeat_not_allowed) {
        const repeated = toBoolean(
          applicant.repeatedCurrentClass
        );

        if (repeated === null) {
          addMissing(
            result,
            "Whether the student repeated the current class"
          );
        } else if (repeated) {
          addFailure(
            result,
            "Scholarship is not allowed again for the same repeated class"
          );
        } else {
          addMatch(
            result,
            "Same class repetition condition satisfied"
          );
        }
      }

      // Promotion requirement

      if (criteria.renewal_requires_promotion) {
        const promoted = toBoolean(
          applicant.promotedToCurrentClass
        );

        if (promoted === null) {
          addMissing(
            result,
            "Promotion to the current class"
          );
        } else if (!promoted) {
          addFailure(
            result,
            "Promotion to the current class is required for renewal"
          );
        } else {
          addMatch(
            result,
            "Promotion requirement satisfied"
          );
        }
      }
    }
  }

  // ----------------------------------------
  // 15. Diploma eligibility
  // ----------------------------------------

  if (criteria.diploma_allowed === false) {
    if (matchesValue(applicant.educationLevel, "Diploma")) {
      addFailure(result, "Diploma students are not eligible");
    }
  }

  // ----------------------------------------
  // 16. Regular course
  // ----------------------------------------

  if (criteria.regular_course_required) {
    const regular = toBoolean(applicant.isRegularCourse);

    if (regular === null) {
      addMissing(result, "Whether the course is regular");
    } else if (!regular) {
      addFailure(result, "Regular course requirement not satisfied");
    } else {
      addMatch(result, "Regular course requirement satisfied");
    }
  }

  // ----------------------------------------
  // 17. Technical degree or diploma
  // ----------------------------------------

  if (criteria.technical_degree_or_diploma_required) {
    const technicalCourse = toBoolean(
      applicant.isTechnicalCourse
    );

    if (technicalCourse === null) {
      addMissing(
        result,
        "Whether the course is an eligible technical degree or diploma"
      );
    } else if (!technicalCourse) {
      addFailure(
        result,
        "Applicant is not pursuing an eligible technical degree or diploma"
      );
    } else {
      addMatch(
        result,
        "Technical degree/diploma requirement confirmed by applicant"
      );
    }
  }

  // ----------------------------------------
  // 18. Full-time course
  // ----------------------------------------

  if (criteria.full_time_course_required) {
    const fullTime = toBoolean(applicant.isFullTimeCourse);

    if (fullTime === null) {
      addMissing(result, "Whether the course is full-time");
    } else if (!fullTime) {
      addFailure(result, "Full-time course requirement not satisfied");
    } else {
      addMatch(result, "Full-time course requirement satisfied");
    }
  }

  // ----------------------------------------
  // 19. Post-matric education
  // ----------------------------------------

  if (criteria.post_matric_education_required) {
    if (isMissing(applicant.educationLevel)) {
      addMissing(result, "Education level");
    } else {
      const educationLevel = normalize(applicant.educationLevel);

      const allowed =
        educationLevel === "intermediate" ||
        (
          educationLevel === "school" &&
          ["class 11", "class 12"].includes(
            normalizeClass(applicant.currentClass)
          )
        ) ||
        ["diploma", "undergraduate", "postgraduate"].includes(
          educationLevel
        );

      if (!allowed) {
        addFailure(
          result,
          "Post-matric education requirement not satisfied"
        );
      } else {
        addMatch(
          result,
          "Post-matric education requirement satisfied"
        );
      }
    }
  }

  // ----------------------------------------
  // 20. Eligible courses
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_courses)) {
    if (isMissing(applicant.courseStream)) {
      addMissing(result, "Course stream");
    } else if (
      !matchesArray(applicant.courseStream, criteria.eligible_courses)
    ) {
      addFailure(result, "Course stream is not eligible");
    } else {
      addMatch(result, "Course stream is accepted");
    }
  }

  // ----------------------------------------
  // 21. Study year / admission year
  // ----------------------------------------

  const allowedYears =
    criteria.eligible_study_years ||
    criteria.eligible_admission_years;

  if (Array.isArray(allowedYears)) {
    if (isMissing(applicant.studyYear)) {
      addMissing(result, "Study/admission year");
    } else if (!matchesArray(applicant.studyYear, allowedYears)) {
      addFailure(result, "Study/admission year is not eligible");
    } else {
      addMatch(result, "Study/admission year is accepted");
    }
  }

  // ----------------------------------------
  // 22. School type
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_school_types)) {
    if (isMissing(applicant.schoolType)) {
      addMissing(result, "School type");
    } else if (
      !matchesArray(applicant.schoolType, criteria.eligible_school_types)
    ) {
      addFailure(result, "School type is not eligible");
    } else {
      addMatch(result, "School type is accepted");
    }
  }

  // ----------------------------------------
  // 23. Application type
  // ----------------------------------------

  const allowedApplicationTypes =
    criteria.application_types ||
    (
      criteria.application_type
        ? [criteria.application_type]
        : null
    );

  if (Array.isArray(allowedApplicationTypes)) {
    if (isMissing(applicant.applicationType)) {
      addMissing(result, "Application type");
    } else if (
      !matchesArray(
        applicant.applicationType,
        allowedApplicationTypes
      )
    ) {
      addFailure(result, "Application type is not accepted");
    } else {
      addMatch(result, "Application type requirement satisfied");
    }
  }

  // ----------------------------------------
  // 24. Parent occupation
  // ----------------------------------------

  if (Array.isArray(criteria.eligible_parent_occupations)) {
    if (isMissing(applicant.parentOccupation)) {
      addMissing(result, "Parent occupation");
    } else if (
      !matchesArray(
        applicant.parentOccupation,
        criteria.eligible_parent_occupations
      )
    ) {
      addFailure(result, "Parent occupation is not eligible");
    } else {
      addMatch(result, "Parent occupation requirement satisfied");
    }
  }

  // ----------------------------------------
  // 25. Previous scholarship
  // ----------------------------------------

  if (criteria.other_scholarship_allowed === false) {
    const previous = toBoolean(applicant.previousScholarship);

    if (previous === null) {
      addMissing(
        result,
        "Whether another scholarship is being received"
      );
    } else if (previous) {
      addFailure(
        result,
        "Receiving another scholarship is not permitted"
      );
    } else {
      addMatch(result, "Other scholarship restriction satisfied");
    }
  }

  // ----------------------------------------
  // 26. Maximum number of girls per family
  // ----------------------------------------

  if (
    criteria.maximum_girl_students_per_family !== undefined
  ) {
    const familyCount = toNumber(applicant.familyGirlCount);

    if (familyCount === null) {
      addMissing(result, "Number of girl students in the family");
    } else if (
      familyCount >
      Number(criteria.maximum_girl_students_per_family)
    ) {
      addFailure(
        result,
        "Maximum number of girl students per family exceeded"
      );
    } else {
      addMatch(result, "Family student-count requirement satisfied");
    }
  }

  // ----------------------------------------
  // 27. Overseas education
  // ----------------------------------------

  if (criteria.overseas_only) {
    if (isMissing(applicant.countryOfStudy)) {
      addMissing(result, "Country of study");
    } else if (matchesValue(applicant.countryOfStudy, "India")) {
      addFailure(
        result,
        "This scholarship requires overseas education"
      );
    } else {
      addMatch(result, "Overseas education requirement satisfied");
    }
  }

  // ----------------------------------------
  // 28. Institution requirements
  // ----------------------------------------

  const institutionChecks = [
    [
      "aicte_approved_institution_required",
      "aicteApprovedInstitution",
      "AICTE-approved institution"
    ],
    [
      "notified_institution_required",
      "isNotifiedInstitution",
      "Government-notified institution"
    ]
  ];

  for (const [rule, field, label] of institutionChecks) {
    if (criteria[rule]) {
      const value = toBoolean(applicant[field]);

      if (value === null) {
        addMissing(result, label);
      } else if (!value) {
        addFailure(result, `${label} requirement not satisfied`);
      } else {
        addMatch(result, `${label} confirmed by applicant`);
      }
    }
  }

  // ----------------------------------------
  // 28A. NMMSS selection examination
  // ----------------------------------------

  if (
    criteria.state_selection_test_required ||
    criteria.mat_sat_qualification_required
  ) {
    const examValue = toBoolean(
      applicant.stateSelectionTestQualified ??
      applicant.matSatQualified
    );

    if (examValue === null) {
      addMissing(
        result,
        "NMMSS State Selection Examination (MAT + SAT) qualification"
      );
    } else if (!examValue) {
      addFailure(
        result,
        "NMMSS State Selection Examination (MAT + SAT) requirement not satisfied"
      );
    } else {
      addMatch(
        result,
        "NMMSS State Selection Examination (MAT + SAT) qualification confirmed by applicant"
      );
    }
  }

  // ----------------------------------------
  // 29. Additional conditions
  // ----------------------------------------

  if (Array.isArray(criteria.additional_conditions)) {
    const evaluatedConditions = [
      "top 20 percent",
      "another scholarship",
      "fee reimbursement"
    ];

    const remainingConditions =
      criteria.additional_conditions.filter((condition) => {
        const normalized = String(condition).toLowerCase();

        return !evaluatedConditions.some(
          (evaluated) => normalized.includes(evaluated)
        );
      });

    result.manual_verification.push(...remainingConditions);
  }

  return result;
};

// ==========================================
// GENERAL SCHEME ELIGIBILITY ENGINE
// ==========================================

const evaluateGeneralScheme = (scheme, applicant) => {
  const result = {
    match_reasons: [],
    unmet_conditions: [],
    missing_information: [],
    manual_verification: []
  };

  const age = toNumber(applicant.age);
  const income = toNumber(applicant.annualIncome);

  // ----------------------------------------
  // Age
  // ----------------------------------------

  if (scheme.min_age !== null) {
    if (age === null) {
      addMissing(result, "Age");
    } else if (age < Number(scheme.min_age)) {
      addFailure(result, "Applicant is below the minimum age");
    } else {
      addMatch(result, "Minimum age requirement satisfied");
    }
  }

  if (scheme.max_age !== null) {
    if (age === null) {
      addMissing(result, "Age");
    } else if (age > Number(scheme.max_age)) {
      addFailure(result, "Applicant exceeds the maximum age");
    } else {
      addMatch(result, "Maximum age requirement satisfied");
    }
  }

  // ----------------------------------------
  // Income
  // ----------------------------------------

  if (scheme.max_annual_income !== null) {
    if (income === null) {
      addMissing(result, "Annual income");
    } else if (income > Number(scheme.max_annual_income)) {
      addFailure(
        result,
        "Annual income exceeds the prescribed limit"
      );
    } else {
      addMatch(
        result,
        "Annual income is within the prescribed limit"
      );
    }
  }

  // ----------------------------------------
  // Occupation
  // ----------------------------------------

  if (
    scheme.required_occupation &&
    normalize(scheme.required_occupation) !== "any"
  ) {
    if (isMissing(applicant.occupation)) {
      addMissing(result, "Occupation");
    } else if (
      !matchesValue(
        scheme.required_occupation,
        applicant.occupation
      )
    ) {
      addFailure(result, "Occupation requirement not satisfied");
    } else {
      addMatch(result, "Occupation requirement satisfied");
    }
  }

  // ----------------------------------------
  // Landholding
  // ----------------------------------------

  if (scheme.requires_landholding !== null) {
    const land = toBoolean(applicant.hasLand);

    if (land === null) {
      addMissing(result, "Agricultural landholding status");
    } else if (land !== scheme.requires_landholding) {
      addFailure(result, "Landholding requirement not satisfied");
    } else {
      addMatch(result, "Landholding requirement satisfied");
    }
  }

  // ----------------------------------------
  // Rural residence
  // ----------------------------------------

  if (scheme.rural_resident !== null) {
    const rural = toBoolean(
      applicant.ruralResident ??
      (
        isMissing(applicant.ruralUrban)
          ? null
          : matchesValue(applicant.ruralUrban, "Rural")
      )
    );

    if (rural === null) {
      addMissing(result, "Rural/urban residence");
    } else if (rural !== scheme.rural_resident) {
      addFailure(result, "Residence requirement not satisfied");
    } else {
      addMatch(result, "Residence requirement satisfied");
    }
  }

  // ----------------------------------------
  // State
  // ----------------------------------------

  const stateResult = checkState(
    scheme.state,
    applicant.state
  );

  if (stateResult === false) {
    addFailure(
      result,
      "Scheme is not available in the applicant's state"
    );
  } else if (stateResult === null) {
    addMissing(result, "State");
  } else {
    addMatch(result, "State requirement satisfied");
  }

  // ----------------------------------------
  // Additional conditions
  // ----------------------------------------

  if (scheme.criteria_notes) {
    result.manual_verification.push(scheme.criteria_notes);
  }

  return result;
};

// ==========================================
// FORMAT RESPONSE
// ==========================================

const formatScheme = (
  scheme,
  evaluation,
  verificationStatus
) => {
  const hasFailures =
    evaluation.unmet_conditions.length > 0;

  const hasMissing =
    evaluation.missing_information.length > 0;

  const normalizedVerificationStatus =
    normalize(verificationStatus).replace(/\s+/g, "");

  const needsOfficialVerification =
    normalizedVerificationStatus === "needsreview" ||
    normalizedVerificationStatus === "pendingverification" ||
    evaluation.manual_verification.length > 0;

  let matchingStatus;

  if (hasFailures) {
    matchingStatus = "Not Eligible Based on Provided Rules";
  } else if (hasMissing) {
    matchingStatus = "Needs More Information";
  } else if (needsOfficialVerification) {
    matchingStatus = "Needs Official Verification";
  } else {
    matchingStatus = "Potential Match";
  }

  const matchScore = calculateMatchScore(evaluation);

  return {
    ...scheme,

    match_percentage: matchScore.percentage,
    match_score_details: matchScore,

    match_reasons: evaluation.match_reasons,
    unmet_conditions: evaluation.unmet_conditions,
    missing_information: evaluation.missing_information,
    manual_verification: evaluation.manual_verification,

    matching_status: matchingStatus,

    verification_status:
      verificationStatus || "Not Specified",

    requires_manual_verification:
      needsOfficialVerification || hasMissing,

    criteria_notes: [
      ...evaluation.manual_verification
    ].join(" ")
  };
};

// ==========================================
// RECOMMENDATION SORTING
// ==========================================

const sortRecommendations = (schemes) => {
  const statusOrder = {
    "Potential Match": 1,
    "Needs Official Verification": 2,
    "Needs More Information": 3,
    "Not Eligible Based on Provided Rules": 4
  };

  schemes.sort((a, b) => {
    if (b.match_percentage !== a.match_percentage) {
      return b.match_percentage - a.match_percentage;
    }

    return (
      (statusOrder[a.matching_status] || 5) -
      (statusOrder[b.matching_status] || 5)
    );
  });

  schemes.forEach((scheme, index) => {
    scheme.recommendation_rank = index + 1;
  });

  return schemes;
};

// ==========================================
// MAIN ELIGIBILITY CONTROLLER
// ==========================================

export const checkEligibility = async (req, res) => {
  try {
    const applicant = req.body;

    const {
      age,
      annualIncome,
      occupation
    } = applicant;

    // ----------------------------------------
    // Common validation
    // ----------------------------------------

    if (
      age === undefined ||
      annualIncome === undefined ||
      !occupation
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide age, annual income and occupation."
      });
    }

    const userAge = Number(age);
    const userIncome = Number(annualIncome);

    if (
      !Number.isInteger(userAge) ||
      userAge < 0 ||
      userAge > 120 ||
      !Number.isFinite(userIncome) ||
      userIncome < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter valid age and annual income."
      });
    }

    // =====================================
    // STUDENT ELIGIBILITY
    // =====================================

    if (normalize(occupation) === "student") {
      if (
        !applicant.gender ||
        !applicant.state ||
        !applicant.category ||
        !applicant.educationLevel ||
        !applicant.disability
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please complete all required student details."
        });
      }

      const query = `
        SELECT
          s.id,
          s.scheme_name,
          s.ministry,
          s.category,
          s.state,
          s.description,
          s.benefits,
          s.eligibility,
          s.required_documents,
          s.official_url,

          e.eligibility_criteria,
          e.source_url,
          e.last_verified_at,
          e.verification_status

        FROM schemes s

        INNER JOIN education_eligibility_rules e
          ON s.id = e.scheme_id

        WHERE s.is_active = TRUE
          AND s.category = 'Education'
      `;

      const queryResult = await pool.query(query);

      const formattedSchemes = [];
      const notEligibleSchemes = [];

      // Evaluate every active education scheme.

      for (const scheme of queryResult.rows) {
        const evaluation = evaluateEducationScheme(
          scheme,
          applicant
        );

        const formattedScheme = formatScheme(
          scheme,
          evaluation,
          scheme.verification_status
        );

        // Separate failed schemes.

        if (evaluation.unmet_conditions.length > 0) {
          notEligibleSchemes.push(formattedScheme);
        } else {
          formattedSchemes.push(formattedScheme);
        }
      }

      sortRecommendations(formattedSchemes);
      sortRecommendations(notEligibleSchemes);

      return res.status(200).json({
        success: true,

        count: formattedSchemes.length,

        not_eligible_count: notEligibleSchemes.length,

        total_evaluated:
          formattedSchemes.length + notEligibleSchemes.length,

        message: formattedSchemes.length
          ? "Scholarship evaluation completed successfully."
          : "No potential scholarship matches found. Check the separately listed schemes and their eligibility conditions.",

        schemes: formattedSchemes,

        not_eligible_schemes: notEligibleSchemes
      });
    }

    // =====================================
    // NON-STUDENT ELIGIBILITY
    // =====================================

    const ruralValue =
      applicant.ruralResident !== undefined
        ? toBoolean(applicant.ruralResident)
        : (
            isMissing(applicant.ruralUrban)
              ? null
              : matchesValue(applicant.ruralUrban, "Rural")
          );

    const landValue = toBoolean(applicant.hasLand);

    const query = `
      SELECT
        s.id,
        s.scheme_name,
        s.ministry,
        s.category,
        s.state,
        s.description,
        s.benefits,
        s.eligibility,
        s.required_documents,
        s.official_url,

        r.min_age,
        r.max_age,
        r.max_annual_income,
        r.occupation AS required_occupation,
        r.requires_landholding,
        r.rural_resident,
        r.criteria_notes,
        r.source_url,
        r.last_verified_at

      FROM schemes s

      INNER JOIN scheme_eligibility_rules r
        ON s.id = r.scheme_id

      WHERE s.is_active = TRUE
    `;

    const queryResult = await pool.query(query);

    const formattedSchemes = [];
    const notEligibleSchemes = [];

    // Evaluate every active general scheme.

    for (const scheme of queryResult.rows) {
      const evaluation = evaluateGeneralScheme(
        scheme,
        {
          ...applicant,
          ruralResident: ruralValue,
          hasLand: landValue
        }
      );

      const formattedScheme = formatScheme(
        scheme,
        evaluation,
        "Not Recorded"
      );

      // Separate failed schemes.

      if (evaluation.unmet_conditions.length > 0) {
        notEligibleSchemes.push(formattedScheme);
      } else {
        formattedSchemes.push(formattedScheme);
      }
    }

    sortRecommendations(formattedSchemes);
    sortRecommendations(notEligibleSchemes);

    return res.status(200).json({
      success: true,

      count: formattedSchemes.length,

      not_eligible_count: notEligibleSchemes.length,

      total_evaluated:
        formattedSchemes.length + notEligibleSchemes.length,

      message: formattedSchemes.length
        ? "Scheme evaluation completed successfully."
        : "No potential scheme matches found. Check the separately listed schemes and their eligibility conditions.",

      schemes: formattedSchemes,

      not_eligible_schemes: notEligibleSchemes
    });

  } catch (error) {
    console.error(
      "Eligibility check error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to check eligibility right now."
    });
  }
};