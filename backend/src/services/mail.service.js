// There is no mail provider yet. Until one is set up, the reset link is printed to the
// server console in development, so the flow can be tested locally.
// It is never logged in production (anyone with log access could take over the account).
export async function sendPasswordResetEmail(email, link) {
  if (process.env.NODE_ENV === 'production') {
    console.warn('Password reset requested, but no mail provider is configured');
    return;
  }
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[mail] Password reset for ${email}: ${link}`);
  }
}
