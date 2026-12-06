import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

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

      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(formData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Login failed.");
        return;
      }

      // Save authentication details
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      alert("Login successful! Welcome to Sahayak AI.");

      // Redirect according to account role
      if (data.user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }

    } catch (error) {
      console.error("Login error:", error);
      alert("Unable to connect to the server. Please try again.");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <div className="auth-left">
          <Link to="/" className="auth-logo">
            💜 Sahayak AI
          </Link>

          <div className="auth-welcome">
            <h1>Welcome Back!</h1>

            <p>
              Your journey towards discovering government benefits starts here.
            </p>

            <div className="auth-illustration">🏛️</div>

            <h3>Government Benefits, Simplified.</h3>

            <p>
              Find schemes, check eligibility and access opportunities
              with intelligent assistance.
            </p>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-form-container">

            <h2>Login to Your Account</h2>

            <p className="auth-subtitle">
              Enter your details to continue.
            </p>

            <form onSubmit={handleSubmit}>

              <label>Email Address</label>

              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <label>Password</label>

              <div className="password-wrapper">

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

              <div className="forgot-password">
                <a href="#forgot">Forgot Password?</a>
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login →"}
              </button>

            </form>

            <div className="auth-switch">
              Don't have an account?
              <Link to="/register"> Create Account</Link>
            </div>

            <Link to="/" className="back-home">
              ← Back to Home
            </Link>

          </div>
        </div>

      </div>
    </div>
  );
}

export default Login;