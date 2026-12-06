import { Link } from "react-router-dom";
import "./App.css";

function Home() {
  return (
    <div className="app">

      {/* Navigation */}
      <nav className="navbar">

        <div className="logo">
          <span className="logo-icon">💜</span>
          <span>Sahayak AI</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#schemes">Explore Schemes</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="nav-buttons">
          <Link to="/login">
            <button className="login-btn">Login</button>
          </Link>

          <Link to="/register">
            <button className="register-btn">Register</button>
          </Link>
        </div>

      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">

        <div className="hero-content">

          <span className="hero-tag">
            YOUR DIGITAL GOVERNMENT ASSISTANT
          </span>

          <h1>
            Discover Government
            <span>Schemes Made For You</span>
          </h1>

          <p>
            Find the right government schemes, check your eligibility,
            and access benefits with the help of Sahayak AI.
          </p>

          <div className="hero-buttons">
            <button className="primary-btn">
              Find My Schemes →
            </button>

            <button className="secondary-btn">
              Talk to AI Assistant
            </button>
          </div>

          <div className="hero-features">
            <span>✓ Easy Access</span>
            <span>✓ Trusted Information</span>
            <span>✓ Multiple Languages</span>
          </div>

        </div>

        {/* Government Benefits Card */}
        <div className="hero-card">

          <div className="card-icon">🏛️</div>

          <h2>Government Benefits</h2>

          <p>One platform. Multiple opportunities.</p>

          <div className="benefit-item">
            <span>🎓</span>
            <div>
              <h4>Education</h4>
              <p>Scholarships & Student Benefits</p>
            </div>
          </div>

          <div className="benefit-item">
            <span>🌾</span>
            <div>
              <h4>Agriculture</h4>
              <p>Farmer Welfare Schemes</p>
            </div>
          </div>

          <div className="benefit-item">
            <span>🏥</span>
            <div>
              <h4>Healthcare</h4>
              <p>Health & Medical Benefits</p>
            </div>
          </div>

        </div>

      </section>

      {/* Search Section */}
      <section className="search-section" id="schemes">

        <h2>What Benefits Are You Looking For?</h2>

        <p>
          Search for government schemes based on your needs.
        </p>

        <div className="search-box">

          <input
            type="text"
            placeholder="Search schemes, benefits or categories..."
          />

          <button>Search</button>

        </div>

      </section>

      {/* Categories Section */}
      <section className="categories">

        <h2>Explore Government Schemes</h2>

        <p>
          Discover benefits across different categories.
        </p>

        <div className="category-grid">

          <div className="category-card">
            <span>🎓</span>
            <h3>Education</h3>
            <p>Scholarships and student support.</p>
          </div>

          <div className="category-card">
            <span>🌾</span>
            <h3>Agriculture</h3>
            <p>Financial support for farmers.</p>
          </div>

          <div className="category-card">
            <span>🏥</span>
            <h3>Healthcare</h3>
            <p>Medical assistance and insurance.</p>
          </div>

          <div className="category-card">
            <span>🏠</span>
            <h3>Housing</h3>
            <p>Housing and construction benefits.</p>
          </div>

        </div>

      </section>

      {/* About Section */}
      <section className="about-section" id="about">

        <h2>Government Benefits Made Simple</h2>

        <p>
          Sahayak AI helps citizens discover relevant government schemes,
          understand eligibility requirements, and access reliable
          information through intelligent assistance.
        </p>

      </section>

      {/* Footer */}
      <footer id="contact">

        <h3>Sahayak AI 💜</h3>

        <p>
          Making Government Benefits Accessible to Everyone.
        </p>

        <p>
          © 2026 Sahayak AI. All Rights Reserved.
        </p>

      </footer>

    </div>
  );
}

export default Home;