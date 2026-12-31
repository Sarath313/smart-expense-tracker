
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  User,
  Mail,
  ShieldCheck,
  Wallet,
  Bell,
  LogOut,
  Settings as SettingsIcon,
  RefreshCw,
  CheckCircle,
  Pencil,
  Lock,
  Eye,
  EyeOff,
  Save,
  X,
} from "lucide-react";

import api from "../services/api";
import { getCurrentUser } from "../services/dashboard";

function Settings() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Profile states
  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Password visibility
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Preferences
  const [currency, setCurrency] = useState(
    localStorage.getItem("fintrack_currency") || "INR"
  );

  const [notifications, setNotifications] = useState(
    localStorage.getItem("fintrack_notifications") !== "false"
  );

  const [preferencesSaved, setPreferencesSaved] = useState(false);

  // Fetch authenticated user
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getCurrentUser();

        setUser(data);
        setFullName(data.full_name || "");
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("access_token");
          navigate("/login", { replace: true });
          return;
        }

        setProfileError("Unable to load account information.");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate]);

  // Update profile
  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    const trimmedName = fullName.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setProfileError("Name must contain between 2 and 100 characters.");
      return;
    }

    setProfileLoading(true);

    try {
      const response = await api.put("/auth/me", {
        full_name: trimmedName,
      });

      setUser(response.data);
      setFullName(response.data.full_name);
      setEditingProfile(false);

      setProfileMessage("Profile updated successfully.");
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setProfileError(
        err.response?.data?.detail ||
        "Unable to update your profile. Please try again."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  // Change password
  const handlePasswordChange = async (event) => {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword.length > 128) {
      setPasswordError("New password cannot exceed 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from the current password.");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await api.put("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });

      setPasswordMessage(
        response.data.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setPasswordError(
        err.response?.data?.detail ||
        "Unable to change password. Please try again."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  // Save preferences
  const handleSavePreferences = () => {
    localStorage.setItem("fintrack_currency", currency);

    localStorage.setItem(
      "fintrack_notifications",
      String(notifications)
    );

    setPreferencesSaved(true);

    window.setTimeout(() => {
      setPreferencesSaved(false);
    }, 3000);
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <RefreshCw
          size={32}
          className="animate-spin text-indigo-600"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}

        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <SettingsIcon size={25} />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Settings
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your account and application preferences.
            </p>
          </div>
        </div>

        {/* Profile Information */}

        <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <User className="text-indigo-600" size={21} />

              <h2 className="text-lg font-bold text-slate-900">
                Profile Information
              </h2>
            </div>

            {!editingProfile && (
              <button
                onClick={() => {
                  setFullName(user?.full_name || "");
                  setProfileError("");
                  setProfileMessage("");
                  setEditingProfile(true);
                }}
                className="flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                <Pencil size={15} />
                Edit Profile
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6">

            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold text-white">
              {(user?.full_name || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {user?.full_name || "User"}
              </h3>

              <p className="text-sm text-slate-500">
                FinTrack Account
              </p>
            </div>

          </div>

          {profileMessage && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
              <CheckCircle size={18} />
              {profileMessage}
            </div>
          )}

          {profileError && (
            <div className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-600">
              {profileError}
            </div>
          )}

          {editingProfile ? (
            <form
              onSubmit={handleProfileUpdate}
              className="mt-6"
            >
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Full Name
              </label>

              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                minLength={2}
                maxLength={100}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <div className="mt-5 flex flex-wrap gap-3">

                <button
                  type="submit"
                  disabled={profileLoading}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Save size={17} />
                  {profileLoading ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(false);
                    setFullName(user?.full_name || "");
                    setProfileError("");
                  }}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <X size={17} />
                  Cancel
                </button>

              </div>
            </form>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Full Name
                </label>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                  <User size={18} className="text-slate-400" />

                  <span className="text-sm font-medium text-slate-700">
                    {user?.full_name || "Not available"}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Email Address
                </label>

                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                  <Mail size={18} className="text-slate-400" />

                  <span className="break-all text-sm font-medium text-slate-700">
                    {user?.email || "Not available"}
                  </span>
                </div>
              </div>

            </div>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
            <ShieldCheck className="text-emerald-600" size={20} />

            <div>
              <p className="text-sm font-semibold text-emerald-700">
                Account protected
              </p>

              <p className="mt-1 text-xs text-emerald-600">
                Your account uses authenticated access.
              </p>
            </div>
          </div>

        </section>

        {/* Password Management */}

        <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">
            <Lock className="text-indigo-600" size={21} />

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Change Password
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Update your password to keep your account secure.
              </p>
            </div>
          </div>

          {passwordMessage && (
            <div className="mb-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
              <CheckCircle size={18} />
              {passwordMessage}
            </div>
          )}

          {passwordError && (
            <div className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-600">
              {passwordError}
            </div>
          )}

          <form
            onSubmit={handlePasswordChange}
            className="space-y-5"
          >

            {/* Current password */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Current Password
              </label>

              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Enter current password"
                  required
                  maxLength={128}
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* New password */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                New Password
              </label>

              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Enter new password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <p className="mt-2 text-xs text-slate-400">
                Password must contain at least 8 characters.
              </p>
            </div>

            {/* Confirm password */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Confirm New Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Confirm new password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={passwordLoading}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Lock size={17} />
              {passwordLoading ? "Updating..." : "Update Password"}
            </button>

          </form>

        </section>

        {/* Application Preferences */}

        <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <div className="mb-6 flex items-center gap-3">
            <Wallet className="text-indigo-600" size={21} />

            <h2 className="text-lg font-bold text-slate-900">
              Application Preferences
            </h2>
          </div>

          <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                Display Currency
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Select your preferred currency.
              </p>
            </div>

            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="INR">Indian Rupee (₹)</option>
              <option value="USD">US Dollar ($)</option>
              <option value="EUR">Euro (€)</option>
              <option value="GBP">British Pound (£)</option>
            </select>

          </div>

          <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-3">
              <Bell size={21} className="text-indigo-600" />

              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Notifications
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Enable application notification preferences.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setNotifications((previous) => !previous)}
              className={`relative h-7 w-12 rounded-full transition ${
                notifications ? "bg-indigo-600" : "bg-slate-300"
              }`}
              aria-label="Toggle notifications"
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                  notifications ? "left-6" : "left-1"
                }`}
              />
            </button>

          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">

            <button
              onClick={handleSavePreferences}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Save Preferences
            </button>

            {preferencesSaved && (
              <span className="flex items-center gap-2 text-sm font-medium text-emerald-600">
                <CheckCircle size={17} />
                Preferences saved
              </span>
            )}

          </div>

        </section>

        {/* Account Security */}

        <section className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">

          <div className="mb-5 flex items-center gap-3">
            <ShieldCheck className="text-rose-500" size={22} />

            <h2 className="text-lg font-bold text-slate-900">
              Account Security
            </h2>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                Sign out of FinTrack
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Your current session will be ended.
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              <LogOut size={17} />
              Logout
            </button>

          </div>

        </section>

        <footer className="py-8 text-center text-xs text-slate-400">
          © 2026 FinTrack. Smart money management made simple.
        </footer>

      </div>
    </div>
  );
}

export default Settings;

