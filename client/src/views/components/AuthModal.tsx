import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import {
  LANGUAGE_LABELS,
  type LanguageCode,
  type UserSession,
} from '../../models/nsangizaModels';
import {
  DEFAULT_RWANDA_DISTRICT,
  RWANDA_DISTRICTS_BY_PROVINCE,
} from '../../models/rwandaLocations';
import { apiClient } from '../../services/apiClient';
import {
  validateEmailAddress,
  validateLoginIdentifier,
  validateRegistrationInput,
} from '../../viewmodels/filters';
import { NsangizaLogo } from './NsangizaLogo';

const INPUT_CLASS =
  'mt-1.5 h-[44px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[14px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15';

export function AuthModal({
  initialMode = 'login',
  variant = 'standard',
  superAdminRegistrationOpen = true,
  onClose,
  onAuthenticated,
  onOpenLegalPage,
}: {
  initialMode?: 'login' | 'register';
  variant?: 'standard' | 'superadmin';
  superAdminRegistrationOpen?: boolean;
  onClose: () => void;
  onAuthenticated: (session: UserSession, isNewRegistration: boolean) => void;
  onOpenLegalPage?: (page: 'privacy' | 'terms') => void;
}) {
  const isSuperAdminEntry = variant === 'superadmin';
  const canRegisterSuperAdmin = !isSuperAdminEntry || superAdminRegistrationOpen;
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration state
  const [role, setRole] = useState<'USER' | 'PROFESSIONAL'>('USER');
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phone, setPhone] = useState('+250');
  const [district, setDistrict] = useState<string>(DEFAULT_RWANDA_DISTRICT);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('en');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    setMode(
      initialMode === 'register' && variant === 'superadmin' && !superAdminRegistrationOpen
        ? 'login'
        : initialMode
    );
    setServerError(null);
    setFieldErrors({});
  }, [initialMode, variant, superAdminRegistrationOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errors: Record<string, string> = {};
    const identifierErr = isSuperAdminEntry
      ? validateEmailAddress(loginEmail)
      : validateLoginIdentifier(loginEmail);
    if (identifierErr) errors.loginEmail = identifierErr;
    if (!loginPassword) errors.loginPassword = 'Enter your password.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = isSuperAdminEntry
        ? await apiClient.superAdminLogin(loginEmail, loginPassword)
        : await apiClient.login(loginEmail, loginPassword);
      onAuthenticated(user, false);
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : isSuperAdminEntry
            ? 'Unable to sign in as Super Admin right now.'
            : 'Unable to sign in right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (isSuperAdminEntry) {
      const errors: Record<string, string> = {};
      if (fullName.trim().length < 2) errors.fullName = 'Enter your full name.';
      const emailErr = validateEmailAddress(regEmail);
      if (emailErr) errors.email = emailErr;
      if (regPassword.length < 8) {
        errors.password = 'Use at least 8 characters.';
      } else if (!/[A-Za-z]/.test(regPassword) || !/\d/.test(regPassword)) {
        errors.password = 'Include at least one letter and one number.';
      }
      if (confirmPassword !== regPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setSubmitting(true);
      try {
        const user = await apiClient.superAdminRegister({
          fullName,
          email: regEmail,
          password: regPassword,
        });
        onAuthenticated(user, true);
      } catch (err) {
        setServerError(
          err instanceof Error ? err.message : 'Unable to register the Super Admin account.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const errors = validateRegistrationInput({
      fullName,
      email: regEmail,
      phone,
      city: district,
      password: regPassword,
      confirmPassword,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await apiClient.register({
        fullName,
        email: regEmail,
        phone,
        city: district,
        preferredLanguage,
        password: regPassword,
        role,
      });
      onAuthenticated(user, true);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to create your account right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    if (next === 'register' && !canRegisterSuperAdmin) return;
    setMode(next);
    setServerError(null);
    setFieldErrors({});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        isSuperAdminEntry
          ? mode === 'login'
            ? 'Super Admin sign in'
            : 'Register a Super Admin account'
          : mode === 'login'
            ? 'Sign in to Nsangiza Hub'
            : 'Create your Nsangiza Hub account'
      }
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0d210b]/55 p-4 backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-panel relative max-h-[92vh] w-full overflow-y-auto rounded-[20px] bg-white shadow-[0_24px_70px_rgba(13,33,11,0.26)] ${
          mode === 'register' ? 'max-w-[560px]' : 'max-w-[430px]'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#f0f7ef] text-[#173812] transition-colors hover:bg-[#e1f2df]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="px-6 py-6 sm:px-8 sm:py-6">
          {/* Minimal Header */}
          <div className="flex flex-col items-center text-center">
            <NsangizaLogo markOnly size={38} />
            <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-[#0d210b]">
              {isSuperAdminEntry
                ? mode === 'login'
                  ? 'Super Admin sign in'
                  : 'Super Admin registration'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#556b53]">
              {isSuperAdminEntry
                ? mode === 'login'
                  ? 'Reserved for the Nsangiza Hub Super Administrator'
                  : 'Create a platform Super Administrator account'
                : mode === 'login'
                  ? 'Welcome back to Nsangiza Hub'
                  : 'Join Nsangiza Hub in Rwanda'}
            </p>
            {isSuperAdminEntry && (
              <span className="mt-2 inline-flex items-center rounded-full bg-[#173812] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                Admin · Super Admin only
              </span>
            )}
          </div>

          {/* Segmented Tab Switch */}
          <div
            role="tablist"
            aria-label="Account mode"
            className="mt-4 grid grid-cols-2 rounded-[10px] bg-[#eff6ee] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`h-[38px] cursor-pointer rounded-[8px] text-[13.5px] font-medium transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#173812] shadow-sm'
                  : 'text-[#556b53] hover:text-[#173812]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              disabled={!canRegisterSuperAdmin}
              title={
                !canRegisterSuperAdmin
                  ? 'Super Admin registration is currently disabled.'
                  : undefined
              }
              onClick={() => switchMode('register')}
              className={`h-[38px] rounded-[8px] text-[13.5px] font-medium transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#173812] shadow-sm'
                  : 'text-[#556b53] hover:text-[#173812]'
              } ${
                canRegisterSuperAdmin ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'
              }`}
            >
              Register
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="auth-login-email"
                  className="block text-[13px] font-medium text-[#173812]"
                >
                  {isSuperAdminEntry ? 'Email' : 'Email or username'}
                </label>
                <input
                  id="auth-login-email"
                  type={isSuperAdminEntry ? 'email' : 'text'}
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, loginEmail: '' }));
                    setServerError(null);
                  }}
                  placeholder={isSuperAdminEntry ? 'you@example.rw' : 'Email or username'}
                  className={INPUT_CLASS}
                />
                {fieldErrors.loginEmail && (
                  <p className="mt-1 text-[12px] text-[#a93226]">
                    {fieldErrors.loginEmail}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-login-password"
                  className="block text-[13px] font-medium text-[#173812]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, loginPassword: '' }));
                      setServerError(null);
                    }}
                    placeholder="Enter your password"
                    className={`${INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-[calc(50%+3px)] -translate-y-1/2 cursor-pointer p-1 text-[#556b53] hover:text-[#173812]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.loginPassword && (
                  <p className="mt-1 text-[12px] text-[#a93226]">
                    {fieldErrors.loginPassword}
                  </p>
                )}
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
                >
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#5db14d] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#4ea03f] disabled:opacity-65"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting
                  ? 'Signing in…'
                  : isSuperAdminEntry
                    ? 'Super Admin Sign In'
                    : 'Sign In'}
              </button>

              {isSuperAdminEntry && !superAdminRegistrationOpen ? (
                <p className="rounded-[10px] border border-[#dcebdd] bg-[#f4fbf3] px-3.5 py-2.5 text-center text-[12.5px] leading-[1.5] text-[#3a4f38]">
                  Super Admin registration is currently disabled. Ask an existing Super Admin
                  to create your account from the Admin Console.
                </p>
              ) : (
                <p className="text-center text-[13px] text-[#556b53]">
                  {isSuperAdminEntry ? 'First-time platform setup?' : 'New to Nsangiza Hub?'}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="cursor-pointer font-semibold text-[#173812] hover:text-[#5db14d]"
                  >
                    {isSuperAdminEntry ? 'Register Super Admin' : 'Create account'}
                  </button>
                </p>
              )}

              {!isSuperAdminEntry && (
                <p className="text-center text-[12px] leading-[1.5] text-[#556b53]">
                  One secure sign-in for members, professionals, supervisors, and staff.
                  Your role and workspace are determined by your account.
                </p>
              )}
            </form>
          ) : isSuperAdminEntry ? (
            <form onSubmit={handleRegister} noValidate className="mt-4 space-y-3">
              <p className="rounded-[8px] border border-[#dcebdd] bg-[#f4fbf3] px-3.5 py-2.5 text-[12px] leading-[1.5] text-[#3a4f38]">
                Super Admin registration is currently open. An existing Super Admin can close
                or reopen it from the Admin Console → Users.
              </p>
              <div>
                <label
                  htmlFor="sa-fullname"
                  className="block text-[12.5px] font-medium text-[#173812]"
                >
                  Full name
                </label>
                <input
                  id="sa-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFieldErrors((p) => ({ ...p, fullName: '' }));
                    setServerError(null);
                  }}
                  placeholder="Super Administrator"
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-[11.5px] text-[#a93226]">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sa-email"
                  className="block text-[12.5px] font-medium text-[#173812]"
                >
                  Super Admin email
                </label>
                <input
                  id="sa-email"
                  type="email"
                  autoComplete="email"
                  value={regEmail}
                  onChange={(e) => {
                    setRegEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, email: '' }));
                    setServerError(null);
                  }}
                  placeholder="admin@nsangizahub.rw"
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-[11.5px] text-[#a93226]">{fieldErrors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sa-password"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Password
                  </label>
                  <input
                    id="sa-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, password: '' }));
                      setServerError(null);
                    }}
                    placeholder="8+ characters with a number"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.password && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">{fieldErrors.password}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sa-confirm"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Confirm password
                  </label>
                  <input
                    id="sa-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                      setServerError(null);
                    }}
                    placeholder="Repeat password"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.confirmPassword && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12.5px] text-rose-800"
                >
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#173812] text-[14px] font-semibold text-white transition-colors hover:bg-[#102a0c] disabled:opacity-65"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? 'Creating Super Admin…' : 'Register Super Admin'}
              </button>

              <p className="text-center text-[12.5px] text-[#556b53]">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="cursor-pointer font-semibold text-[#173812] hover:text-[#5db14d]"
                >
                  Super Admin sign in
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} noValidate className="mt-4 space-y-3">
              {/* Simple Account Type Toggle + Language */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <p className="text-[12.5px] font-medium text-[#173812]">Account type</p>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('USER')}
                      className={`h-[40px] cursor-pointer rounded-[10px] border text-[13px] font-medium transition-colors ${
                        role === 'USER'
                          ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]'
                          : 'border-[#d6e5d5] bg-white text-[#556b53] hover:border-[#b5dbb2]'
                      }`}
                    >
                      Member
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('PROFESSIONAL')}
                      className={`h-[40px] cursor-pointer rounded-[10px] border text-[13px] font-medium transition-colors ${
                        role === 'PROFESSIONAL'
                          ? 'border-[#5db14d] bg-[#e8f8e8] text-[#173812]'
                          : 'border-[#d6e5d5] bg-white text-[#556b53] hover:border-[#b5dbb2]'
                      }`}
                    >
                      Professional
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="reg-lang"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Language
                  </label>
                  <select
                    id="reg-lang"
                    value={preferredLanguage}
                    onChange={(e) =>
                      setPreferredLanguage(e.target.value as LanguageCode)
                    }
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3 text-[13.5px] text-[#0d210b] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  >
                    {(['en', 'rw', 'fr'] as LanguageCode[]).map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Full name
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setFieldErrors((p) => ({ ...p, fullName: '' }));
                    }}
                    placeholder="Keza Marie"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      setFieldErrors((p) => ({ ...p, email: '' }));
                    }}
                    placeholder="you@example.rw"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Phone
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFieldErrors((p) => ({ ...p, phone: '' }));
                    }}
                    placeholder="+250788000000"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">
                      Use +250788000000.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-district"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    District
                  </label>
                  <select
                    id="reg-district"
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setFieldErrors((p) => ({ ...p, city: '' }));
                    }}
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3 text-[13.5px] text-[#0d210b] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  >
                    {RWANDA_DISTRICTS_BY_PROVINCE.map((group) => (
                      <optgroup key={group.province} label={group.province}>
                        {group.districts.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => {
                        setRegPassword(e.target.value);
                        setFieldErrors((p) => ({ ...p, password: '' }));
                      }}
                      placeholder="8+ characters"
                      className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white pl-3.5 pr-10 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-[calc(50%+2px)] -translate-y-1/2 cursor-pointer p-1 text-[#556b53]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-[12.5px] font-medium text-[#173812]"
                  >
                    Confirm password
                  </label>
                  <input
                    id="reg-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                    }}
                    placeholder="Repeat password"
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#d6e5d5] bg-white px-3.5 text-[13.5px] text-[#0d210b] placeholder:text-[#7f947e] transition-colors focus:border-[#5db14d] focus:outline-none focus:ring-2 focus:ring-[#5db14d]/15"
                  />
                  {fieldErrors.confirmPassword && (
                    <p className="mt-1 text-[11.5px] text-[#a93226]">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12.5px] text-rose-800"
                >
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#173812] text-[14px] font-semibold text-white transition-colors hover:bg-[#102a0c] disabled:opacity-65"
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {submitting ? 'Creating account…' : 'Create Account'}
              </button>

              {onOpenLegalPage && (
                <p className="text-center text-[11.5px] leading-[1.5] text-[#556b53]">
                  By creating an account, you agree to our{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage('terms')}
                    className="cursor-pointer font-medium text-[#173812] underline decoration-[#5db14d] underline-offset-2 hover:text-[#5db14d]"
                  >
                    Terms &amp; Conditions
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage('privacy')}
                    className="cursor-pointer font-medium text-[#173812] underline decoration-[#5db14d] underline-offset-2 hover:text-[#5db14d]"
                  >
                    Privacy Policy
                  </button>
                  .
                </p>
              )}

              <p className="text-center text-[12.5px] text-[#556b53]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="cursor-pointer font-semibold text-[#173812] hover:text-[#5db14d]"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
