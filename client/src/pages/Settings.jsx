import { LoadError } from "../components/ui/StatePanel";
import Skeleton from "../components/ui/Skeleton.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../components/ui/Button";
import ModalSheet from "../components/ui/ModalSheet";
import PasswordStrength from "../components/ui/PasswordStrength";
import { useScrollSpy } from "../hooks/useScrollSpy";
import Avatar from "../components/ui/Avatar";
import {
  updateUser,
  deleteUser,
  changePassword,
  setPassword,
  linkGoogleAccount,
  requestEmailChange,
  verifyEmailChange,
  getSessions,
  revokeSession,
  revokeAllSessions,
} from "../api/auth";
import { DeviceIcon } from "../components/analytics/DeviceIcons";
import { formatDateTime } from "../utils/format";
import { useUserInfo, useUserActions } from "../features/user/useUserActions";
import { useAuthActions } from "../features/auth/useAuthActions";
import { useToast } from "../features/toast/useToast.jsx";
import { POLL_INTERVAL_MS, REFETCH_ON_WINDOW_FOCUS } from "../config/polling";
import { useGoogleLogin } from "@react-oauth/google";
import {
  LuSun,
  LuEye,
  LuEyeOff,
  LuInfo,
  LuKeyRound,
  LuLockKeyhole,
  LuLogOut,
  LuMail,
  LuMapPin,
  LuMonitorSmartphone,
  LuShield,
  LuTriangleAlert,
  LuUser,
} from "react-icons/lu";
import GoogleLogo from "../components/ui/GoogleLogo";
import ApiKeysPanel from "../components/settings/ApiKeysPanel";
import { useTheme } from "../features/theme/ThemeProvider";

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : null;

const SECTIONS = [
  { id: "profile", label: "Profile", icon: "person" },
  { id: "signin", label: "Sign-in methods", icon: "lock" },
  { id: "appearance", label: "Appearance", icon: "sun" },
  { id: "security", label: "Security", icon: "shield" },
  { id: "developer", label: "API keys", icon: "key" },
  { id: "sessions", label: "Sessions", icon: "devices" },
  { id: "danger", label: "Danger zone", icon: "warning" },
];

const sessionDeviceLabel = (s) => {
  if (s.browser && s.os) return `${s.browser} on ${s.os}`;
  if (s.browser) return s.browser;
  if (s.os) return s.os;
  return "Unknown device";
};

const sessionLocation = (s) => {
  const parts = [s.city, s.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "Location unknown";
};

function SectionIcon({ name, className = "w-4 h-4" }) {
  const icons = {
    sun: <LuSun className={className} />,
    person: <LuUser className={className} />,
    lock: <LuLockKeyhole className={className} />,
    shield: <LuShield className={className} />,
    devices: <LuMonitorSmartphone className={className} />,
    key: <LuKeyRound className={className} />,
    warning: <LuTriangleAlert className={className} />,
  };
  return icons[name] || null;
}

function DeleteModal({ open, onClose, onConfirm, isPending }) {
  const [confirmText, setConfirmText] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const confirmed = confirmText === "DELETE";

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      ariaLabel="Delete account confirmation"
      header={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--surface)] flex items-center justify-center border border-[var(--danger)] shrink-0">
            <LuTriangleAlert className="w-5 h-5 text-[var(--danger)]" />
          </div>
          <div>
            <h3 className="g-modal-title">Delete account?</h3>
            <p className="g-modal-sub">This cannot be undone.</p>
          </div>
        </div>
      }
      footer={
        <>
          <Button
            variant="destructive"
            size="medium"
            onClick={onConfirm}
            disabled={isPending || !confirmed}
          >
            {isPending ? "Deleting…" : "Delete my account"}
          </Button>
          <Button
            variant="secondary"
            size="medium"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
        </>
      }
    >
      <p className="g-modal-sub leading-relaxed">
        All your links, analytics, and account data will be permanently removed.
      </p>

      <div className="g-field">
        <label htmlFor="delete-confirm" className="g-flabel">
          Type <span className="text-[var(--danger)]">DELETE</span> to confirm
        </label>
        <input
          ref={inputRef}
          id="delete-confirm"
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="ui-input settings-code"
          placeholder="DELETE"
          aria-describedby="delete-confirmation-hint"
        />
        <p id="delete-confirmation-hint" className="sr-only">
          Type DELETE to confirm account deletion
        </p>
      </div>
    </ModalSheet>
  );
}

function SignOutAllModal({ open, onClose, onConfirm, isPending }) {
  if (!open) return null;

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      ariaLabel="Sign out of all sessions confirmation"
      header={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--surface)] flex items-center justify-center border border-[var(--danger)] shrink-0">
            <LuLogOut className="w-5 h-5 text-[var(--danger)]" />
          </div>
          <div>
            <h3 className="g-modal-title">Sign out everywhere?</h3>
            <p className="g-modal-sub">This signs you out of every device.</p>
          </div>
        </div>
      }
      footer={
        <>
          <Button
            variant="destructive"
            size="medium"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? "Signing out everywhere…" : "Sign out everywhere"}
          </Button>
          <Button
            variant="secondary"
            size="medium"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
        </>
      }
    >
      <p className="g-modal-sub leading-relaxed">
        You&apos;ll be signed out on every device, including this one. You can
        sign back in anytime with your password or Google.
      </p>
    </ModalSheet>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <LuEyeOff className="w-5 h-5" />
  ) : (
    <LuEye className="w-5 h-5" />
  );
}

const Settings = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    name,
    email,
    created_at,
    gender,
    password_changed_at,
    has_password,
    has_google,
  } = useUserInfo();
  const { setUserInfo, removeUserInfo } = useUserActions();
  const { logout, setAccessToken } = useAuthActions();

  const { activeSection, scrollToSection, registerSection } =
    useScrollSpy("profile");
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#developer") scrollToSection("developer");
  }, [hash, scrollToSection]);
  const { preference: themePreference, setTheme } = useTheme();

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(name);
  const [editEmail, setEditEmail] = useState(email);
  const [isEmailEditing, setIsEmailEditing] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailStep, setEmailStep] = useState("input");

  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const updateProfileMutation = useMutation({
    mutationFn: updateUser,
    onSuccess: (res) => {
      const serverName = res?.data?.user?.name ?? editName;
      setUserInfo({
        name: serverName,
        email,
        created_at,
        gender,
        password_changed_at,
        has_password,
        has_google,
      });
      setIsEditingProfile(false);
      setIsEmailEditing(false);
      setEmailStep("input");
      setEmailOtp("");
      toast.success(
        "Profile updated!",
        "Your profile has been updated successfully.",
      );
    },
    onError: (err) => {
      toast.error(
        "Update failed",
        err.response?.data?.message || "Could not update profile.",
      );
    },
  });

  const requestEmailChangeMutation = useMutation({
    mutationFn: requestEmailChange,
    onSuccess: () => {
      setEmailStep("verify");
      toast.info(
        "Verification sent",
        "Please check your new email for a verification code — check your spam folder if you don't see it.",
      );
    },
    onError: (err) => {
      toast.error(
        "Request failed",
        err.response?.data?.message || "Could not request email change.",
      );
    },
  });

  const verifyEmailChangeMutation = useMutation({
    mutationFn: verifyEmailChange,
    onSuccess: (res) => {
      const updatedUser = res?.data?.user;
      setUserInfo({
        name,
        email: updatedUser?.email || editEmail,
        created_at,
        gender,
        password_changed_at,
        has_password,
        has_google,
      });
      setIsEditingProfile(editName.trim() !== name);
      setIsEmailEditing(false);
      setEmailStep("input");
      setEmailOtp("");
      toast.success(
        "Email updated!",
        "Your email has been changed successfully.",
      );
    },
    onError: (err) => {
      toast.error(
        "Verification failed",
        err.response?.data?.message || "Invalid or expired code.",
      );
    },
  });

  const setPasswordMutation = useMutation({
    mutationFn: setPassword,
    onSuccess: (res) => {
      const newToken = res?.data?.accessToken;
      if (newToken) setAccessToken(newToken);
      setIsPasswordFormOpen(false);
      setNewPassword("");
      setConfirmPassword("");
      setUserInfo({
        name,
        email,
        created_at,
        gender,
        password_changed_at: new Date().toISOString(),
        has_password: true,
        has_google,
      });
      toast.success(
        "Password set!",
        "Your password has been created. You can now log in with email and password.",
      );
    },
    onError: (err) => {
      toast.error(
        "Failed to set password",
        err.response?.data?.message || "Could not set password.",
      );
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (res) => {
      const newToken = res?.data?.accessToken;
      if (newToken) setAccessToken(newToken);
      setIsPasswordFormOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setUserInfo({
        name,
        email,
        created_at,
        gender,
        password_changed_at: new Date().toISOString(),
        has_password,
        has_google,
      });
      toast.success(
        "Password changed!",
        "Your password has been updated successfully.",
      );
    },
    onError: (err) => {
      toast.error(
        "Password change failed",
        err.response?.data?.message || "Could not change password.",
      );
    },
  });

  const linkGoogleMutation = useMutation({
    mutationFn: linkGoogleAccount,
    onSuccess: () => {
      setUserInfo({
        name,
        email,
        created_at,
        gender,
        password_changed_at,
        has_password,
        has_google: true,
      });
      toast.success(
        "Google linked!",
        "Your Google account has been linked successfully. You can now sign in with Google.",
      );
    },
    onError: (err) => {
      toast.error(
        "Link failed",
        err.response?.data?.message || "Could not link Google account.",
      );
    },
  });

  const loginWithGoogle = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      linkGoogleMutation.mutate({ token: tokenResponse.access_token });
    },
    onError: () => {
      toast.error("Google Error", "Failed to authenticate with Google.");
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      logout();
      removeUserInfo();
      toast.info(
        "Account deleted",
        "Your account has been permanently deleted.",
      );
      navigate("/");
    },
    onError: (err) => {
      toast.error(
        "Deletion failed",
        err.response?.data?.message || "Could not delete account.",
      );
    },
  });

  const queryClient = useQueryClient();
  const [revokingId, setRevokingId] = useState(null);
  const [showSignOutAll, setShowSignOutAll] = useState(false);

  const {
    data: sessionsData,
    isLoading: sessionsLoading,
    isError: sessionsError,
    isFetching: sessionsFetching,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["SESSIONS"],
    queryFn: getSessions,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });
  const sessions = sessionsData?.data?.sessions ?? [];

  useEffect(() => {
    if (sessionsLoading || sessionsError || !sessionsData) return;
    const list = sessionsData?.data?.sessions ?? [];
    if (list.length === 0 || !list.some((s) => s.is_current)) {
      logout();
      removeUserInfo();
      queryClient.removeQueries({ queryKey: ["REFRESH_TOKEN"] });
      toast.info(
        "Signed out",
        "This session was ended on another device. Please sign in again.",
      );
      navigate("/login");
    }
  }, [
    sessionsData,
    sessionsLoading,
    sessionsError,
    logout,
    removeUserInfo,
    queryClient,
    toast,
    navigate,
  ]);

  const revokeSessionMutation = useMutation({
    mutationFn: ({ id }) => revokeSession(id),
    onMutate: ({ id }) => setRevokingId(id),
    onSuccess: (res) => {
      setRevokingId(null);
      if (res?.data?.ended_current) {
        logout();
        removeUserInfo();
        queryClient.removeQueries({ queryKey: ["REFRESH_TOKEN"] });
        toast.info("Signed out", "You signed out of this session.");
        navigate("/login");
      } else {
        toast.success("Session ended", "That device has been signed out.");
        refetchSessions();
      }
    },
    onError: (err) => {
      setRevokingId(null);
      toast.error(
        "Could not end session",
        err.response?.data?.message || "Please try again.",
      );
    },
  });

  const revokeAllSessionsMutation = useMutation({
    mutationFn: revokeAllSessions,
    onSuccess: () => {
      logout();
      removeUserInfo();
      queryClient.removeQueries({ queryKey: ["REFRESH_TOKEN"] });
      toast.info(
        "Signed out everywhere",
        "You've been signed out of every device.",
      );
      navigate("/login");
    },
    onError: (err) => {
      toast.error(
        "Could not sign out everywhere",
        err.response?.data?.message || "Please try again.",
      );
    },
  });

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      toast.warning("Name required", "Enter at least two characters.");
      return;
    }
    updateProfileMutation.mutate({ name: editName.trim() });
  };

  const handleEmailChangeRequest = (e) => {
    e.preventDefault();
    if (!editEmail.trim()) {
      toast.warning("Email required", "Please enter your new email address.");
      return;
    }
    if (editEmail === email) {
      toast.warning(
        "Same email",
        "New email must be different from current email.",
      );
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(editEmail)) {
      toast.warning("Invalid email", "Please enter a valid email address.");
      return;
    }
    requestEmailChangeMutation.mutate({ newEmail: editEmail });
  };

  const handleEmailVerification = (e) => {
    e.preventDefault();
    if (!emailOtp.trim()) {
      toast.warning("Code required", "Please enter the verification code.");
      return;
    }
    verifyEmailChangeMutation.mutate({ otp: emailOtp });
  };

  const cancelProfileEdit = () => {
    setIsEditingProfile(false);
    setIsEmailEditing(false);
    setEmailStep("input");
    setEmailOtp("");
    setEditName(name);
    setEditEmail(email);
  };

  const handleSetPassword = (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.warning("Incomplete", "Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning("Mismatch", "Passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      toast.warning("Too short", "Password must be at least 8 characters.");
      return;
    }
    setPasswordMutation.mutate({ newPassword });
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.warning("Incomplete", "Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning("Mismatch", "New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      toast.warning("Too short", "New password must be at least 8 characters.");
      return;
    }
    if (currentPassword === newPassword) {
      toast.warning(
        "Same password",
        "New password must be different from current password.",
      );
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const profileBusy =
    updateProfileMutation.isPending ||
    requestEmailChangeMutation.isPending ||
    verifyEmailChangeMutation.isPending;
  const canLoginWithPassword = has_password;
  const canLoginWithGoogle = has_google;
  const memberYear = created_at ? new Date(created_at).getFullYear() : "—";

  const themeOptions = [
    { value: "light", label: "Light" },
    { value: "system", label: "System" },
    { value: "dark", label: "Dark" },
  ];

  return (
    <div className="page">
      <DeleteModal
        key={`delete-${showDeleteConfirm ? "open" : "closed"}`}
        open={showDeleteConfirm}
        onClose={() =>
          !deleteAccountMutation.isPending && setShowDeleteConfirm(false)
        }
        onConfirm={() => deleteAccountMutation.mutate()}
        isPending={deleteAccountMutation.isPending}
      />
      <SignOutAllModal
        key={`signout-${showSignOutAll ? "open" : "closed"}`}
        open={showSignOutAll}
        onClose={() =>
          !revokeAllSessionsMutation.isPending && setShowSignOutAll(false)
        }
        onConfirm={() => revokeAllSessionsMutation.mutate()}
        isPending={revokeAllSessionsMutation.isPending}
      />

      <header className="page-head">
        <div>
          <div className="page-eyebrow">Account</div>
          <h1 className="page-title">Settings</h1>
          <p className="page-desc">
            Manage your profile, sign-in methods, API keys and devices.
          </p>
        </div>
      </header>

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          <span className="side-group" style={{ paddingLeft: 8 }}>
            Sections
          </span>
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              className="side-link"
              aria-current={activeSection === section.id ? "true" : undefined}
              onClick={() => scrollToSection(section.id)}
            >
              <SectionIcon name={section.icon} className="icon w-4 h-4" />
              {section.label}
            </button>
          ))}
        </nav>

        <div className="settings-sections">
          {/* ── Profile ─────────────────────────────────────────────── */}
          <section
            id="profile"
            ref={registerSection("profile")}
            className="panel"
          >
            <div className="panel-head">
              <h2 className="panel-title">Profile</h2>
              <span className="panel-sub">Your name and email address</span>
              {!isEditingProfile && (
                <button
                  type="button"
                  className="ui-btn ui-btn--secondary ui-btn--sm"
                  style={{ marginLeft: "auto" }}
                  onClick={() => {
                    setIsEditingProfile(true);
                    setEditName(name);
                    setEditEmail(email);
                  }}
                >
                  Edit profile
                </button>
              )}
            </div>

            <div className="panel-body">
              {!isEditingProfile ? (
                <div className="profile-block">
                  <Avatar seed={name} className="w-14 h-14 shrink-0" />
                  <div style={{ minWidth: 0 }}>
                    <h3 className="profile-name">{name}</h3>
                    <p className="profile-mail">{email}</p>
                    <div className="profile-meta">
                      <span className="badge badge--plain">
                        Member since {memberYear}
                      </span>
                      {canLoginWithPassword && (
                        <span className="badge" data-tone="active">
                          Email &amp; password
                        </span>
                      )}
                      {canLoginWithGoogle && (
                        <span className="badge" data-tone="info">
                          Google
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  className="g-form settings-form"
                  onSubmit={
                    !isEmailEditing
                      ? handleProfileSave
                      : emailStep === "input"
                        ? handleEmailChangeRequest
                        : handleEmailVerification
                  }
                >
                  {!isEmailEditing ? (
                    <>
                      <div className="ui-field">
                        <label className="ui-label" htmlFor="edit-name">
                          Display name
                        </label>
                        <input
                          id="edit-name"
                          className="ui-input"
                          autoComplete="name"
                          required
                          minLength={2}
                          maxLength={50}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          autoFocus
                          aria-describedby="name-hint"
                        />
                        <p id="name-hint" className="settings-hint">
                          Use 2 to 50 characters.
                        </p>
                      </div>
                      <div className="ui-field">
                        <label className="ui-label" htmlFor="profile-email">
                          Email address
                        </label>
                        <div className="settings-actions">
                          <input
                            className="ui-input"
                            id="profile-email"
                            value={email}
                            readOnly
                          />
                          <Button
                            variant="secondary"
                            disabled={profileBusy}
                            onClick={() => setIsEmailEditing(true)}
                          >
                            Change email
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : emailStep === "input" ? (
                    <div className="ui-field">
                      <label className="ui-label" htmlFor="edit-email">
                        New email address
                      </label>
                      <input
                        id="edit-email"
                        key="email"
                        className="ui-input"
                        type="email"
                        required
                        autoComplete="email"
                        autoFocus
                        value={editEmail}
                        disabled={profileBusy}
                        onChange={(e) => setEditEmail(e.target.value)}
                      />
                      {canLoginWithGoogle && (
                        <p className="inline-note">
                          <LuInfo className="w-4 h-4 shrink-0" />
                          Changing your email leaves Google sign-in unchanged.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="ui-field">
                      <label className="ui-label" htmlFor="email-code">
                        Verification code
                      </label>
                      <input
                        id="email-code"
                        key="otp"
                        required
                        className="ui-input otp-input"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        value={emailOtp}
                        onChange={(e) =>
                          setEmailOtp(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        pattern="[0-9]{6}"
                        aria-describedby="code-hint"
                      />
                      <p className="settings-hint" id="code-hint">
                        Enter the six digits sent to {editEmail}. Check your
                        spam folder if the email hasn’t arrived.
                      </p>
                    </div>
                  )}
                  <div className="settings-actions">
                    <Button type="submit" disabled={profileBusy}>
                      {!isEmailEditing
                        ? profileBusy
                          ? "Saving…"
                          : "Save name"
                        : emailStep === "input"
                          ? profileBusy
                            ? "Sending…"
                            : "Send code"
                          : profileBusy
                            ? "Verifying…"
                            : "Verify email"}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={profileBusy}
                      onClick={() => {
                        if (!isEmailEditing) return cancelProfileEdit();
                        setEmailOtp("");
                        if (emailStep === "verify")
                          return setEmailStep("input");
                        setEditEmail(email);
                        setIsEmailEditing(false);
                      }}
                    >
                      {isEmailEditing ? "Back" : "Cancel"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* ── Sign-in methods ─────────────────────────────────────── */}
          <section
            id="signin"
            ref={registerSection("signin")}
            className="panel"
          >
            <div className="panel-head">
              <h2 className="panel-title">Sign-in methods</h2>
              <span className="panel-sub">How you access this account</span>
            </div>

            <div className="settings-row">
              <span className="settings-row-icon">
                <LuMail className="w-4 h-4" />
              </span>
              <div className="settings-detail">
                <p className="settings-row-title">Email &amp; password</p>
                <p className="settings-row-desc">
                  {canLoginWithPassword
                    ? "Sign in with your email and password."
                    : "Not enabled yet — set one up in Security."}
                </p>
              </div>
              {canLoginWithPassword ? (
                <span className="badge" data-tone="active">
                  Enabled
                </span>
              ) : (
                <span className="badge" data-tone="paused">
                  Not enabled
                </span>
              )}
            </div>

            <div className="settings-row">
              <span className="settings-row-icon">
                <GoogleLogo className="w-4 h-4" />
              </span>
              <div className="settings-detail">
                <p className="settings-row-title">Google account</p>
                <p className="settings-row-desc">
                  {canLoginWithGoogle
                    ? "Your Google account is linked."
                    : "Link Google to sign in without a password."}
                </p>
              </div>
              {canLoginWithGoogle ? (
                <span className="badge" data-tone="active">
                  Linked
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => loginWithGoogle()}
                  disabled={linkGoogleMutation.isPending}
                  className="ui-btn ui-btn--secondary ui-btn--sm"
                >
                  <GoogleLogo className="w-3.5 h-3.5" />
                  {linkGoogleMutation.isPending ? "Linking…" : "Link Google"}
                </button>
              )}
            </div>
          </section>

          {/* ── Appearance ──────────────────────────────────────────── */}
          <section
            id="appearance"
            ref={registerSection("appearance")}
            className="panel"
          >
            <div className="panel-head">
              <h2 className="panel-title">Appearance</h2>
              <span className="panel-sub">Theme for this browser</span>
            </div>
            <div className="settings-row">
              <div className="settings-detail">
                <p className="settings-row-title">Colour theme</p>
                <p className="settings-row-desc">
                  System follows your operating system preference.
                </p>
              </div>
              <div className="segmented" role="group" aria-label="Colour theme">
                {themeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={themePreference === option.value}
                    onClick={() => setTheme(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ── Security ────────────────────────────────────────────── */}
          <section
            id="security"
            ref={registerSection("security")}
            className="panel"
          >
            <div className="panel-head">
              <h2 className="panel-title">Security</h2>
              <span className="panel-sub">Password and access</span>
            </div>

            <div className="settings-row">
              <span className="settings-row-icon">
                <LuShield className="w-4 h-4" />
              </span>
              <div className="settings-detail">
                <p className="settings-row-title">
                  {has_password ? "Password" : "Set a password"}
                </p>
                <p className="settings-row-desc">
                  {has_password
                    ? password_changed_at
                      ? `Last changed ${formatDate(password_changed_at)}`
                      : "Update your password to keep the account secure."
                    : "Create a password to secure your account."}
                </p>
              </div>
              {!isPasswordFormOpen && (
                <button
                  type="button"
                  className="ui-btn ui-btn--secondary ui-btn--sm"
                  onClick={() => {
                    setShowCurrentPassword(false);
                    setShowNewPassword(false);
                    setIsPasswordFormOpen(true);
                  }}
                >
                  {has_password ? "Change" : "Set password"}
                </button>
              )}
            </div>

            {isPasswordFormOpen && (
              <form
                onSubmit={
                  has_password ? handlePasswordChange : handleSetPassword
                }
                className="g-form settings-form settings-password"
              >
                {has_password && (
                  <div className="ui-field">
                    <label className="ui-label" htmlFor="current-password">
                      Current password
                    </label>
                    <div style={{ position: "relative" }}>
                      <input
                        id="current-password"
                        required
                        autoComplete="current-password"
                        type={showCurrentPassword ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="ui-input"
                        style={{ paddingRight: 40 }}
                        placeholder="Enter current password"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowCurrentPassword(!showCurrentPassword)
                        }
                        className="icon-btn"
                        style={{
                          position: "absolute",
                          right: 4,
                          top: "50%",
                          transform: "translateY(-50%)",
                        }}
                        aria-label={
                          showCurrentPassword
                            ? "Hide current password"
                            : "Show current password"
                        }
                      >
                        <EyeIcon open={showCurrentPassword} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="ui-field">
                  <label className="ui-label" htmlFor="new-password">
                    {has_password ? "New password" : "Password"}
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      id="new-password"
                      required
                      autoComplete="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="ui-input"
                      style={{ paddingRight: 40 }}
                      placeholder={
                        has_password ? "Enter new password" : "Enter a password"
                      }
                      autoFocus={!has_password}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="icon-btn"
                      style={{
                        position: "absolute",
                        right: 4,
                        top: "50%",
                        transform: "translateY(-50%)",
                      }}
                      aria-label={
                        showNewPassword
                          ? "Hide new password"
                          : "Show new password"
                      }
                    >
                      <EyeIcon open={showNewPassword} />
                    </button>
                  </div>
                  <PasswordStrength password={newPassword} />
                </div>

                <div className="ui-field">
                  <label className="ui-label" htmlFor="confirm-password">
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    required
                    autoComplete="new-password"
                    type="password"
                    value={confirmPassword}
                    aria-invalid={Boolean(
                      newPassword &&
                      confirmPassword &&
                      newPassword !== confirmPassword,
                    )}
                    aria-describedby={
                      newPassword &&
                      confirmPassword &&
                      newPassword !== confirmPassword
                        ? "password-error"
                        : undefined
                    }
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="ui-input"
                    placeholder="Confirm password"
                  />
                  {newPassword &&
                    confirmPassword &&
                    newPassword !== confirmPassword && (
                      <p id="password-error" className="settings-error">
                        Passwords do not match
                      </p>
                    )}
                </div>

                <div className="settings-actions">
                  <Button
                    type="submit"
                    variant="primary"
                    size="medium"
                    disabled={
                      changePasswordMutation.isPending ||
                      setPasswordMutation.isPending
                    }
                  >
                    {has_password
                      ? changePasswordMutation.isPending
                        ? "Changing…"
                        : "Change password"
                      : setPasswordMutation.isPending
                        ? "Setting…"
                        : "Set password"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="medium"
                    onClick={() => {
                      setIsPasswordFormOpen(false);
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </section>

          {/* ── API keys ────────────────────────────────────────────── */}
          <section
            id="developer"
            ref={registerSection("developer")}
            className="panel"
          >
            <ApiKeysPanel />
          </section>

          {/* ── Sessions ────────────────────────────────────────────── */}
          <section
            id="sessions"
            ref={registerSection("sessions")}
            className="panel"
          >
            <div className="panel-head">
              <h2 className="panel-title">Sessions</h2>
              <span className="panel-sub">
                Devices signed in to this account
              </span>
              {sessions.length > 0 && (
                <button
                  type="button"
                  className="ui-btn ui-btn--secondary ui-btn--sm"
                  style={{ marginLeft: "auto" }}
                  onClick={() => setShowSignOutAll(true)}
                  disabled={revokeAllSessionsMutation.isPending}
                >
                  <LuLogOut className="w-3.5 h-3.5" />
                  Sign out all
                </button>
              )}
            </div>

            {sessionsLoading &&
              [0, 1].map((i) => (
                <div key={i} className="settings-row">
                  <Skeleton width={34} height={34} />
                  <div style={{ flex: 1, display: "grid", gap: 6 }}>
                    <Skeleton width={"35%"} height={11} />
                    <Skeleton width={"55%"} height={10} />
                  </div>
                </div>
              ))}

            {!sessionsLoading && sessionsError && (
              <LoadError
                compact
                title="Could not load sessions"
                busy={sessionsFetching}
                onRetry={refetchSessions}
              />
            )}

            {!sessionsLoading && !sessionsError && sessions.length === 0 && (
              <div className="settings-row">
                <p className="settings-row-desc">
                  Your session has ended. Returning to sign-in…
                </p>
              </div>
            )}

            {!sessionsLoading &&
              sessions.map((s) => (
                <div key={s.session_id} className="settings-row">
                  <span className="settings-row-icon">
                    <DeviceIcon type={s.device_type} className="w-4 h-4" />
                  </span>
                  <div className="settings-detail">
                    <p className="settings-row-title">
                      {sessionDeviceLabel(s)}
                      {s.is_current && (
                        <span
                          className="badge"
                          data-tone="active"
                          style={{ marginLeft: 8 }}
                        >
                          This device
                        </span>
                      )}
                    </p>
                    <p className="settings-row-desc">
                      <LuMapPin className="w-3 h-3" />
                      {sessionLocation(s)}
                    </p>
                    <p className="settings-row-meta">
                      Started {formatDateTime(s.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      revokeSessionMutation.mutate({ id: s.session_id })
                    }
                    disabled={
                      revokeSessionMutation.isPending &&
                      revokingId === s.session_id
                    }
                    className="ui-btn ui-btn--secondary ui-btn--sm"
                  >
                    {revokeSessionMutation.isPending &&
                    revokingId === s.session_id ? (
                      <Spinner size={14} />
                    ) : (
                      <LuLogOut className="w-3.5 h-3.5" />
                    )}
                    {s.is_current ? "Log out" : "Sign out"}
                  </button>
                </div>
              ))}
          </section>

          {/* ── Danger zone ─────────────────────────────────────────── */}
          <section
            id="danger"
            ref={registerSection("danger")}
            className="panel settings-danger"
          >
            <div className="panel-head">
              <h2 className="panel-title">
                <LuTriangleAlert aria-hidden /> Danger zone
              </h2>
              <span className="panel-sub">Irreversible actions</span>
            </div>
            <div className="settings-row">
              <div className="settings-detail">
                <p className="settings-row-title">Delete account</p>
                <p className="settings-row-desc">
                  Permanently remove your account, links and analytics. This
                  cannot be undone.
                </p>
              </div>
              <button
                type="button"
                className="ui-btn ui-btn--danger ui-btn--sm"
                onClick={() => setShowDeleteConfirm(true)}
                aria-label="Delete your account permanently"
              >
                Delete account
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Settings;
