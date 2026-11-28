
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import {
  Leaf,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Recycle,
  Trophy,
  ScanLine,
  LoaderCircle,
  Truck,
  CheckCircle,
} from "lucide-react";

const initialForm = {
  name: "",
  email: "",
  password: "",
  role: "user",
};

const API_URL = "http://localhost:8000";

function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState(initialForm);

  const navigate = useNavigate();

  // Role-based navigation
  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));

      if (user?.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (user?.role === "driver") {
        navigate("/driver", { replace: true });
      } else if (user?.role === "user") {
        navigate("/dashboard", { replace: true });
      }
    } catch {
      localStorage.removeItem("user");
    }
  }, [navigate]);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Validation
  const validate = () => {
    if (!isLogin && !form.name.trim()) {
      toast.error("Please enter your full name.");
      return false;
    }

    if (!form.email.trim() || !form.password.trim()) {
      toast.error("Email and password are required.");
      return false;
    }

    if (!/\S+@\S+\.\S+/.test(form.email)) {
      toast.error("Please enter a valid email address.");
      return false;
    }

    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return false;
    }

    return true;
  };

  // Register
  const handleRegister = async () => {
    try {
      const res = await axios.post(
        `${API_URL}/auth/register`,
        {
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
        }
      );

      const message =
        res.data?.message || "Registration completed.";

      if (
        res.data?.success === false ||
        res.data?.error ||
        /already|fail|error|invalid|exist/i.test(message)
      ) {
        toast.error(message);
        return;
      }

      toast.success(message);

      setForm({
        ...initialForm,
        email: form.email,
      });

      setShowPassword(false);
      setIsLogin(true);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    }
  };

  // Login
  const handleLogin = async () => {
    try {
      const res = await axios.post(
        `${API_URL}/auth/login`,
        {
          email: form.email.trim(),
          password: form.password,
        }
      );

      const user = res.data?.user;

      if (
        !user ||
        !["user", "driver", "admin"].includes(user.role)
      ) {
        toast.error(
          res.data?.message || "Invalid email or password."
        );
        return;
      }

      localStorage.setItem("user", JSON.stringify(user));

      toast.success("Welcome back to EcoSmart!");

      if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (user.role === "driver") {
        navigate("/driver", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Login failed. Please try again."
      );
    }
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || !validate()) return;

    setLoading(true);

    try {
      if (isLogin) {
        await handleLogin();
      } else {
        await handleRegister();
      }
    } finally {
      setLoading(false);
    }
  };

  // Switch authentication mode
  const handleSwitch = () => {
    if (loading) return;

    setIsLogin((previous) => !previous);
    setForm(initialForm);
    setShowPassword(false);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-slate-50 py-3.5 pl-11 pr-4 text-sm " +
    "text-slate-800 placeholder:text-slate-400 " +
    "transition-all duration-200 " +
    "focus:border-primary-500 focus:bg-white " +
    "focus:outline-none focus:ring-4 " +
    "focus:ring-primary-100 disabled:opacity-60";

  const features = [
    {
      icon: ScanLine,
      title: "AI Waste Detection",
      description: "Identify waste instantly using AI.",
    },
    {
      icon: Trophy,
      title: "Earn Eco Rewards",
      description: "Make sustainable habits rewarding.",
    },
    {
      icon: Recycle,
      title: "Smarter Recycling",
      description: "Build a cleaner, greener community.",
    },
  ];

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">

      {/* LEFT BRANDING SECTION */}
      <section className="relative hidden min-h-screen overflow-hidden bg-primary-950 p-12 text-white lg:flex lg:flex-col xl:p-16">

        {/* Background decorations */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary-500/20 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

      {/* Earth Background Illustration */}
<div
  className="pointer-events-none absolute right-0 top-12 h-[440px] w-[440px] xl:h-[500px] xl:w-[500px]"
>
  <motion.img
    src="/images/ecosmart-earth.png"
    alt="Sustainable green Earth"
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 0.85, scale: 1.1 }}
    transition={{ duration: 0.8 }}
    className="h-full w-full object-cover"
    style={{
      maskImage:
        "radial-gradient(ellipse at center, black 30%, transparent 72%)",
      WebkitMaskImage:
        "radial-gradient(ellipse at center, black 30%, transparent 72%)",
    }}
  />
</div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500">
            <Leaf size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              EcoSmart
            </h1>

            <p className="text-xs text-emerald-200/70">
              Intelligent Waste Management
            </p>
          </div>
        </div>

        {/* Branding content */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 my-auto py-12"
        >
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary-400/30 bg-primary-500/10 px-4 py-2 text-xs font-medium text-primary-200">
            <Leaf size={15} />
            Technology for a greener future
          </div>

          {/* Decorative recycling graphic */}
          <div className="relative mb-10 flex h-32 w-32 items-center justify-center rounded-full border border-primary-400/20 bg-primary-500/10">
            <div className="absolute inset-3 rounded-full border border-primary-300/20" />

            <Recycle
              size={65}
              strokeWidth={1.5}
              className="text-primary-300"
            />

            <div className="absolute -right-3 top-0 rounded-xl bg-primary-600 p-3 shadow-lg">
              <Leaf size={22} />
            </div>
          </div>

          <h2 className="max-w-lg text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Small actions.
            <br />
            <span className="text-primary-300">
              Bigger impact.
            </span>
          </h2>

          <p className="mt-5 max-w-md text-base leading-relaxed text-emerald-100/70">
            Transform everyday waste into a greener
            tomorrow with intelligent classification,
            smart recycling and meaningful rewards.
          </p>

          {/* Features */}
          <div className="mt-10 space-y-5">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-center gap-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                    <Icon
                      size={21}
                      className="text-primary-300"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-xs text-emerald-100/60">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Left footer */}
        <div className="relative z-10 border-t border-white/10 pt-6">
          <p className="text-xs text-emerald-100/50">
            Building a cleaner and smarter future.
          </p>
        </div>
      </section>

      {/* RIGHT AUTHENTICATION SECTION */}
      <section className="flex min-h-screen flex-col items-center justify-center px-6 py-12 sm:px-12">

        <motion.div
          key={isLogin ? "login" : "register"}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md"
        >
          {/* Logo */}
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-100 text-primary-700">
              <Leaf size={27} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                EcoSmart
              </h2>

              <p className="text-xs text-slate-500">
                Smart Waste Management
              </p>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {isLogin
                ? "Welcome back"
                : "Create your account"}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              {isLogin
                ? "Sign in to continue your sustainability journey."
                : "Join EcoSmart and start making a positive impact."}
            </p>
          </div>

          {/* Login / Register Tabs */}
          <div className="mb-8 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                if (!isLogin) handleSwitch();
              }}
              className={`rounded-lg py-3 text-sm font-semibold transition-all ${
                isLogin
                  ? "bg-white text-primary-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign in
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                if (isLogin) handleSwitch();
              }}
              className={`rounded-lg py-3 text-sm font-semibold transition-all ${
                !isLogin
                  ? "bg-white text-primary-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Register
            </button>

          </div>

          {/* Authentication Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-5"
            noValidate
          >

            {/* Full Name */}
            {!isLogin && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Full name
                </label>

                <div className="relative">
                  <User
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="email"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete={
                    isLogin
                      ? "current-password"
                      : "new-password"
                  }
                  className={`${inputClass} !pr-12`}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary-600"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {!isLogin && (
                <p className="mt-2 text-xs text-slate-500">
                  Password must contain at least 6 characters.
                </p>
              )}
            </div>

            {/* Account Role */}
            {!isLogin && (
              <div>
                <label className="mb-3 block text-sm font-semibold text-slate-700">
                  Account type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      value: "user",
                      label: "Recycler",
                      icon: User,
                    },
                    {
                      value: "driver",
                      label: "Driver",
                      icon: Truck,
                    },
                  ].map((role) => {
                    const Icon = role.icon;
                    const selected = form.role === role.value;

                    return (
                      <button
                        key={role.value}
                        type="button"
                        disabled={loading}
                        aria-pressed={selected}
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            role: role.value,
                          }))
                        }
                        className={`relative flex flex-col items-center gap-2 rounded-xl border p-4 transition-all ${
                          selected
                            ? "border-primary-500 bg-primary-50 text-primary-700"
                            : "border-slate-200 text-slate-500 hover:border-primary-300"
                        }`}
                      >
                        {selected && (
                          <CheckCircle
                            size={14}
                            className="absolute right-2 top-2"
                          />
                        )}

                        <Icon size={24} />

                        <span className="text-xs font-semibold">
                          {role.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary-700 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-primary-600/20 transition-all hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Please wait...
                </>
              ) : (
                <>
                  {isLogin ? "Sign in" : "Create account"}
                  <ArrowRight size={19} />
                </>
              )}
            </motion.button>
          </form>

          {/* Switch authentication mode */}
          <p className="mt-8 text-center text-sm text-slate-500">
            {isLogin
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              disabled={loading}
              onClick={handleSwitch}
              className="ml-2 font-semibold text-primary-700 hover:underline"
            >
              {isLogin ? "Create account" : "Sign in"}
            </button>
          </p>

          {/* Footer */}
          <div className="mt-10 border-t border-slate-100 pt-6 text-center">
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} EcoSmart.
              A step towards a sustainable future.
            </p>

            <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-primary-700">
              <Leaf size={13} />
              Powered by Artificial Intelligence
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}

export default AuthPage;
