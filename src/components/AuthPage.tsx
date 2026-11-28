import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  Calendar,
  Check,
  Eye,
  EyeOff,
  Feather,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { GenderOption, ThemeMode, UserProfile } from '../types';
import { FallingMapleLeaves } from './FallingMapleLeaves';

export type AuthMode = 'login' | 'register';

interface AuthPageProps {
  initialMode?: AuthMode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthSuccess: (payload: { token: string; user: UserProfile }) => void;
  onContinueAsGuest: () => void;
  canReturnToApp?: boolean;
}

const GENDER_OPTIONS: Array<{ value: GenderOption; label: string }> = [
  { value: 'male', label: 'Чоловіча' },
  { value: 'female', label: 'Жіноча' },
  { value: 'other', label: 'Інше' },
];

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  theme,
  onToggleTheme,
  onAuthSuccess,
  onContinueAsGuest,
  canReturnToApp = false,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Login fields (ім'я + пароль)
  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regBirthDate, setRegBirthDate] = useState('');
  const [regGender, setRegGender] = useState<GenderOption | ''>('');
  const [regHandleRaw, setRegHandleRaw] = useState('');

  // Live availability checks
  const [handleAvailable, setHandleAvailable] = useState<boolean | null>(null);
  const [nameAvailable, setNameAvailable] = useState<boolean | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const cleanHandleBody = regHandleRaw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  const formattedHandle = cleanHandleBody ? `@${cleanHandleBody}` : '@username';
  const isHandleFormatValid = /^[a-z0-9_]{3,32}$/.test(cleanHandleBody);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    if (mode !== 'register') return;
    if (!isHandleFormatValid && regName.trim().length < 2) {
      setHandleAvailable(null);
      setNameAvailable(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (isHandleFormatValid) params.set('handle', `@${cleanHandleBody}`);
        if (regName.trim().length >= 2) params.set('name', regName.trim());
        const res = await fetch(`/api/auth/check-availability?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          handleAvailable?: boolean;
          nameAvailable?: boolean;
        };
        if (isHandleFormatValid && typeof data.handleAvailable === 'boolean') {
          setHandleAvailable(data.handleAvailable);
        } else {
          setHandleAvailable(null);
        }
        if (regName.trim().length >= 2 && typeof data.nameAvailable === 'boolean') {
          setNameAvailable(data.nameAvailable);
        } else {
          setNameAvailable(null);
        }
      } catch {
        // ignore aborted or transient availability checks
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [mode, cleanHandleBody, isHandleFormatValid, regName]);

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = loginName.trim();
    if (!trimmedName || !loginPassword) {
      setError('Введіть ім’я та пароль для входу.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        user?: UserProfile;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Не вдалося увійти. Перевірте ім’я та пароль.');
        return;
      }
      onAuthSuccess({ token: data.token, user: data.user });
    } catch {
      setError('Помилка з’єднання із сервером. Спробуйте ще раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = regName.trim();
    const trimmedEmail = regEmail.trim().toLowerCase();

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setError('Вкажіть ім’я від 2 до 60 символів, яке відображатиметься на сайті.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Вкажіть коректну електронну пошту.');
      return;
    }
    if (!isHandleFormatValid) {
      setError(
        'Псевдонім має містити 3–32 символи: латинські літери, цифри або «_» після @.',
      );
      return;
    }
    if (!regBirthDate) {
      setError('Оберіть дату народження.');
      return;
    }
    if (!regGender) {
      setError('Оберіть стать.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Пароль має містити щонайменше 8 символів.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password: regPassword,
          birthDate: regBirthDate,
          gender: regGender,
          handle: `@${cleanHandleBody}`,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        user?: UserProfile;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Не вдалося завершити реєстрацію.');
        return;
      }
      onAuthSuccess({ token: data.token, user: data.user });
    } catch {
      setError('Помилка з’єднання із сервером. Спробуйте ще раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const previewInitial = (regName.trim() || 'Ч').charAt(0).toUpperCase();
  const passwordHasMinLen = regPassword.length >= 8;
  const passwordHasMix =
    /[a-zA-Zа-яА-ЯіІїЇєЄґҐ]/.test(regPassword) && /\d/.test(regPassword);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200 overflow-x-hidden">
      <FallingMapleLeaves theme={theme} />
      {/* Top Minimal Header */}
      <header className="relative z-10 w-full border-b border-[var(--border-hairline)] bg-[var(--bg-card)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1200px] flex items-center justify-between gap-4 px-5 sm:px-8 py-4">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="group flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--tag-bg)] text-[var(--tag-text)] transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
              <Feather className="h-4 w-4" />
            </span>
            <span className="font-serif-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Чорнило
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            {canReturnToApp && (
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
                <span>До бібліотеки</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
              className="group inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-200 group-hover:-rotate-12" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[var(--accent)] transition-transform duration-200 group-hover:rotate-45" />
              )}
              <span className="hidden sm:inline">
                {theme === 'light' ? 'Темна тема' : 'Світла тема'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-[1200px] px-5 sm:px-8 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Showcase Column */}
          <section className="relative overflow-hidden lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-7 sm:p-9 space-y-8">
            <div className="relative z-10 space-y-4">
              <div className="text-xs font-semibold tracking-wider uppercase text-[var(--accent)]">
                Українська літературна спільнота
              </div>
              <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold leading-tight text-[var(--text-primary)] text-balance">
                Простір, де слово знаходить свого читача
              </h1>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Публікуйте поезію, статті та багатороздільні книги, збирайте вподобання і власні колекції.
                Унікальний @псевдонім дозволить читачам легко знайти вас у пошуку.
              </p>
            </div>

            {/* Live Profile Preview Card */}
            <div className="relative z-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-3">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {mode === 'register'
                  ? 'Попередній перегляд вашого профілю'
                  : 'Швидкий пошук авторів за @псевдонімом'}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--tag-bg)] text-lg font-semibold text-[var(--tag-text)]">
                  {mode === 'register'
                    ? previewInitial
                    : (loginName.trim() || 'Ч').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-base font-semibold text-[var(--text-primary)] truncate">
                    {mode === 'register'
                      ? regName.trim() || 'Ваше ім’я на сайті'
                      : loginName.trim() || 'Ім’я читача чи автора'}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {mode === 'register' ? formattedHandle : '@username'} · Читач і автор
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Auth Card */}
          <section className="animate-ui-enter relative overflow-hidden lg:col-span-7 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 sm:p-9 flex flex-col justify-between dark:shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
            <div className="relative z-10">
              {/* Mode Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
                <div>
                  <h2 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)]">
                    {mode === 'login' ? 'Вхід до акаунту' : 'Створення акаунту'}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {mode === 'login'
                      ? 'Введіть ім’я, вказане під час реєстрації, та пароль'
                      : 'Заповніть анкету, щоб публікувати твори й спілкуватися'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Режим авторизації"
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1 self-start sm:self-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => handleSwitchMode('login')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>Вхід</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => handleSwitchMode('register')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'register'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>Реєстрація</span>
                  </button>
                </div>
              </div>

              {/* Error Banner */}
              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/12 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* LOGIN FORM */}
              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-5">
                  <div>
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                    >
                      Ім’я (яке вказувалося під час реєстрації)
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                      <input
                        id="login-name"
                        type="text"
                        autoComplete="username"
                        value={loginName}
                        onChange={(e) => setLoginName(e.target.value)}
                        placeholder="Наприклад: Тарас Коваленко"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                    >
                      Пароль
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Введіть ваш пароль"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Сховати пароль' : 'Показати пароль'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Перевіряємо дані…' : 'Увійти'}
                  </button>

                  <p className="text-center text-xs text-[var(--text-secondary)]">
                    Ще не маєте акаунту?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('register')}
                      className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Зареєструватися
                    </button>
                  </p>
                </form>
              )}

              {/* REGISTRATION FORM */}
              {mode === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Ім'я */}
                    <div>
                      <label
                        htmlFor="reg-name"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        Ім’я (відображатиметься на сайті)
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                        <input
                          id="reg-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Тарас Коваленко"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      {regName.trim().length >= 2 && nameAvailable !== null && (
                        <p
                          className={`mt-1 text-[11px] font-medium ${
                            nameAvailable
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-700 dark:text-red-300'
                          }`}
                        >
                          {nameAvailable
                            ? 'Ім’я вільне для входу'
                            : 'Це ім’я вже використовується'}
                        </p>
                      )}
                    </div>

                    {/* Псевдонім @ */}
                    <div>
                      <label
                        htmlFor="reg-handle"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        Псевдонім (для пошуку користувачів)
                      </label>
                      <div className="relative flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] focus-within:border-[var(--accent)]">
                        <span className="pl-3.5 pr-0.5 text-sm font-semibold text-[var(--accent)] select-none flex items-center">
                          <AtSign className="h-4 w-4" />
                        </span>
                        <input
                          id="reg-handle"
                          type="text"
                          required
                          value={cleanHandleBody}
                          onChange={(e) => setRegHandleRaw(e.target.value)}
                          placeholder="taras_writes"
                          className="w-full bg-transparent py-2.5 pr-3.5 pl-0.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none"
                        />
                      </div>
                      <p
                        className={`mt-1 text-[11px] ${
                          cleanHandleBody.length > 0 && !isHandleFormatValid
                            ? 'text-red-700 dark:text-red-300 font-medium'
                            : handleAvailable === false
                              ? 'text-red-700 dark:text-red-300 font-medium'
                              : handleAvailable === true
                                ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                                : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {cleanHandleBody.length > 0 && !isHandleFormatValid
                          ? '3–32 символи: латинські літери, цифри або _'
                          : handleAvailable === false
                            ? 'Цей @псевдонім уже зайнятий'
                            : handleAvailable === true
                              ? `@${cleanHandleBody} вільний`
                              : 'Латинські літери, цифри або _ (як у Telegram)'}
                      </p>
                    </div>
                  </div>

                  {/* Електронна пошта & Дата народження */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        Електронна пошта
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                        <input
                          id="reg-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="taras@example.com"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-birthdate"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                      >
                        Дата народження
                      </label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                        <input
                          id="reg-birthdate"
                          type="date"
                          required
                          min="1905-01-01"
                          max={todayIso}
                          value={regBirthDate}
                          onChange={(e) => setRegBirthDate(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Стать */}
                  <div>
                    <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                      Стать
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Стать"
                      className="grid grid-cols-3 gap-2"
                    >
                      {GENDER_OPTIONS.map((option) => {
                        const selected = regGender === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setRegGender(option.value)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                              selected
                                ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]/60 hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Пароль */}
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                    >
                      Пароль
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Придумайте надійний пароль"
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? 'Сховати пароль' : 'Показати пароль'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passwordHasMinLen
                            ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                            : ''
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        Щонайменше 8 символів
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          passwordHasMix
                            ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                            : ''
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        Літери та цифри
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Реєструємо профіль…' : 'Зареєструватися'}
                  </button>

                  <p className="text-center text-xs text-[var(--text-secondary)]">
                    Уже маєте акаунт?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('login')}
                      className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Увійти
                    </button>
                  </p>
                </form>
              )}
            </div>

            {/* Guest fallback */}
            <div className="relative z-10 mt-6 pt-5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-secondary)]">
                Хочете спершу почитати твори?
              </span>
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
              >
                {canReturnToApp
                  ? 'Повернутися до читання'
                  : 'Переглянути бібліотеку без входу'}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
