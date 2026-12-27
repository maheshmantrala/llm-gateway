import { Alert, Button, TextField } from '@mui/material';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthShell } from '../../common/AuthShell';
import { getAuthErrorMessage, requestPasswordReset } from '../../services/auth';
import { validateEmail } from '../../utils/authValidation';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = validateEmail(email);
    setError(validationError);
    setApiError('');
    setSuccessMessage('');
    if (validationError) return;

    setIsSubmitting(true);
    try {
      await requestPasswordReset({ email: email.trim() });
      setSuccessMessage('If the email is registered, a password reset link will be sent.');
    } catch (requestError: unknown) {
      setApiError(getAuthErrorMessage(requestError, 'Could not request a password reset. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      description="Enter the email address associated with your account."
      footer={<Link className="font-semibold text-indigo-300 hover:text-indigo-200" to="/login">Back to sign in</Link>}
      title="Reset your password"
      variant="recovery"
    >
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        {successMessage && <Alert severity="success">{successMessage}</Alert>}
        {apiError && <Alert severity="error">{apiError}</Alert>}
        <TextField
          autoComplete="email"
          error={Boolean(error)}
          fullWidth
          helperText={error}
          id="forgot-email"
          label="Email address"
          onChange={(event) => {
            setEmail(event.target.value);
            setError(undefined);
            setApiError('');
            setSuccessMessage('');
          }}
          type="email"
          value={email}
        />
        <Button disabled={isSubmitting} fullWidth size="large" sx={{ borderRadius: '10px', fontWeight: 700, py: 1.35, textTransform: 'none' }} type="submit" variant="contained">
          {isSubmitting ? 'Sending…' : 'Send reset instructions'}
        </Button>
      </form>
    </AuthShell>
  );
}
