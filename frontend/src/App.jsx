import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

// Import pages
import Home from "./Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import UserDashboard from "./pages/UserDashboard";
import SchemeFinder from "./pages/SchemeFinder";
import EligibilityChecker from "./pages/EligibilityChecker";
import AIAssistant from "./pages/AIAssistant";
import DocumentChecklist from "./pages/DocumentChecklist";
import ApplicationTracker from "./pages/ApplicationTracker";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminApplications from "./pages/AdminApplications";
import UserProfile from "./pages/UserProfile";
import AdminApplicationDetails from "./pages/AdminApplicationDetails";
import AdminSchemes from "./pages/AdminSchemes";
import AdminSchemeForm from "./pages/AdminSchemeForm";

// Get logged-in user's role from JWT
function getUserRole() {
  try {
    const token = localStorage.getItem("token");

    if (!token) return null;

    const payload = token.split(".")[1];

    const decodedPayload = JSON.parse(
      atob(
        payload.replace(/-/g, "+").replace(/_/g, "/")
      )
    );

    return decodedPayload.role || null;

  } catch (error) {
    console.error("Unable to read user role:", error);
    return null;
  }
}

// Normal Protected Route
function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Admin Protected Route
function AdminRoute({ children }) {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const role = getUserRole();

  if (role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Home Page */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* Authentication */}
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* User Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        {/* Admin User Management */}
<Route
  path="/admin/users"
  element={
    <AdminRoute>
      <AdminUsers />
    </AdminRoute>
  }
/>
<Route
  path="/admin/applications"
  element={
    <AdminRoute>
      <AdminApplications />
    </AdminRoute>
  }
/>

        {/* Scheme Finder */}
        <Route
          path="/schemes"
          element={
            <ProtectedRoute>
              <SchemeFinder />
            </ProtectedRoute>
          }
        />

        {/* Eligibility Checker */}
        <Route
          path="/eligibility"
          element={
            <ProtectedRoute>
              <EligibilityChecker />
            </ProtectedRoute>
          }
        />

        {/* AI Assistant */}
        <Route
          path="/assistant"
          element={
            <ProtectedRoute>
              <AIAssistant />
            </ProtectedRoute>
          }
        />

        {/* Document Checklist */}
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <DocumentChecklist />
            </ProtectedRoute>
          }
        />

        {/* Application Tracker */}
        <Route
          path="/applications"
          element={
            <ProtectedRoute>
              <ApplicationTracker />
            </ProtectedRoute>
          }
        />
        <Route
  path="/profile"
  element={
    <ProtectedRoute>
      <UserProfile />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/applications/:id"
  element={
    <ProtectedRoute>
      <AdminApplicationDetails />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/schemes"
  element={
    <AdminRoute>
      <AdminSchemes />
    </AdminRoute>
  }
/>
{/* Add Government Scheme */}
<Route
  path="/admin/schemes/add"
  element={
    <AdminRoute>
      <AdminSchemeForm />
    </AdminRoute>
  }
/>

{/* Edit Government Scheme */}
<Route
  path="/admin/schemes/edit/:id"
  element={
    <AdminRoute>
      <AdminSchemeForm />
    </AdminRoute>
  }
/>
        {/* Invalid Routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;