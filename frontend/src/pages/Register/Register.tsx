import { Alert, Button, CircularProgress, LinearProgress, TextField } from '@mui/material';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthShell } from '../../common/AuthShell';
import { PasswordField } from '../../common/PasswordField';
import { getAuthErrorMessage, register } from '../../services/auth';
import { validateEmail, validateNewPassword, validatePasswordMatch } from '../../utils/authValidation';

type RegisterValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type RegisterErrors = Partial<Record<keyof RegisterValues, string>>;

export function Register() {
  const [values, setValues] = useState<RegisterValues>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors: RegisterErrors = {
      fullName: values.fullName.trim() ? undefined : 'Full name is required.',
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
      confirmPassword: validatePasswordMatch(values.password, values.confirmPassword),
    };
    setErrors(nextErrors);
    setApiError('');
    setRegistered(false);

    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSubmitting(true);
    try {
      await register({
        name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      setRegistered(true);
      setValues({ fullName: '', email: '', password: '', confirmPassword: '' });
    } catch (error: unknown) {
      setApiError(getAuthErrorMessage(error, 'Registration failed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateValue<Key extends keyof RegisterValues>(key: Key, value: RegisterValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setApiError('');
    setRegistered(false);
  }

  return (
    <AuthShell
      description="Create an account to access your LLM Gateway workspace."
      title="Create your account"
      variant="register"
    >
      <form aria-busy={isSubmitting} className="space-y-3" noValidate onSubmit={handleSubmit}>
        {registered && (
          <Alert severity="success">
            Your account was created. <Link className="font-semibold underline" to="/login">Sign in</Link> to continue.
          </Alert>
        )}
        {apiError && <Alert role="alert" severity="error">{apiError}</Alert>}
        <TextField
          autoComplete="name"
          error={Boolean(errors.fullName)}
          fullWidth
          helperText={errors.fullName}
          id="register-name"
          label="Full name"
          onChange={(event) => updateValue('fullName', event.target.value)}
          value={values.fullName}
        />
        <TextField
          autoComplete="email"
          error={Boolean(errors.email)}
          fullWidth
          helperText={errors.email}
          id="register-email"
          label="Email address"
          onChange={(event) => updateValue('email', event.target.value)}
          type="email"
          value={values.email}
        />
        <div className="space-y-1.5">
          <PasswordField
            autoComplete="new-password"
            error={Boolean(errors.password)}
            helperText={errors.password}
            id="register-password"
            label="Password"
            onChange={(password) => updateValue('password', password)}
            value={values.password}
          />
          <div aria-live="polite" className="px-1">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
              <span className="text-slate-500">Password requirement</span>
              <span className={values.password.length >= 8 ? 'font-semibold text-emerald-300' : 'text-slate-500'}>{values.password.length >= 8 ? 'Minimum met' : 'At least 8 characters'}</span>
            </div>
            <LinearProgress aria-label="Password minimum length" color={values.password.length >= 8 ? 'success' : 'primary'} sx={{ height: 3, borderRadius: 999, backgroundColor: '#273449', opacity: values.password ? 1 : 0.55 }} value={values.password.length >= 8 ? 100 : values.password ? Math.min(90, (values.password.length / 8) * 100) : 0} variant="determinate" />
          </div>
        </div>
        <PasswordField
          autoComplete="new-password"
          error={Boolean(errors.confirmPassword)}
          helperText={errors.confirmPassword}
          id="register-confirm-password"
          label="Confirm password"
          onChange={(password) => updateValue('confirmPassword', password)}
          value={values.confirmPassword}
        />
        <Button disabled={isSubmitting} fullWidth size="large" startIcon={isSubmitting ? <CircularProgress color="inherit" size={16} /> : undefined} sx={{ borderRadius: '10px', fontWeight: 700, mt: 0.5, py: 1.2, textTransform: 'none', transition: 'transform 160ms ease, box-shadow 160ms ease', '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 8px 22px rgba(99,102,241,.2)' }, '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } } }} type="submit" variant="contained">
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
