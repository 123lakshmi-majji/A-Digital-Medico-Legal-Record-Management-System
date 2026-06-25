const codeMessages = {
  identity_provider_mismatch: {
    google: 'This email was registered with Google. Please continue with Google sign-in.',
    local: 'This email was registered with email and password. Please sign in with your password.',
    default: 'This email uses a different sign-in method.'
  },
  invalid_credentials: 'Invalid email or password.',
  role_mismatch: 'This account belongs to a different portal.',
  account_disabled: 'This account is disabled. Contact an administrator.',
  token_expired: 'Your session expired. Please sign in again.',
  token_invalid: 'Your session is invalid. Please sign in again.',
  google_auth_not_configured: 'Google sign-in is not configured yet.',
  google_email_unverified: 'Your Google email is not verified.',
  validation_error: 'Please check the highlighted details and try again.'
};

export const getAuthErrorMessage = (err) => {
  const data = err?.response?.data;
  if (!data) return 'Authentication failed. Check your connection and try again.';

  if (data.code === 'identity_provider_mismatch') {
    return codeMessages.identity_provider_mismatch[data.requiredProvider] || data.message || codeMessages.identity_provider_mismatch.default;
  }

  return codeMessages[data.code] || data.detail || data.message || data.non_field_errors?.[0] || 'Authentication failed. Check your details and try again.';
};
