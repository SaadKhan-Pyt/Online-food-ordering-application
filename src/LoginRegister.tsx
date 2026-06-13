import React, { useState } from "react";
import { useAuth } from "./AuthContext";
import { User, Lock, Mail, Phone, ShoppingBag } from "lucide-react";

interface LoginRegisterProps {
  onSuccess: () => void;
}

export const LoginRegister: React.FC<LoginRegisterProps> = ({ onSuccess }) => {
  const { login, registerUser, error, clearError, loading } = useAuth();
  
  // Tab control: "login" | "register"
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  
  // Login Form entries
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register Form entries
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  // Local validation errors
  const [localError, setLocalError] = useState<string | null>(null);

  const handleTabChange = (tab: "login" | "register") => {
    setActiveTab(tab);
    setLocalError(null);
    clearError();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!loginUsername.trim() || !loginPassword.trim()) {
      setLocalError("Please fill out both credentials to sign in.");
      return;
    }

    const success = await login(loginUsername, loginPassword);
    if (success) {
      onSuccess();
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    // Standard structural validations
    if (!regUsername.trim() || !regEmail.trim() || !regPassword || !regConfirmPassword) {
      setLocalError("Please fill out all mandatory fields (*).");
      return;
    }

    if (regUsername.trim().length < 3) {
      setLocalError("Username should span 3 or more characters.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(regEmail)) {
      setLocalError("Please enter a valid format for email address.");
      return;
    }

    if (regPassword.length < 6) {
      setLocalError("Password structure must hold at least 6 characters.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setLocalError("Password fields do not match. Review both entry blocks.");
      return;
    }

    const success = await registerUser(regUsername.trim(), regEmail.trim(), regPassword, regPhone.trim());
    if (success) {
      onSuccess();
    }
  };

  return (
    <div className="auth-outer-container" id="auth_container">
      <div className="auth-card">
        <div className="auth-logo-header">
          <div className="brand-badge">
            <ShoppingBag size={24} className="accent-color" />
            <span>FoodExpress</span>
          </div>
          <h1>Online Food Ordering</h1>
          <p className="subtitle">Sign in to search menus, customize orders, and inspect deliveries.</p>
        </div>

        {/* Form Tab Switches */}
        <div className="tab-header">
          <button
            id="tab_login_btn"
            className={`tab-btn ${activeTab === "login" ? "active" : ""}`}
            onClick={() => handleTabChange("login")}
          >
            Sign In
          </button>
          <button
            id="tab_register_btn"
            className={`tab-btn ${activeTab === "register" ? "active" : ""}`}
            onClick={() => handleTabChange("register")}
          >
            Create Account
          </button>
        </div>

        {/* Notification Blocks */}
        {(localError || error) && (
          <div className="error-banner animate-fade-in" id="auth_error_alert">
            <p>{localError || error}</p>
          </div>
        )}

        {/* Tab Forms */}
        {activeTab === "login" ? (
          <form className="auth-form" onSubmit={handleLoginSubmit} id="login_form">
            <div className="form-group">
              <label htmlFor="login_username">Username</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  id="login_username"
                  type="text"
                  placeholder="Enter your username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login_password">Password</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="login_password"
                  type="password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <button
              id="login_submit_btn"
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? "Authenticating..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegisterSubmit} id="register_form">
            <div className="form-group">
              <label htmlFor="reg_username">Username *</label>
              <div className="input-wrapper">
                <User size={18} className="input-icon" />
                <input
                  id="reg_username"
                  type="text"
                  placeholder="Choose username"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg_email">Email Address *</label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="reg_email"
                  type="email"
                  placeholder="name@domain.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg_phone">Phone Number (Optional)</label>
              <div className="input-wrapper">
                <Phone size={18} className="input-icon" />
                <input
                  id="reg_phone"
                  type="tel"
                  placeholder="e.g. 555-0199"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg_password">Password * (Min 6 chars)</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="reg_password"
                  type="password"
                  placeholder="Choose password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg_confirm">Confirm Password *</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="reg_confirm"
                  type="password"
                  placeholder="Confirm password selection"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <button
              id="register_submit_btn"
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? "Signing Up..." : "Create Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
