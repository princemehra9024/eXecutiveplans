import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User
} from 'firebase/auth';
import { firebaseAuth } from '../lib/firebaseConfig';

const LAST_EMAIL_KEY = 'ep_last_verified_email_v1';

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'This email is already registered. Sign in or reset your password.',
  'auth/invalid-credential': 'Incorrect email or password. Please check your credentials.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'No account found for this email. Switch to Register Email first.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/operation-not-allowed':
    'Email/Password sign-in is disabled. Enable it in Firebase Console → Authentication → Sign-in method.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'Network error reaching Firebase Auth. Check your internet connection.'
};

/**
 * Map Firebase Authentication error objects into concise UI feedback.
 */
export function mapFirebaseAuthError(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = String((err as { code?: unknown }).code || '');
    if (AUTH_ERROR_MESSAGES[code]) {
      return AUTH_ERROR_MESSAGES[code];
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Authentication failed. Please try again.';
}

export function getRememberedAuthEmail(): string {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function rememberAuthEmail(email: string): void {
  try {
    const clean = email.trim();
    if (clean) localStorage.setItem(LAST_EMAIL_KEY, clean);
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Subscribe to Firebase Authentication state changes.
 */
export function subscribeAuthState(
  onUser: (user: User | null) => void,
  onReady?: () => void
): () => void {
  if (!firebaseAuth) {
    onReady?.();
    onUser(null);
    return () => {};
  }

  return onAuthStateChanged(firebaseAuth, (user) => {
    onReady?.();
    onUser(user);
  });
}

async function triggerVerificationEmail(user: User): Promise<void> {
  if (typeof window !== 'undefined' && window.location?.origin) {
    try {
      await sendEmailVerification(user, { url: `${window.location.origin}/leads` });
      return;
    } catch {
      // Fall back to default continue URL if custom URL is rejected by domain whitelist
    }
  }
  await sendEmailVerification(user);
}

/**
 * Register a new executive account with email + password and send Firebase verification link.
 */
export async function registerWithEmailPassword(payload: {
  name?: string;
  email: string;
  password: string;
}): Promise<User> {
  if (!firebaseAuth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const cleanEmail = payload.email.trim();
  const cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, payload.password);
  const cleanName = payload.name?.trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  rememberAuthEmail(cleanEmail);
  await triggerVerificationEmail(cred.user);
  return cred.user;
}

/**
 * Sign in an existing Firebase Authentication email account.
 */
export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!firebaseAuth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const cleanEmail = email.trim();
  const cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
  rememberAuthEmail(cleanEmail);
  return cred.user;
}

/**
 * Re-send Firebase email address verification link to the current signed-in user.
 */
export async function resendVerificationEmail(targetUser?: User | null): Promise<void> {
  const user = targetUser || firebaseAuth?.currentUser;
  if (!user) {
    throw new Error('No active account found. Please sign in again.');
  }
  await triggerVerificationEmail(user);
}

/**
 * Reload current Firebase user profile to detect whether the verification link was clicked.
 */
export async function refreshEmailVerificationStatus(): Promise<{
  verified: boolean;
  user: User | null;
}> {
  const user = firebaseAuth?.currentUser || null;
  if (!user) {
    return { verified: false, user: null };
  }
  await reload(user);
  return {
    verified: Boolean(firebaseAuth?.currentUser?.emailVerified),
    user: firebaseAuth?.currentUser || user
  };
}

/**
 * Send a Firebase password reset link cleanly.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  if (!firebaseAuth) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await sendPasswordResetEmail(firebaseAuth, email.trim());
}

/**
 * Sign out of the active Firebase email session.
 */
export async function signOutFirebaseEmail(): Promise<void> {
  if (!firebaseAuth) return;
  await signOut(firebaseAuth);
}

