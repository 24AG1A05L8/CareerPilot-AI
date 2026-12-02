import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
import type { UserRole } from '../types/career';

export type AuthMode = 'anonymous' | 'demo' | 'firebase';

interface AuthContextValue {
  firebaseUser: User | null;
  authMode: AuthMode;
  demoRole: UserRole;
  authReady: boolean;
  firestoreConnected: boolean;
  isAuthenticated: boolean;
  enterDemoMode: (role?: UserRole) => void;
  setDemoRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'demo';
    return localStorage.getItem('careeros-demo-active') === 'true' ? 'demo' : 'anonymous';
  });
  const [demoRole, setDemoRoleState] = useState<UserRole>(() => {
    const saved = localStorage.getItem('careeros-demo-role');
    if (saved === 'mentor' || saved === 'admin' || saved === 'student') return saved;
    return 'student';
  });
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(true);

  useEffect(() => {
    let unsub: (() => void) | null = null;
    let idleHandle: number | null = null;

    const scheduleInit = () => {
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        if (user) {
          setAuthMode('firebase');
          localStorage.removeItem('careeros-demo-active');
          testFirestoreConnection().then(setFirestoreConnected);
        }
        setAuthReady(true);
      });
    };

    if (window.location.pathname === '/' && typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(scheduleInit, { timeout: 1200 });
      return () => {
        if (idleHandle !== null) window.cancelIdleCallback(idleHandle);
        if (unsub) unsub();
      };
    } else {
      scheduleInit();
      return () => {
        if (unsub) unsub();
      };
    }
  }, []);

  const enterDemoMode = (role: UserRole = 'student') => {
    localStorage.setItem('careeros-demo-active', 'true');
    localStorage.setItem('careeros-demo-role', role);
    setDemoRoleState(role);
    setAuthMode('demo');
  };

  const setDemoRole = (role: UserRole) => {
    localStorage.setItem('careeros-demo-role', role);
    setDemoRoleState(role);
  };

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(result.user);
    setAuthMode('firebase');
    localStorage.removeItem('careeros-demo-active');
  };

  const signInWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    setFirebaseUser(result.user);
    setAuthMode('firebase');
    localStorage.removeItem('careeros-demo-active');
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(result.user, { displayName: name.trim() });
    }
    setFirebaseUser(result.user);
    setAuthMode('firebase');
    localStorage.removeItem('careeros-demo-active');
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const signOutAll = async () => {
    localStorage.removeItem('careeros-demo-active');
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setFirebaseUser(null);
    setAuthMode('anonymous');
  };

  const isAuthenticated = authMode === 'demo' || (authMode === 'firebase' && Boolean(firebaseUser));

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authMode,
        demoRole,
        authReady,
        firestoreConnected,
        isAuthenticated,
        enterDemoMode,
        setDemoRole,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        signOutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
