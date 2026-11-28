import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
  });

  const [message, setMessage] = useState({ text: "", isError: true });
  const navigate = useNavigate();

   // 🔥 ADD HERE 👇
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));

    if (user && user.role) {
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "driver") navigate("/driver");
      else navigate("/dashboard");
    }
  }, [navigate]);

  // =========================
  // HANDLE INPUT
  // =========================
  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  // =========================
  // VALIDATION
  // =========================
  const validate = () => {
    if (!form.email.trim() || !form.password.trim()) {
      setMessage({ text: "Email and password are required.", isError: true });
      return false;
    }

    if (!/\S+@\S+\.\S+/.test(form.email)) {
      setMessage({ text: "Enter valid email.", isError: true });
      return false;
    }

    if (form.password.length < 6) {
      setMessage({ text: "Password must be at least 6 characters.", isError: true });
      return false;
    }

    if (!isLogin && !form.name.trim()) {
      setMessage({ text: "Name is required.", isError: true });
      return false;
    }

    return true;
  };

  // =========================
  // REGISTER
  // =========================
  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    setMessage({ text: "", isError: true });

    try {
      const res = await axios.post(
        "http://localhost:8000/auth/register", // ✅ UPDATED
        form
      );

      setMessage({
        text: res.data.message || "Registered successfully!",
        isError: false,
      });

      setForm({ name: "", email: "", password: "", role: "user" });

      setTimeout(() => setIsLogin(true), 1000);

    } catch (err) {
      setMessage({
        text: err.response?.data?.message || "Registration failed",
        isError: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // LOGIN
  // =========================
  const handleLogin = async () => {
    if (!validate()) return;

    setLoading(true);
    setMessage({ text: "", isError: true });

    try {
      const res = await axios.post(
        "http://localhost:8000/auth/login", // ✅ UPDATED
        {
          email: form.email,
          password: form.password,
        }
      );

      console.log("FULL RESPONSE:", res.data);   
      console.log("USER:", res.data.user);   

      const user = res.data.user;

      if (!user || !user.role) {
        setMessage({ text: "No User found", isError: true });
        return;
      }

      // SAVE USER
      localStorage.setItem("user", JSON.stringify(user));

      console.log("STORED USER:", localStorage.getItem("user"));

      // 🔥 ROLE BASED REDIRECT
      if (user.role === "admin") 
        navigate("/admin");
      else if (user.role === "driver") 
        navigate("/driver");
      else 
        navigate("/dashboard");

    } catch (err) {
      setMessage({
        text: err.response?.data?.message || "Login failed",
        isError: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // SWITCH LOGIN / REGISTER
  // =========================
  const handleSwitch = () => {
    setIsLogin(!isLogin);
    setMessage({ text: "", isError: true });
    setForm({ name: "", email: "", password: "", role: "user" });
  };

 

  // =========================
  // UI
  // =========================
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1>🌱 EcoSmart</h1>
        <p style={styles.subtitle}>Smart Waste Management</p>

        <h3>{isLogin ? "Login" : "Register"}</h3>

        {/* NAME */}
        {!isLogin && (
          <input
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            style={styles.input}
          />
        )}

        {/* EMAIL */}
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          style={styles.input}
        />

        {/* PASSWORD */}
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          style={styles.input}
        />

        {/* ROLE */}
        {!isLogin && (
          <select
            name="role"
            value={form.role}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="user">👤 User</option>
            <option value="driver">🚛 Driver</option>
            <option value="admin">🛠 Admin</option>
          </select>
        )}

        {/* BUTTON */}
        <button
          onClick={isLogin ? handleLogin : handleRegister}
          disabled={loading}
          style={styles.btn}
        >
          {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
        </button>

        {/* SWITCH */}
        <p style={styles.switchText}>
          {isLogin ? "Don't have account?" : "Already have account?"}
          <span onClick={handleSwitch} style={styles.link}>
            {isLogin ? " Register" : " Login"}
          </span>
        </p>

        {/* MESSAGE */}
        {message.text && (
          <p style={{ color: message.isError ? "red" : "green" }}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}

export default AuthPage;

// =========================
// STYLES
// =========================
const styles = {
  container: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(to right, #4CAF50, #81C784)",
  },
  card: {
    background: "white",
    padding: "30px",
    borderRadius: "15px",
    width: "320px",
    textAlign: "center",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
  },
  subtitle: {
    fontSize: 13,
    color: "#666",
    marginBottom: 10,
  },
  input: {
    width: "100%",
    padding: "10px",
    margin: "8px 0",
    borderRadius: "8px",
    border: "1px solid #ccc",
  },
  btn: {
    width: "100%",
    padding: "10px",
    background: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  switchText: {
    marginTop: 10,
    fontSize: 14,
  },
  link: {
    color: "#2196F3",
    cursor: "pointer",
    marginLeft: 5,
  },
};