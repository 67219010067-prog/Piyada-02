import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { clampText } from '../lib/validation';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  isAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateStudentInfo: (info: { studentCode: string; classroom: string; displayName: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const isBootstrapAdmin =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

    let adminDocExists = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      adminDocExists = adminSnap.exists();
    } catch {
      // Non-admin users may safely check their own UID; ignore transient lookup errors
      adminDocExists = false;
    }

    const effectiveAdmin = isBootstrapAdmin || adminDocExists;
    setIsAdmin(effectiveAdmin);

    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const displayName = clampText(
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'ผู้เรียน',
          120
        );
        const email = clampText(firebaseUser.email || '', 200);
        const photoURL = clampText(firebaseUser.photoURL || '', 500);
        const newProfile: UserProfile = {
          uid,
          displayName,
          email,
          photoURL,
          studentCode: '',
          classroom: '',
          role: effectiveAdmin ? 'admin' : 'student',
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      } else {
        const data = snap.data() as UserProfile;
        setProfile({
          ...data,
          role: effectiveAdmin ? 'admin' : data.role,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await syncUserProfile(firebaseUser);
        } catch (err) {
          console.error('Failed to sync profile:', err);
          setAuthError('ไม่สามารถซิงค์ข้อมูลโปรไฟล์กับฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncUserProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // Silent cancel by user
      } else if (code === 'auth/popup-blocked') {
        setAuthError('เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง');
      } else {
        setAuthError('ไม่สามารถเข้าสู่ระบบด้วยบัญชี Google ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setProfile(null);
      setIsAdmin(false);
    } catch {
      setAuthError('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    }
  }, []);

  const updateStudentInfo = useCallback(
    async (info: { studentCode: string; classroom: string; displayName: string }) => {
      if (!user || !profile) return;
      const uid = user.uid;
      const displayName = clampText(info.displayName || profile.displayName, 120);
      const studentCode = clampText(info.studentCode, 40);
      const classroom = clampText(info.classroom, 80);
      try {
        await updateDoc(doc(db, 'users', uid), {
          displayName,
          studentCode,
          classroom,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, displayName, studentCode, classroom } : prev
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [user, profile]
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      authLoading,
      isAdmin,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOutUser,
      updateStudentInfo,
    }),
    [
      user,
      profile,
      authReady,
      authLoading,
      isAdmin,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOutUser,
      updateStudentInfo,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
