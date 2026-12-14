import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import {
  getUserProfile,
  logoutUser,
  loginWithGoogle,
  loginUser,
  registerUser,
  RegisterUserParams,
} from '../services/authService';
import { UserProfile, UserRole } from '../types';
import { seedInitialMunicipalData, updateStaffAssignedWard } from '../services/staffService';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  realRole: UserRole | null;
  activeRoleOverride: UserRole | null;
  isDemoSession: boolean;
  loading: boolean;
  authLoading: boolean;
  loginGoogle: (
    desiredRole?: UserRole,
    desiredWard?: string,
    explicitGoogleUser?: { email: string; name?: string; photoURL?: string }
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string, desiredRole?: UserRole, desiredWard?: string) => Promise<UserProfile>;
  registerWithEmail: (params: RegisterUserParams) => Promise<UserProfile>;
  loginDemo: (role: UserRole, demoWard?: string) => void;
  switchRolePreview: (role: UserRole | null) => void;
  setUserRole: (role: UserRole) => Promise<void>;
  setStaffWard: (ward: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  role: null,
  realRole: null,
  activeRoleOverride: null,
  isDemoSession: false,
  loading: true,
  authLoading: true,
  loginGoogle: async () => {},
  loginWithEmail: async () => ({} as UserProfile),
  registerWithEmail: async () => ({} as UserProfile),
  loginDemo: () => {},
  switchRolePreview: () => {},
  setUserRole: async () => {},
  setStaffWard: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
});

const ACTIVE_SESSION_KEY = 'cleantrack_active_session_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeRoleOverride, setActiveRoleOverride] = useState<UserRole | null>(null);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(false);

  const isDemoRef = useRef<boolean>(false);
  useEffect(() => {
    isDemoRef.current = isDemoSession;
  }, [isDemoSession]);

  const loadProfile = async (firebaseUser: User, desiredRole?: UserRole, desiredWard?: string) => {
    try {
      const userProf = await getUserProfile(firebaseUser, desiredRole, desiredWard);
      setProfile(userProf);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(userProf));
      } catch {}
      return userProf;
    } catch (err) {
      console.warn('Error loading user profile note:', err);
      // Construct fallback profile
      const fallbackRole: UserRole = desiredRole || (
        (firebaseUser.email === 'admin@example.com' || firebaseUser.email === 'saicharannaalla2007@gmail.com')
          ? 'admin'
          : (firebaseUser.email === 'staff@example.com')
          ? 'staff'
          : 'citizen'
      );
      const fallbackProf: UserProfile = {
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || 'Citizen',
        email: firebaseUser.email || '',
        phone: '',
        address: desiredWard || (fallbackRole === 'staff' ? 'Ward 1 - Central Market' : 'City Corporation Zone'),
        role: fallbackRole,
        status: 'active',
        createdAt: Date.now(),
      };
      setProfile(fallbackProf);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(fallbackProf));
      } catch {}
      return fallbackProf;
    }
  };

  useEffect(() => {
    // Initial check on mount
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setIsDemoSession(false);
        setUser(currentUser);
        // Only load profile if not already populated for this user
        await loadProfile(currentUser);
        // Seed municipal data only once authenticated
        seedInitialMunicipalData();
      } else {
        // If not a demo session, check if custom session is stored
        if (!isDemoRef.current) {
          try {
            const rawStored = localStorage.getItem(ACTIVE_SESSION_KEY);
            if (rawStored) {
              const parsed = JSON.parse(rawStored) as UserProfile;
              if (parsed?.uid && parsed?.email) {
                const mockUser = {
                  uid: parsed.uid,
                  email: parsed.email,
                  displayName: parsed.name,
                  emailVerified: true,
                  isAnonymous: false,
                } as unknown as User;
                setUser(mockUser);
                setProfile(parsed);
                seedInitialMunicipalData();
                setLoading(false);
                return;
              }
            }
          } catch (err) {
            console.warn('Session restore note:', err);
          }

          setUser(null);
          setProfile(null);
          setActiveRoleOverride(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLoginGoogle = async (
    desiredRole?: UserRole,
    desiredWard?: string,
    explicitGoogleUser?: { email: string; name?: string; photoURL?: string }
  ) => {
    // Note: Do NOT set top-level `loading = true` here so the login modal is never unmounted!
    try {
      const { user: authedUser, profile: authedProfile } = await loginWithGoogle(
        desiredRole,
        desiredWard,
        explicitGoogleUser
      );
      setIsDemoSession(false);
      setUser(authedUser);
      setProfile(authedProfile);
      setActiveRoleOverride(authedProfile.role);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(authedProfile));
      } catch {}
    } catch (error) {
      console.warn('handleLoginGoogle note:', error);
      throw error;
    }
  };

  const handleLoginWithEmail = async (
    email: string,
    password: string,
    desiredRole?: UserRole,
    desiredWard?: string
  ): Promise<UserProfile> => {
    try {
      const { user: authedUser, profile: authedProfile } = await loginUser(email, password, desiredRole);
      setIsDemoSession(false);
      setUser(authedUser);
      setProfile(authedProfile);
      setActiveRoleOverride(authedProfile.role);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(authedProfile));
      } catch {}
      seedInitialMunicipalData();
      return authedProfile;
    } catch (error) {
      console.warn('handleLoginWithEmail note:', error);
      throw error;
    }
  };

  const handleRegisterWithEmail = async (
    params: RegisterUserParams
  ): Promise<UserProfile> => {
    try {
      const authedProfile = await registerUser(params);
      setIsDemoSession(false);
      const activeUser =
        auth.currentUser ||
        ({
          uid: authedProfile.uid,
          email: authedProfile.email,
          displayName: authedProfile.name,
          emailVerified: true,
          isAnonymous: false,
        } as unknown as User);

      setUser(activeUser);
      setProfile(authedProfile);
      setActiveRoleOverride(authedProfile.role);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(authedProfile));
      } catch {}
      seedInitialMunicipalData();
      return authedProfile;
    } catch (error) {
      console.warn('handleRegisterWithEmail note:', error);
      throw error;
    }
  };

  const handleSetUserRole = async (newRole: UserRole) => {
    if (!isDemoSession) {
      console.warn('Real user accounts cannot switch roles. A user can only belong to their single designated role.');
      return;
    }
    setProfile((prev) => (prev ? { ...prev, role: newRole } : null));
    setActiveRoleOverride(newRole);
  };

  const handleSwitchRolePreview = (newRole: UserRole | null) => {
    if (!isDemoSession) {
      console.warn('Role preview switching is only allowed in Demo mode. Real user accounts are locked to their registered role.');
      return;
    }
    setActiveRoleOverride(newRole);
  };

  const handleSetStaffWard = async (ward: string) => {
    try {
      if (user && !isDemoSession) {
        await updateStaffAssignedWard(user.uid, ward, profile?.name);
      }
      setProfile((prev) => (prev ? { ...prev, address: ward } : null));
    } catch (err) {
      console.warn('Failed to update staff ward:', err);
      setProfile((prev) => (prev ? { ...prev, address: ward } : null));
    }
  };

  const handleLoginDemo = (role: UserRole, demoWard?: string) => {
    const assignedWard = demoWard || (role === 'staff' ? 'Ward 1 - Central Market' : 'House 42, Civil Lines, Central Ward');
    const demoUid = role === 'admin' ? 'demo-admin-uid' : role === 'staff' ? 'demo-staff-uid' : 'demo-citizen-uid';
    const demoEmail = role === 'admin' ? 'admin@example.com' : role === 'staff' ? 'staff@example.com' : 'citizen@example.com';
    const demoName = role === 'admin' ? 'Municipal Commissioner (Demo)' : role === 'staff' ? 'Ravi Kumar (Sanitary Inspector)' : 'Sai Charan (Citizen Demo)';

    const demoProfile: UserProfile = {
      uid: demoUid,
      name: demoName,
      email: demoEmail,
      phone: '+91 98765 00000',
      address: assignedWard,
      role,
      status: 'active',
      createdAt: Date.now(),
    };

    const mockUser = {
      uid: demoUid,
      email: demoEmail,
      displayName: demoName,
      emailVerified: true,
      isAnonymous: false,
    } as unknown as User;

    setIsDemoSession(true);
    setUser(mockUser);
    setProfile(demoProfile);
    setActiveRoleOverride(null);
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    } catch {}
    if (isDemoSession) {
      setIsDemoSession(false);
      setUser(null);
      setProfile(null);
      setActiveRoleOverride(null);
    } else {
      await logoutUser();
      setUser(null);
      setProfile(null);
      setActiveRoleOverride(null);
    }
  };

  const handleRefresh = async () => {
    if (user && !isDemoSession) {
      const updated = await loadProfile(user);
      if (updated?.role) {
        setActiveRoleOverride(updated.role);
      }
    }
  };

  const realRole = profile?.role || null;
  const effectiveRole = isDemoSession ? (activeRoleOverride || realRole) : (realRole || activeRoleOverride);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: effectiveRole,
        realRole,
        activeRoleOverride,
        isDemoSession,
        loading,
        authLoading: loading,
        loginGoogle: handleLoginGoogle,
        loginWithEmail: handleLoginWithEmail,
        registerWithEmail: handleRegisterWithEmail,
        loginDemo: handleLoginDemo,
        switchRolePreview: handleSwitchRolePreview,
        setUserRole: handleSetUserRole,
        setStaffWard: handleSetStaffWard,
        logout: handleLogout,
        refreshProfile: handleRefresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
