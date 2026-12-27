import { Alert, Button, CircularProgress, TextField } from '@mui/material';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../common/AuthShell';
import { PasswordField } from '../../common/PasswordField';
import { useAuth } from '../../contexts/AuthContext';
import { getAuthErrorMessage, login } from '../../services/auth';
import { validateEmail, validateRequiredPassword } from '../../utils/authValidation';
import { getAuthRedirectTarget } from '../../utils/routeRedirect';

type LoginValues = {
  email: string;
  password: string;
};

type LoginErrors = Partial<Record<keyof LoginValues, string>>;

export function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const signedOut = Boolean(location.state && typeof location.state === 'object' && 'signedOut' in location.state && location.state.signedOut === true);
  const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors: LoginErrors = {
      email: validateEmail(values.email),
      password: validateRequiredPassword(values.password),
    };
    setErrors(nextErrors);
    setApiError('');

    if (nextErrors.email || nextErrors.password) return;

    setIsSubmitting(true);
    try {
      const session = await login(values);
      signIn(session);
      navigate(getAuthRedirectTarget(location.state), { replace: true });
    } catch (error: unknown) {
      setApiError(getAuthErrorMessage(error, 'Sign in failed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      description="Sign in to manage your LLM Gateway workspace."
      title="Welcome back"
      variant="login"
    >
      <form aria-busy={isSubmitting} className="space-y-5" noValidate onSubmit={handleSubmit}>
        {signedOut && <Alert severity="success">You've been signed out successfully.</Alert>}
        {apiError && <Alert role="alert" severity="error">{apiError}</Alert>}
        <TextField
          autoComplete="email"
          error={Boolean(errors.email)}
          fullWidth
          helperText={errors.email}
          id="login-email"
          label="Email address"
          onChange={(event) => {
            setValues((current) => ({ ...current, email: event.target.value }));
            setErrors((current) => ({ ...current, email: undefined }));
            setApiError('');
          }}
          type="email"
          value={values.email}
        />
        <div>
          <div className="mb-2 flex items-center justify-end">
            <Link className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300" to="/forgot-password">Forgot password?</Link>
          </div>
          <PasswordField
            autoComplete="current-password"
            error={Boolean(errors.password)}
            helperText={errors.password}
            id="login-password"
            label="Password"
            onChange={(password) => {
              setValues((current) => ({ ...current, password }));
              setErrors((current) => ({ ...current, password: undefined }));
              setApiError('');
            }}
            value={values.password}
          />
        </div>
        <Button disabled={isSubmitting} fullWidth size="large" startIcon={isSubmitting ? <CircularProgress color="inherit" size={16} /> : undefined} sx={{ borderRadius: '10px', fontWeight: 700, py: 1.35, textTransform: 'none', transition: 'transform 160ms ease, box-shadow 160ms ease', '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 8px 22px rgba(99,102,241,.2)' }, '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } } }} type="submit" variant="contained">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  );
}
