import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { ACCESS_DENIED_MESSAGE, isAuthorizedEmail } from '../utils/authAllowlist';
import { getFriendlyFirestoreMessage } from '../utils/firestoreErrors';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  accessDenied: boolean;
  rejectedEmail: string | null;
  clearAuthError: () => void;
  getIdToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [rejectedEmail, setRejectedEmail] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      if (!isAuthorizedEmail(firebaseUser.email, firebaseUser.emailVerified)) {
        setUser(null);
        setAccessDenied(true);
        setRejectedEmail(firebaseUser.email || null);
        setAuthError(ACCESS_DENIED_MESSAGE);
        setAuthReady(true);
        try {
          await signOut(auth);
        } catch {
          // Ignore secondary signOut failures
        }
        return;
      }

      setUser(firebaseUser);
      setAccessDenied(false);
      setRejectedEmail(null);
      setAuthError(null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAccessDenied(false);
    setRejectedEmail(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedEmail(credential.user.email, credential.user.emailVerified)) {
        setUser(null);
        setAccessDenied(true);
        setRejectedEmail(credential.user.email || null);
        setAuthError(ACCESS_DENIED_MESSAGE);
        await signOut(auth);
        return;
      }
      setUser(credential.user);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Proses masuk dibatalkan sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up login diblokir oleh browser. Izinkan pop-up untuk masuk dengan Google.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('Domain preview saat ini belum terdaftar di Authorized Domains Firebase Console.');
      } else {
        setAuthError(getFriendlyFirestoreMessage(error));
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAccessDenied(false);
    setRejectedEmail(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch {
      setAuthError('Gagal keluar dari akun Google. Silakan coba lagi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        authLoading,
        authError,
        accessDenied,
        rejectedEmail,
        clearAuthError: () => {
          setAuthError(null);
          setAccessDenied(false);
          setRejectedEmail(null);
        },
        getIdToken,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used within FirebaseProvider');
  }
  return ctx;
}
