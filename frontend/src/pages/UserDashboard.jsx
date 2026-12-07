import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./UserDashboard.css";
import API_BASE_URL from "../config/api";

function UserDashboard() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

 const API_URL = `${API_BASE_URL}/api`;

  const token = localStorage.getItem("token");

  // ======================================
  // FETCH UNREAD NOTIFICATION COUNT
  // ======================================

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(
       `${API_BASE_URL}/api`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) return;

      const data = await response.json();

      setUnreadCount(data.unreadCount || 0);

    } catch (error) {
      console.error("Unread Count Error:", error);
    }
  };

  // ======================================
  // FETCH ALL NOTIFICATIONS
  // ======================================

  const fetchNotifications = async () => {
    try {
      setNotificationLoading(true);

      const response = await fetch(
        `${API_URL}/notifications`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to fetch notifications");
      }

      const data = await response.json();

      setNotifications(data.notifications || []);

      await fetchUnreadCount();

    } catch (error) {
      console.error("Notification Error:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  // ======================================
  // MARK ONE NOTIFICATION AS READ
  // ======================================

  const handleMarkAsRead = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/notifications/${id}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read");
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification
        )
      );

      fetchUnreadCount();

    } catch (error) {
      console.error("Mark Read Error:", error);
    }
  };

  // ======================================
  // MARK ALL NOTIFICATIONS AS READ
  // ======================================

  const handleMarkAllAsRead = async () => {
    try {
      const response = await fetch(
        `${API_URL}/notifications/read-all`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark all as read");
      }

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true
        }))
      );

      setUnreadCount(0);

    } catch (error) {
      console.error("Mark All Read Error:", error);
    }
  };

  // ======================================
  // DELETE NOTIFICATION
  // ======================================

  const handleDeleteNotification = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/notifications/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to delete notification");
      }

      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id)
      );

      fetchUnreadCount();

    } catch (error) {
      console.error("Delete Notification Error:", error);
    }
  };

  // ======================================
  // INITIAL NOTIFICATION COUNT
  // ======================================

  useEffect(() => {
    fetchUnreadCount();

    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // ======================================
  // GOVERNMENT SCHEME CATEGORIES
  // ======================================

  const categories = [
    {
      icon: "🎓",
      name: "Education",
      description: "Scholarships and student support."
    },
    {
      icon: "🌾",
      name: "Agriculture",
      description: "Farmer assistance and agricultural benefits."
    },
    {
      icon: "🏥",
      name: "Healthcare",
      description: "Health insurance and medical assistance."
    },
    {
      icon: "🏠",
      name: "Housing",
      description: "Housing support and home assistance."
    },
    {
      icon: "💼",
      name: "Employment",
      description: "Employment and skill development support."
    },
    {
      icon: "👩",
      name: "Women Welfare",
      description: "Government support for women."
    }
  ];

  // ======================================
  // LOGOUT
  // ======================================

  const handleLogout = () => {
    const confirmLogout = window.confirm(
      "Are you sure you want to logout?"
    );

    if (confirmLogout) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login");
    }
  };

  // ======================================
  // SEARCH SCHEMES
  // ======================================

  const handleSearch = (e) => {
    e.preventDefault();

    if (search.trim()) {
      navigate(`/schemes?search=${encodeURIComponent(search)}`);
    } else {
      navigate("/schemes");
    }
  };

  // ======================================
  // DASHBOARD UI
  // ======================================

  return (
    <div className="user-dashboard">

      {/* Sidebar */}
      <aside className="user-sidebar">

        <div className="sidebar-logo">
          <h2>🌐 Sahayak AI</h2>
          <p>Government Benefits Assistant</p>
        </div>

        <nav className="sidebar-menu">

          <Link to="/dashboard">
            🏠 Dashboard
          </Link>

          <Link to="/schemes">
            🔍 Explore Schemes
          </Link>

          <Link to="/eligibility">
            ✅ Eligibility Checker
          </Link>

          <Link to="/assistant">
            🤖 AI Assistant
          </Link>

          <Link to="/documents">
            📋 Document Checklist
          </Link>

          <Link to="/applications">
            📄 My Applications
          </Link>

          <a href="#categories">
            📂 Categories
          </a>

          <Link to="/profile">
            👤 My Profile
          </Link>

          <button onClick={handleLogout}>
            🚪 Logout
          </button>

        </nav>

      </aside>

      {/* Main Content */}
      <main className="user-main">

        {/* Header */}
        <header className="user-header">

          <div>
            <h2>
              Welcome, {user.fullName || user.full_name || "User"} 👋
            </h2>

            <p>
              Your personal government benefits dashboard.
            </p>
          </div>

          <div className="user-header-actions">

            {/* Notification Bell */}
            <div className="notification-container">

              <button
                className="notification-bell"
                onClick={() => {
                  const nextState = !showNotifications;
                  setShowNotifications(nextState);

                  if (nextState) {
                    fetchNotifications();
                  }
                }}
                title="Notifications"
                aria-label="Open notifications"
              >
                🔔

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}

              </button>

              {/* Notification Dropdown */}
              {showNotifications && (

                <div className="notification-dropdown">

                  <div className="notification-header">

                    <h3>Notifications</h3>

                    <button
                      className="notification-close"
                      onClick={() => setShowNotifications(false)}
                    >
                      ✕
                    </button>

                  </div>

                  {unreadCount > 0 && (
                    <button
                      className="mark-all-read"
                      onClick={handleMarkAllAsRead}
                    >
                      Mark all as read
                    </button>
                  )}

                  <div className="notification-list">

                    {notificationLoading ? (

                      <p className="notification-empty">
                        Loading notifications...
                      </p>

                    ) : notifications.length === 0 ? (

                      <p className="notification-empty">
                        🎉 You're all caught up! No notifications.
                      </p>

                    ) : (

                      notifications.map((notification) => (

                        <div
                          className={`notification-item ${
                            notification.is_read ? "read" : "unread"
                          }`}
                          key={notification.id}
                        >

                          <div className="notification-item-content">

                            <h4>{notification.title}</h4>

                            <p>{notification.message}</p>

                            <small>
                              {new Date(
                                notification.created_at
                              ).toLocaleString("en-IN")}
                            </small>

                          </div>

                          <div className="notification-actions">

                            {!notification.is_read && (
                              <button
                                onClick={() =>
                                  handleMarkAsRead(notification.id)
                                }
                                title="Mark as read"
                              >
                                ✓
                              </button>
                            )}

                            <button
                              onClick={() =>
                                handleDeleteNotification(notification.id)
                              }
                              title="Delete notification"
                            >
                              🗑️
                            </button>

                          </div>

                        </div>

                      ))

                    )}

                  </div>

                </div>

              )}

            </div>

            <div className="user-header-profile">
              👤
            </div>

          </div>

        </header>

        {/* Welcome Banner */}
        <section className="user-banner">

          <div>
            <h1>Discover Government Benefits Easily</h1>

            <p>
              Find government schemes, check your eligibility,
              prepare documents and track your applications
              using Sahayak AI.
            </p>

            <button onClick={() => navigate("/schemes")}>
              Explore Schemes →
            </button>
          </div>

        </section>

        {/* Search Section */}
        <section className="dashboard-search">

          <h2>Find Government Schemes</h2>

          <form onSubmit={handleSearch}>

            <input
              type="text"
              placeholder="Search for scholarships, healthcare, housing..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit">
              Search
            </button>

          </form>

        </section>

        {/* Quick Access */}
        <section className="quick-section">

          <h2>Quick Access</h2>

          <p>
            Access all your important services in one place.
          </p>

          <div className="quick-grid">

            <div className="quick-card">

              <div className="quick-icon">🔍</div>

              <h3>Scheme Finder</h3>

              <p>
                Discover government schemes that match your needs.
              </p>

              <button onClick={() => navigate("/schemes")}>
                Explore Schemes →
              </button>

            </div>

            <div className="quick-card">

              <div className="quick-icon">✅</div>

              <h3>Eligibility Checker</h3>

              <p>
                Check which government schemes you may qualify for.
              </p>

              <button onClick={() => navigate("/eligibility")}>
                Check Eligibility →
              </button>

            </div>

            <div className="quick-card">

              <div className="quick-icon">🤖</div>

              <h3>AI Assistant</h3>

              <p>
                Ask questions about government schemes in your language.
              </p>

              <button onClick={() => navigate("/assistant")}>
                Ask Assistant →
              </button>

            </div>

            <div className="quick-card">

              <div className="quick-icon">📋</div>

              <h3>Document Checklist</h3>

              <p>
                Check and prepare the documents required for schemes.
              </p>

              <button onClick={() => navigate("/documents")}>
                View Documents →
              </button>

            </div>

            <div className="quick-card" id="applications">

              <div className="quick-icon">📄</div>

              <h3>Application Tracker</h3>

              <p>
                Track the progress of your applications.
              </p>

              <button onClick={() => navigate("/applications")}>
                Track Application →
              </button>

            </div>

          </div>

        </section>

        {/* Categories */}
        <section className="categories-section" id="categories">

          <h2>Explore Categories</h2>

          <p>
            Find benefits based on your area of interest.
          </p>

          <div className="category-grid">

            {categories.map((category, index) => (

              <div
                className="category-card"
                key={index}
                onClick={() =>
                  navigate(
                    `/schemes?category=${encodeURIComponent(category.name)}`
                  )
                }
              >

                <div className="category-icon">
                  {category.icon}
                </div>

                <h3>{category.name}</h3>

                <p>{category.description}</p>

                <span>Explore →</span>

              </div>

            ))}

          </div>

        </section>

        {/* Profile Section */}
        <section className="profile-section" id="profile">

          <h2>My Profile</h2>

          <div className="profile-card">

            <div className="profile-icon">
              👤
            </div>

            <div className="profile-details">

              <h3>
                {user.fullName || user.full_name || "User"}
              </h3>

              <p>
                Email: {user.email || "Not available"}
              </p>

              <p>
                Phone: {user.phone || "Not available"}
              </p>

              <button onClick={() => navigate("/profile")}>
                Manage Profile →
              </button>

            </div>

          </div>

        </section>

        {/* Footer */}
        <footer className="user-footer">

          <p>
            © 2026 Sahayak AI | Making Government Benefits
            Accessible to Everyone.
          </p>

        </footer>

      </main>

    </div>
  );
}

export default UserDashboard;