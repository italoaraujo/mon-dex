'use client';

import { type FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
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
    <section className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          {isSignUp
            ? dictionary.auth.signUpTitle
            : dictionary.auth.signInTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isSignUp
            ? dictionary.auth.signUpSubtitle
            : dictionary.auth.signInSubtitle}
        </p>
      </div>

      {team.slotCount > 0 && !team.isAuthenticated ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
          {dictionary.auth.guestMergeHint}
        </p>
      ) : null}

      {serverError ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {isSignUp ? (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300"
            >
              {dictionary.auth.nameLabel}
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              aria-invalid={Boolean(fieldErrors.name)}
              onChange={(event) => setName(event.target.value)}
              placeholder={dictionary.auth.namePlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
            {fieldErrors.name ? (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300"
          >
            {dictionary.auth.emailLabel}
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            aria-invalid={Boolean(fieldErrors.email)}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={dictionary.auth.emailPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />
          {fieldErrors.email ? (
            <p role="alert" className="mt-1 text-xs font-medium text-red-700">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300"
          >
            {dictionary.auth.passwordLabel}
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password}
            aria-invalid={Boolean(fieldErrors.password)}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={dictionary.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />
          {fieldErrors.password ? (
            <p role="alert" className="mt-1 text-xs font-medium text-red-700">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? dictionary.auth.submitting
            : isSignUp
              ? dictionary.auth.submitSignUp
              : dictionary.auth.submitSignIn}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
        {isSignUp
          ? dictionary.auth.switchToSignInPrompt
          : dictionary.auth.switchToSignUpPrompt}{' '}
        <Link
          href={isSignUp ? '/auth/sign-in' : '/auth/sign-up'}
          className="font-semibold text-red-600 underline hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
        >
          {isSignUp
            ? dictionary.auth.switchToSignInLink
            : dictionary.auth.switchToSignUpLink}
        </Link>
      </p>
    </section>
  );
}

export function SignInForm(props: AuthFormProps) {
  return <AuthCardShell mode="sign-in" {...props} />;
}

export function SignUpForm(props: AuthFormProps) {
  return <AuthCardShell mode="sign-up" {...props} />;
}
