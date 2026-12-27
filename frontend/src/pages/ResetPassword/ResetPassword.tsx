import { Alert, Button } from '@mui/material';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../../common/AuthShell';
import { PasswordField } from '../../common/PasswordField';
import { getResetPasswordErrorMessage, resetPassword } from '../../services/auth';
import { validateNewPassword, validatePasswordMatch } from '../../utils/authValidation';

type ResetValues = {
  password: string;
  confirmPassword: string;
};

type ResetErrors = Partial<Record<keyof ResetValues, string>>;

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [values, setValues] = useState<ResetValues>({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<ResetErrors>({});
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !token || successMessage) return;

    const nextErrors: ResetErrors = {
      password: validateNewPassword(values.password),
      confirmPassword: validatePasswordMatch(values.password, values.confirmPassword),
    };
    setErrors(nextErrors);
    setApiError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSubmitting(true);
    try {
      const message = await resetPassword({ token, newPassword: values.password });
      setSuccessMessage(message || 'Password reset successfully. You can now sign in with your new password.');
      setValues({ password: '', confirmPassword: '' });
    } catch (requestError: unknown) {
      setApiError(getResetPasswordErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateValue<Key extends keyof ResetValues>(key: Key, value: ResetValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setApiError('');
  }

  return (
    <AuthShell
      description="Choose a new password for your LLM Gateway account."
      footer={<Link className="font-semibold text-indigo-300 hover:text-indigo-200" to="/login">Back to sign in</Link>}
      title="Set a new password"
      variant="recovery"
    >
      {!token ? (
        <div className="space-y-5">
          <Alert severity="error">This password reset link is missing its token. Request a new reset link to continue.</Alert>
          <Button component={Link} fullWidth size="large" sx={{ borderRadius: '10px', fontWeight: 700, py: 1.35, textTransform: 'none' }} to="/forgot-password" variant="contained">
            Request a new reset link
          </Button>
        </div>
      ) : (
        <form className="space-y-5" noValidate onSubmit={handleSubmit}>
          {successMessage && (
            <Alert severity="success">
              {successMessage} <Link className="font-semibold underline" to="/login">Sign in</Link>.
            </Alert>
          )}
          {apiError && <Alert severity="error">{apiError}</Alert>}
          <PasswordField
            autoComplete="new-password"
            error={Boolean(errors.password)}
            helperText={errors.password}
            id="reset-password"
            label="New password"
            onChange={(password) => updateValue('password', password)}
            value={values.password}
          />
          <PasswordField
            autoComplete="new-password"
            error={Boolean(errors.confirmPassword)}
            helperText={errors.confirmPassword}
            id="reset-confirm-password"
            label="Confirm new password"
            onChange={(password) => updateValue('confirmPassword', password)}
            value={values.confirmPassword}
          />
          <Button disabled={isSubmitting || Boolean(successMessage)} fullWidth size="large" sx={{ borderRadius: '10px', fontWeight: 700, py: 1.35, textTransform: 'none' }} type="submit" variant="contained">
            {isSubmitting ? 'Updating password…' : 'Update password'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
