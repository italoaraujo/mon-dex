'use client';

import { type FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { ComingSoonModal } from '../../../components/layout/coming-soon-modal';
import type { AppDictionary } from '../../../i18n/dictionaries/types';
import {
  AuthClientError,
  type AuthClientPort,
  type AuthErrorCode,
  browserAuthClient,
} from '../../../lib/api/auth-client';
import { useTeamContext } from '../../team/team-context';

interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

const EmailSchema = z.string().trim().email();
const PasswordSchema = z.string().min(8);
const NameSchema = z.string().trim().min(2);

function mapServerErrorMessage(
  error: unknown,
  dictionary: AppDictionary,
): string {
  const code: AuthErrorCode =
    error instanceof AuthClientError ? error.code : 'AUTH_UNAVAILABLE';

  switch (code) {
    case 'AUTH_INVALID_CREDENTIALS':
      return dictionary.auth.invalidCredentials;
    case 'AUTH_EMAIL_EXISTS':
      return dictionary.auth.emailAlreadyExists;
    case 'AUTH_RATE_LIMITED':
      return dictionary.auth.tooManyAttempts;
    default:
      return dictionary.auth.genericAuthError;
  }
}

export interface AuthFormProps {
  dictionary: AppDictionary;
  authApi?: AuthClientPort;
}

function AuthCardShell({
  mode,
  dictionary,
  authApi = browserAuthClient,
}: AuthFormProps & { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter();
  const team = useTeamContext();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUp = mode === 'sign-up';

  const validateFields = (): AuthFieldErrors => {
    const errors: AuthFieldErrors = {};

    if (isSignUp && !NameSchema.safeParse(name).success) {
      errors.name = dictionary.auth.nameRequired;
    }
    if (!EmailSchema.safeParse(email).success) {
      errors.email = dictionary.auth.invalidEmail;
    }
    if (!PasswordSchema.safeParse(password).success) {
      errors.password = dictionary.auth.passwordTooShort;
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const user = isSignUp
        ? await authApi.signUpWithEmail({
            name: name.trim(),
            email: normalizedEmail,
            password,
          })
        : await authApi.signInWithEmail({
            email: normalizedEmail,
            password,
          });

      await team.notifyAuthenticated(user);
      router.push('/team');
      router.refresh();
    } catch (error) {
      setServerError(mapServerErrorMessage(error, dictionary));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-sm flex-col items-center justify-between py-4">
        <div className="w-full space-y-5">
          <div className="text-center">
            <div className="relative flex items-center justify-center">
              <Link
                href="/"
                aria-label={dictionary.detail.backToCatalog}
                className="absolute left-0 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700/80 bg-[#121826] text-slate-200 transition hover:border-cyan-400 hover:text-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  className="h-4 w-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m15 18-6-6 6-6"
                  />
                </svg>
              </Link>

              <Link
                href="/"
                className="inline-flex items-center gap-2.5 text-2xl font-extrabold uppercase tracking-wider text-white"
              >
                <span
                  aria-hidden="true"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-cyan-400 bg-gradient-to-b from-rose-500 via-rose-500 to-slate-900 shadow-[0_0_16px_rgba(34,211,238,0.5)]"
                >
                  <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-cyan-300/90" />
                  <span className="relative h-2.5 w-2.5 rounded-full border-2 border-cyan-300 bg-[#0b0f17]" />
                </span>
                <span>MONDEX</span>
              </Link>
            </div>

            <h1 className="mt-4 text-base font-extrabold uppercase tracking-wider text-white">
              {isSignUp
                ? dictionary.auth.signUpTitle
                : dictionary.auth.welcomeHeading}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {isSignUp
                ? dictionary.auth.signUpSubtitle
                : dictionary.auth.signInSubtitle}
            </p>
            {isSignUp ? (
              <p className="mt-1 text-[11px] text-cyan-300">
                {dictionary.auth.guestMergeHint}
              </p>
            ) : null}
          </div>

          <section className="rounded-2xl bg-gradient-to-br from-cyan-400 via-sky-500/40 to-rose-500 p-[1.5px] shadow-[0_0_28px_rgba(34,211,238,0.16)]">
            <div className="rounded-[15px] bg-[#141a28]/95 p-5 backdrop-blur-md">
              <h2 className="text-base font-bold text-white">
                {isSignUp
                  ? dictionary.auth.signUpCardTitle
                  : dictionary.auth.cardTitle}
              </h2>

              {serverError ? (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-rose-500/50 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  {serverError}
                </div>
              ) : null}

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-4 space-y-3.5"
              >
                {isSignUp ? (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-xs font-medium text-slate-300"
                    >
                      {dictionary.auth.nameLabel}
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder={dictionary.auth.namePlaceholder}
                      className="w-full rounded-xl border border-slate-600/70 bg-[#1a2234] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400"
                    />
                    {fieldErrors.name ? (
                      <p
                        role="alert"
                        className="mt-1 text-[11px] font-medium text-rose-400"
                      >
                        {fieldErrors.name}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    {dictionary.auth.emailLabel}
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-4 w-4"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path strokeLinecap="round" d="m3 7 9 6 9-6" />
                      </svg>
                    </span>
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder={dictionary.auth.emailPlaceholder}
                      className="w-full rounded-xl border border-slate-600/70 bg-[#1a2234] py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400"
                    />
                  </div>
                  {fieldErrors.email ? (
                    <p
                      role="alert"
                      className="mt-1 text-[11px] font-medium text-rose-400"
                    >
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    {dictionary.auth.passwordLabel}
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-4 w-4"
                      >
                        <rect x="4" y="11" width="16" height="9" rx="2" />
                        <path
                          strokeLinecap="round"
                          d="M8 11V7a4 4 0 1 1 8 0v4"
                        />
                      </svg>
                    </span>
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        isSignUp ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={dictionary.auth.passwordPlaceholder}
                      className="w-full rounded-xl border border-slate-600/70 bg-[#1a2234] py-2.5 pl-9 pr-10 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? dictionary.auth.hidePassword
                          : dictionary.auth.showPassword
                      }
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-white"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-4 w-4"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
                        />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>
                  </div>
                  {fieldErrors.password ? (
                    <p
                      role="alert"
                      className="mt-1 text-[11px] font-medium text-rose-400"
                    >
                      {fieldErrors.password}
                    </p>
                  ) : null}
                </div>

                {!isSignUp ? (
                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-[#1a2234] text-cyan-400 focus:ring-cyan-400"
                      />
                      <span>{dictionary.auth.rememberMe}</span>
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setComingSoonFeature(dictionary.auth.forgotPassword)
                      }
                      className="font-semibold text-cyan-300 transition hover:text-cyan-200"
                    >
                      {dictionary.auth.forgotPassword}
                    </button>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="relative flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 via-sky-500 to-rose-500 px-4 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>
                    {isSubmitting
                      ? dictionary.auth.submitting
                      : isSignUp
                        ? dictionary.auth.submitSignUp
                        : dictionary.auth.submitSignIn}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute right-3.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/80"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                </button>
              </form>
            </div>
          </section>

          {!isSignUp ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="h-px flex-1 bg-slate-800" />
                <span>{dictionary.auth.orContinueWith}</span>
                <span className="h-px flex-1 bg-slate-800" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setComingSoonFeature(dictionary.auth.socialTrainerClub)
                  }
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121826] px-2 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-cyan-400/60"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0"
                  >
                    <circle cx="12" cy="12" r="10" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.5" />
                    <path d="M2.5 12a9.5 9.5 0 0 1 19 0Z" fill="#ef4444" />
                    <path d="M2.5 12h19" stroke="#0f172a" strokeWidth="2.2" />
                    <circle cx="12" cy="12" r="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
                  </svg>
                  <span className="truncate">
                    {dictionary.auth.socialTrainerClub}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setComingSoonFeature(dictionary.auth.socialGoogle)
                  }
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121826] px-2 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-cyan-400/60"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0"
                  >
                    <path
                      fill="#4285F4"
                      d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.8 19.8 8.1 22 12 22Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M6.4 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3.1C2.4 9 2 10.5 2 12s.4 3 1.1 4.4l3.3-2.6Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 6.1c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 3.1 14.7 2 12 2 8.1 2 4.8 4.2 3.1 7.6l3.3 2.6c.8-2.3 3-4.1 5.6-4.1Z"
                    />
                  </svg>
                  <span>{dictionary.auth.socialGoogle}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setComingSoonFeature(dictionary.auth.socialApple)
                  }
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121826] px-2 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-cyan-400/60"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-4 w-4 shrink-0 text-white"
                  >
                    <path d="M16.4 12.7c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.6-.4 6.4 1 8.5.7 1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7 1.3 0 1.6.7 2.7.6 1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3-.1 0-2.2-.8-2.2-3.5ZM14.3 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z" />
                  </svg>
                  <span>{dictionary.auth.socialApple}</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="mt-6 space-y-2 text-center">
          <p className="text-xs text-slate-300">
            {isSignUp
              ? dictionary.auth.switchToSignInPrompt
              : dictionary.auth.switchToSignUpPrompt}{' '}
            <Link
              href={isSignUp ? '/auth/sign-in' : '/auth/sign-up'}
              className="font-semibold text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
            >
              {isSignUp
                ? dictionary.auth.switchToSignInLink
                : dictionary.auth.switchToSignUpLink}
            </Link>
          </p>

          <p className="text-[10px] text-slate-500">
            {dictionary.auth.legalNotice}
          </p>
        </footer>
      </div>

      <ComingSoonModal
        open={comingSoonFeature !== null}
        onClose={() => setComingSoonFeature(null)}
        dictionary={dictionary}
        featureName={comingSoonFeature ?? undefined}
      />
    </>
  );
}

export function SignInForm(props: AuthFormProps) {
  return <AuthCardShell mode="sign-in" {...props} />;
}

export function SignUpForm(props: AuthFormProps) {
  return <AuthCardShell mode="sign-up" {...props} />;
}
