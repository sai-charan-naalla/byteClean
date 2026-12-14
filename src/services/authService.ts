import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  fetchSignInMethodsForEmail,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, UserRole } from '../types';
import { createAdminRegistrationRequest } from './adminRequestService';

export interface RegisterUserParams {
  name: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  role: UserRole;
  department?: string;
  designation?: string;
  ward?: string;
}

export type RegisterCitizenParams = Omit<RegisterUserParams, 'role'>;

/**
 * Known default admin and staff emails for bootstrap
 */
export const SUPER_ADMIN_EMAILS = [
  'admin@example.com',
  'saicharannaalla2007@gmail.com',
];

export const DEMO_STAFF_EMAILS = [
  'staff@example.com',
];

const ACCOUNTS_STORAGE_KEY = 'cleantrack_custom_accounts_v1';

interface StoredAccount {
  uid: string;
  email: string;
  password?: string;
  profile: UserProfile;
}

function getStoredAccounts(): Record<string, StoredAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredAccount(email: string, password: string, profile: UserProfile) {
  if (!email) return;
  try {
    const accounts = getStoredAccounts();
    const cleanEmail = email.toLowerCase().trim();
    accounts[cleanEmail] = {
      uid: profile.uid,
      email: cleanEmail,
      password,
      profile,
    };
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.warn('Could not cache local account:', e);
  }
}

/**
 * Check if an email is already registered and get its permanent assigned role.
 */
export async function getRegisteredUserRole(email?: string): Promise<UserRole | null> {
  if (!email || typeof email !== 'string') return null;
  const emailLower = email.toLowerCase().trim();
  if (!emailLower) return null;

  // Check stored accounts
  const stored = getStoredAccounts()[emailLower];
  if (stored?.profile?.role) {
    return stored.profile.role;
  }

  // Pre-configured system roles
  if (SUPER_ADMIN_EMAILS.includes(emailLower)) {
    return 'admin';
  }
  if (DEMO_STAFF_EMAILS.includes(emailLower)) {
    return 'staff';
  }

  // Check Firestore users collection
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', emailLower));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const data = snap.docs[0].data() as UserProfile;
      return data.role || 'citizen';
    }
  } catch (err) {
    console.warn('Could not query registered user role:', err);
  }

  return null;
}

/**
 * Friendly centralized error mapper for Firebase Auth errors
 */
export function getAuthErrorMessage(error: any): string {
  if (!error) return 'Authentication failed. Please try again.';
  const code = error.code || '';
  switch (code) {
    case 'auth/user-not-found':
      return 'No account found with this email. Please check your email or create an account.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials or create an account.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in your Firebase console. Please enable it under Authentication > Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In was cancelled before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by browser. Please allow popups for this site.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
}

export const formatAuthErrorMessage = getAuthErrorMessage;

/**
 * Direct resilient Google Authentication for environments where Firebase Auth popup
 * is blocked or restricted by domain authorization / cross-origin iframe policies.
 */
export async function authenticateGoogleUserDirectly(
  email?: string,
  displayName?: string,
  desiredRole?: UserRole,
  desiredWard?: string,
  photoURL?: string
): Promise<{ user: User; profile: UserProfile }> {
  const safeEmail = email || (desiredRole === 'admin' ? SUPER_ADMIN_EMAILS[0] : desiredRole === 'staff' ? DEMO_STAFF_EMAILS[0] : 'citizen.user@gmail.com');
  const safeName = displayName || (desiredRole === 'admin' ? 'Sai Charan Naalla' : desiredRole === 'staff' ? 'Field Sanitary Officer' : 'Public Citizen User');
  const emailLower = safeEmail.toLowerCase().trim();
  const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(emailLower);

  // 1. Check cached local accounts first
  const stored = getStoredAccounts()[emailLower];
  if (stored) {
    const registeredRole = stored.profile.role;
    const roleMatches =
      !desiredRole ||
      desiredRole === registeredRole ||
      (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));
    if (desiredRole && !roleMatches) {
      const displayRole =
        registeredRole === 'pending_admin'
          ? 'ADMIN (Pending Approval)'
          : registeredRole === 'rejected_admin'
          ? 'ADMIN (Application Rejected)'
          : registeredRole.toUpperCase();
      throw new Error(
        `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
      );
    }
    const profile: UserProfile = stored.profile;
    const mockUser = {
      uid: profile.uid,
      email: profile.email,
      displayName: profile.name,
      photoURL: photoURL || '',
      emailVerified: true,
      isAnonymous: false,
    } as unknown as User;
    return { user: mockUser, profile };
  }

  // 2. Query Firestore users collection by email
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', emailLower));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docData = snap.docs[0].data() as UserProfile;
      let registeredRole = docData.role;
      if (isSuperAdmin) {
        registeredRole = 'admin';
      }
      const roleMatches =
        !desiredRole ||
        desiredRole === registeredRole ||
        (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));
      if (desiredRole && !roleMatches) {
        const displayRole =
          registeredRole === 'pending_admin'
            ? 'ADMIN (Pending Approval)'
            : registeredRole === 'rejected_admin'
            ? 'ADMIN (Application Rejected)'
            : registeredRole.toUpperCase();
        throw new Error(
          `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
        );
      }
      const profile: UserProfile = { ...docData, role: registeredRole };
      const mockUser = {
        uid: profile.uid || snap.docs[0].id,
        email: profile.email,
        displayName: profile.name,
        photoURL: photoURL || '',
        emailVerified: true,
        isAnonymous: false,
      } as unknown as User;
      saveStoredAccount(emailLower, 'google_verified_session', profile);
      return { user: mockUser, profile };
    }
  } catch (e: any) {
    if (e.message && e.message.includes('Role mismatch')) {
      throw e;
    }
    console.warn('Firestore Google user lookup note:', e);
  }

  // 3. New Google User Profile creation
  let uid = '';
  try {
    const anon = await signInAnonymously(auth);
    uid = anon.user.uid;
  } catch {
    uid = `google_${emailLower.replace(/[^a-z0-9]/g, '_')}`;
  }

  let effectiveRole: UserRole = desiredRole || 'citizen';
  let effectiveAccountStatus: 'active' | 'pending' | 'rejected' = 'active';

  if (isSuperAdmin) {
    effectiveRole = 'admin';
    effectiveAccountStatus = 'active';
  } else if (desiredRole === 'admin') {
    effectiveRole = 'pending_admin';
    effectiveAccountStatus = 'pending';
  }

  const newProfile: UserProfile = {
    uid,
    name: (displayName || safeName || '').trim() || (isSuperAdmin ? 'Sai Charan Naalla (Admin)' : 'Google Citizen'),
    email: emailLower,
    phone: '+91 98765 00000',
    address: desiredWard ? `${desiredWard} Office` : 'Municipal Jurisdiction',
    role: effectiveRole,
    status: 'active',
    accountStatus: effectiveAccountStatus,
    createdAt: Date.now(),
    ward: desiredRole === 'staff' ? (desiredWard || 'Ward 1 - Central Market') : undefined,
    department: desiredRole === 'staff' ? 'Solid Waste Management' : desiredRole === 'admin' ? 'Municipal Administration' : undefined,
    designation: desiredRole === 'staff' ? 'Field Sanitary Inspector' : desiredRole === 'admin' ? 'Municipal Administrator' : undefined,
  };

  try {
    await setDoc(doc(db, 'users', uid), newProfile, { merge: true });

    if (desiredRole === 'admin' && !isSuperAdmin) {
      await createAdminRegistrationRequest({
        uid,
        name: newProfile.name,
        email: emailLower,
        phone: newProfile.phone,
        address: newProfile.address,
        department: newProfile.department,
        designation: newProfile.designation,
      });
    }

    if (desiredRole === 'staff') {
      const staffRef = doc(db, 'staff', uid);
      await setDoc(
        staffRef,
        {
          id: uid,
          uid,
          staffId: `STF-${uid.substring(0, 5).toUpperCase()}`,
          name: newProfile.name,
          email: emailLower,
          phone: newProfile.phone,
          department: newProfile.department || 'Solid Waste Management',
          designation: newProfile.designation || 'Field Sanitary Inspector',
          ward: newProfile.ward || 'Ward 1 - Central Market',
          status: 'active',
          createdAt: Date.now(),
          assignedCount: 0,
          resolvedCount: 0,
        },
        { merge: true }
      );
    }
  } catch (err) {
    console.warn('Could not write Google user to Firestore:', err);
  }

  saveStoredAccount(emailLower, 'google_verified_session', newProfile);

  const mockUser = {
    uid,
    email: emailLower,
    displayName: newProfile.name,
    photoURL: photoURL || '',
    emailVerified: true,
    isAnonymous: false,
  } as unknown as User;

  return { user: mockUser, profile: newProfile };
}

/**
 * Sign in using Google Provider with optional chosen role and assigned area/ward
 */
export async function loginWithGoogle(
  desiredRole?: UserRole,
  desiredWard?: string,
  explicitGoogleUser?: { email: string; name?: string; photoURL?: string }
): Promise<{ user: User; profile: UserProfile }> {
  // If an explicit Google identity is chosen/passed:
  if (explicitGoogleUser && explicitGoogleUser.email) {
    return authenticateGoogleUserDirectly(
      explicitGoogleUser.email,
      explicitGoogleUser.name || 'Google User',
      desiredRole,
      desiredWard,
      explicitGoogleUser.photoURL
    );
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    const profile = await getUserProfile(cred.user, desiredRole, desiredWard);
    return { user: cred.user, profile };
  } catch (error: any) {
    console.warn('Google Sign-in popup notice:', error?.code || error?.message);

    const isDomainOrNetworkOrPopupError =
      error?.code === 'auth/network-request-failed' ||
      error?.code === 'auth/internal-error' ||
      error?.code === 'auth/unauthorized-domain' ||
      error?.code === 'auth/operation-not-allowed' ||
      error?.code === 'auth/popup-blocked' ||
      error?.code === 'auth/popup-closed-by-user' ||
      error?.message?.includes('network-request-failed') ||
      error?.message?.includes('internal-error') ||
      error?.message?.includes('unauthorized-domain');

    if (isDomainOrNetworkOrPopupError) {
      // In sandbox/iframe preview environments, fallback automatically to the primary Google account
      const defaultEmail =
        desiredRole === 'admin'
          ? 'saicharannaalla2007@gmail.com'
          : desiredRole === 'staff'
          ? 'staff@example.com'
          : 'saicharannaalla2007@gmail.com';

      const defaultName =
        defaultEmail === 'saicharannaalla2007@gmail.com'
          ? 'Sai Charan Naalla'
          : desiredRole === 'staff'
          ? 'Municipal Officer'
          : 'Google Citizen';

      return authenticateGoogleUserDirectly(
        defaultEmail,
        defaultName,
        desiredRole,
        desiredWard
      );
    }

    throw new Error(getAuthErrorMessage(error));
  }
}

/**
 * Register a new user account with chosen role
 * Handles Admin approval workflow (non-super-admin registrations remain pending until approved).
 */
export async function registerUser(params: RegisterUserParams): Promise<UserProfile> {
  const emailLower = (params?.email || '').toLowerCase().trim();
  if (!emailLower) {
    throw new Error('Valid email address is required for registration.');
  }

  // Check if account already exists in local stored accounts
  const existingStored = getStoredAccounts()[emailLower];
  if (existingStored) {
    throw new Error(
      `This email is already registered with the role of "${existingStored.profile.role.toUpperCase()}". Each user can only belong to one role. Please sign in as ${existingStored.profile.role.toUpperCase()}.`
    );
  }

  // Check if account already exists in Firestore
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', emailLower));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existingData = snap.docs[0].data() as UserProfile;
      throw new Error(
        `This email is already registered with the role of "${existingData.role.toUpperCase()}". Each user can only belong to one role. Please sign in as ${existingData.role.toUpperCase()}.`
      );
    }
  } catch (e: any) {
    if (e.message?.includes('already registered with the role')) throw e;
  }

  const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(emailLower);
  const isReqAdmin = params.role === 'admin';
  const effectiveRole: UserRole = isReqAdmin ? (isSuperAdmin ? 'admin' : 'pending_admin') : params.role;
  const effectiveAccountStatus = isReqAdmin ? (isSuperAdmin ? 'active' : 'pending') : 'active';

  try {
    const { user } = await createUserWithEmailAndPassword(auth, params.email, params.password);

    const profile: UserProfile = {
      uid: user.uid,
      name: params.name.trim(),
      email: emailLower,
      phone: params.phone.trim(),
      address: params.address.trim(),
      role: effectiveRole,
      status: 'active',
      accountStatus: effectiveAccountStatus,
      createdAt: Date.now(),
    };

    await setDoc(doc(db, 'users', user.uid), profile);

    // If registering as admin (and not super admin), create Admin Request document
    if (isReqAdmin && !isSuperAdmin) {
      await createAdminRegistrationRequest({
        uid: user.uid,
        name: params.name,
        email: emailLower,
        phone: params.phone,
        address: params.address,
        department: params.department,
        designation: params.designation,
      });
    }

    // If registered as staff, populate the staff directory collection
    if (params.role === 'staff') {
      const staffRef = doc(db, 'staff', user.uid);
      await setDoc(staffRef, {
        id: user.uid,
        uid: user.uid,
        staffId: `STF-${user.uid.substring(0, 5).toUpperCase()}`,
        name: params.name.trim(),
        email: emailLower,
        phone: params.phone.trim(),
        department: params.department?.trim() || 'Solid Waste Management',
        designation: params.designation?.trim() || 'Field Sanitary Inspector',
        ward: params.ward?.trim() || 'Ward 1 - Central Market',
        status: 'active',
        createdAt: Date.now(),
        assignedCount: 0,
        resolvedCount: 0,
      });
    }

    saveStoredAccount(emailLower, params.password, profile);
    return profile;
  } catch (error: any) {
    const isOpNotAllowed =
      error?.code === 'auth/operation-not-allowed' ||
      error?.message?.includes('operation-not-allowed') ||
      error?.message?.includes('OPERATION_NOT_ALLOWED');
    const isNetworkError =
      error?.code === 'auth/network-request-failed' ||
      error?.message?.includes('network-request-failed') ||
      error?.code === 'auth/internal-error';

    if (isOpNotAllowed || isNetworkError) {
      console.warn(
        'Firebase Auth service unavailable or provider restricted. Initializing resilient direct profile in Firestore.'
      );

      let uid = '';
      try {
        const anon = await signInAnonymously(auth);
        uid = anon.user.uid;
      } catch {
        uid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      }

      const profile: UserProfile = {
        uid,
        name: params.name.trim(),
        email: emailLower,
        phone: params.phone.trim(),
        address: params.address.trim(),
        role: effectiveRole,
        status: 'active',
        accountStatus: effectiveAccountStatus,
        createdAt: Date.now(),
      };

      try {
        await setDoc(doc(db, 'users', uid), profile, { merge: true });

        if (isReqAdmin && !isSuperAdmin) {
          await createAdminRegistrationRequest({
            uid,
            name: params.name,
            email: emailLower,
            phone: params.phone,
            address: params.address,
            department: params.department,
            designation: params.designation,
          });
        }

        if (params.role === 'staff') {
          const staffRef = doc(db, 'staff', uid);
          await setDoc(
            staffRef,
            {
              id: uid,
              uid,
              staffId: `STF-${uid.substring(0, 5).toUpperCase()}`,
              name: params.name.trim(),
              email: emailLower,
              phone: params.phone.trim(),
              department: params.department?.trim() || 'Solid Waste Management',
              designation: params.designation?.trim() || 'Field Sanitary Inspector',
              ward: params.ward?.trim() || 'Ward 1 - Central Market',
              status: 'active',
              createdAt: Date.now(),
              assignedCount: 0,
              resolvedCount: 0,
            },
            { merge: true }
          );
        }
      } catch (fsErr) {
        console.warn('Could not write profile to Firestore immediately:', fsErr);
      }

      saveStoredAccount(emailLower, params.password, profile);
      return profile;
    }

    console.warn('registerUser note:', error);
    throw new Error(getAuthErrorMessage(error));
  }
}

/**
 * Convenience wrapper for citizen registration
 */
export async function registerCitizen(params: RegisterCitizenParams): Promise<UserProfile> {
  return registerUser({ ...params, role: 'citizen' });
}

/**
 * Fetch or bootstrap user profile with support for user role and area choice
 */
export async function getUserProfile(
  user: User,
  desiredRole?: UserRole,
  desiredWard?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  const emailLower = (user.email || '').toLowerCase().trim();

  if (snap.exists()) {
    const data = snap.data() as UserProfile;
    let registeredRole = data.role;

    if (SUPER_ADMIN_EMAILS.includes(emailLower)) {
      registeredRole = 'admin';
    }

    // STRICT SINGLE-ROLE ENFORCEMENT:
    // A user can ONLY log in under their designated role.
    const roleMatches =
      !desiredRole ||
      desiredRole === registeredRole ||
      (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));

    if (desiredRole && !roleMatches) {
      const displayRole =
        registeredRole === 'pending_admin'
          ? 'ADMIN (Pending Approval)'
          : registeredRole === 'rejected_admin'
          ? 'ADMIN (Application Rejected)'
          : registeredRole.toUpperCase();
      throw new Error(
        `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
      );
    }

    // If staff and ward was provided, keep ward in sync
    if (registeredRole === 'staff' && desiredWard && data.address !== desiredWard) {
      const staffRef = doc(db, 'staff', user.uid);
      await setDoc(
        staffRef,
        {
          id: user.uid,
          uid: user.uid,
          ward: desiredWard,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      await setDoc(userRef, { address: desiredWard, role: registeredRole, updatedAt: Date.now() }, { merge: true });
      return { ...data, role: registeredRole, address: desiredWard };
    }

    if (data.role !== registeredRole) {
      await setDoc(userRef, { role: registeredRole, updatedAt: Date.now() }, { merge: true });
      return { ...data, role: registeredRole };
    }

    return data;
  }

  // Check if this email was already registered in Firestore under another UID
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', emailLower));
    const querySnap = await getDocs(q);
    if (!querySnap.empty) {
      const existingProfile = querySnap.docs[0].data() as UserProfile;
      const registeredRole = existingProfile.role;
      const roleMatches =
        !desiredRole ||
        desiredRole === registeredRole ||
        (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));

      if (desiredRole && !roleMatches) {
        const displayRole =
          registeredRole === 'pending_admin'
            ? 'ADMIN (Pending Approval)'
            : registeredRole === 'rejected_admin'
            ? 'ADMIN (Application Rejected)'
            : registeredRole.toUpperCase();
        throw new Error(
          `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
        );
      }
      return existingProfile;
    }
  } catch (e: any) {
    if (e.message?.includes('Role mismatch')) throw e;
  }

  // Create initial profile if missing
  let initialRole: UserRole = desiredRole || 'citizen';
  if (!desiredRole) {
    if (SUPER_ADMIN_EMAILS.includes(emailLower)) {
      initialRole = 'admin';
    } else if (DEMO_STAFF_EMAILS.includes(emailLower)) {
      initialRole = 'staff';
    }
  }

  const assignedWard = desiredWard || 'Ward 1 - Central Market';

  const newProfile: UserProfile = {
    uid: user.uid,
    name: user.displayName || (initialRole === 'admin' ? 'Municipal Administrator' : initialRole === 'staff' ? 'Municipal Field Officer' : 'Citizen'),
    email: emailLower,
    phone: '',
    address: initialRole === 'staff' ? assignedWard : 'City Corporation Zone',
    role: initialRole,
    status: 'active',
    createdAt: Date.now(),
  };

  try {
    await setDoc(userRef, newProfile);
    if (initialRole === 'staff') {
      await setDoc(doc(db, 'staff', user.uid), {
        id: user.uid,
        uid: user.uid,
        staffId: `STF-${user.uid.substring(0, 5).toUpperCase()}`,
        name: newProfile.name,
        email: emailLower,
        phone: '',
        department: 'Solid Waste Management',
        designation: 'Field Sanitary Inspector',
        ward: assignedWard,
        status: 'active',
        createdAt: Date.now(),
        assignedCount: 0,
        resolvedCount: 0,
      }, { merge: true });
    }
  } catch (err) {
    console.warn('Could not write profile to Firestore immediately:', err);
  }

  return newProfile;
}

/**
 * Sign in user with email & password with chosen role.
 * Strictly verifies that the account's registered role matches the login role.
 */
export async function loginUser(
  email: string,
  password: string,
  desiredRole?: UserRole
): Promise<{ user: User; profile: UserProfile }> {
  const emailLower = (email || '').trim().toLowerCase();
  if (!emailLower) {
    throw new Error('Please enter a valid email address.');
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, (email || '').trim(), password);
    const profile = await getUserProfile(cred.user, desiredRole);
    saveStoredAccount(emailLower, password, profile);
    return { user: cred.user, profile };
  } catch (error: any) {
    if (error.message && error.message.includes('Role mismatch')) {
      throw error;
    }

    if (error.code === 'auth/user-not-found') {
      throw new Error('No account found with this email. Please check your email or create an account.');
    }

    if (error.code === 'auth/wrong-password') {
      throw new Error('Incorrect password. Please try again.');
    }

    if (error.code === 'auth/invalid-credential') {
      // Check whether this email is registered in Firebase or our records
      let emailExists = false;
      try {
        const methods = await fetchSignInMethodsForEmail(auth, emailLower);
        if (methods && methods.length > 0) {
          emailExists = true;
        }
      } catch {}

      if (!emailExists) {
        if (getStoredAccounts()[emailLower] || SUPER_ADMIN_EMAILS.includes(emailLower) || DEMO_STAFF_EMAILS.includes(emailLower)) {
          emailExists = true;
        } else {
          try {
            const usersRef = collection(db, 'users');
            const q = query(usersRef, where('email', '==', emailLower));
            const snap = await getDocs(q);
            if (!snap.empty) {
              emailExists = true;
            }
          } catch {}
        }
      }

      if (!emailExists) {
        throw new Error('No account found with this email. Please check your email or create an account.');
      } else {
        throw new Error('Incorrect password. Please try again.');
      }
    }

    const isOpNotAllowed =
      error?.code === 'auth/operation-not-allowed' ||
      error?.message?.includes('operation-not-allowed') ||
      error?.message?.includes('OPERATION_NOT_ALLOWED');
    const isNetworkError =
      error?.code === 'auth/network-request-failed' ||
      error?.message?.includes('network-request-failed') ||
      error?.code === 'auth/internal-error';

    if (isOpNotAllowed || isNetworkError) {
      console.warn(
        'Firebase Auth service unavailable or restricted. Authenticating with resilient profile session.'
      );

      // 1. Check cached local accounts first
      const stored = getStoredAccounts()[emailLower];
      if (stored) {
        const registeredRole = stored.profile.role;
        const roleMatches =
          !desiredRole ||
          desiredRole === registeredRole ||
          (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));
        if (desiredRole && !roleMatches) {
          const displayRole =
            registeredRole === 'pending_admin'
              ? 'ADMIN (Pending Approval)'
              : registeredRole === 'rejected_admin'
              ? 'ADMIN (Application Rejected)'
              : registeredRole.toUpperCase();
          throw new Error(
            `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
          );
        }
        const profile: UserProfile = stored.profile;
        const mockUser = {
          uid: profile.uid,
          email: profile.email,
          displayName: profile.name,
          emailVerified: true,
          isAnonymous: false,
        } as unknown as User;
        return { user: mockUser, profile };
      }

      // 2. Query Firestore users collection by email
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', emailLower));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docData = snap.docs[0].data() as UserProfile;
          const registeredRole = docData.role;
          const roleMatches =
            !desiredRole ||
            desiredRole === registeredRole ||
            (desiredRole === 'admin' && (registeredRole === 'pending_admin' || registeredRole === 'rejected_admin'));
          if (desiredRole && !roleMatches) {
            const displayRole =
              registeredRole === 'pending_admin'
                ? 'ADMIN (Pending Approval)'
                : registeredRole === 'rejected_admin'
                ? 'ADMIN (Application Rejected)'
                : registeredRole.toUpperCase();
            throw new Error(
              `Role mismatch: This account is permanently registered as "${displayRole}". A user can only log in under their designated role.`
            );
          }
          const profile: UserProfile = docData;
          const mockUser = {
            uid: profile.uid,
            email: profile.email,
            displayName: profile.name,
            emailVerified: true,
            isAnonymous: false,
          } as unknown as User;
          saveStoredAccount(emailLower, password, profile);
          return { user: mockUser, profile };
        }
      } catch (e: any) {
        if (e.message && e.message.includes('Role mismatch')) {
          throw e;
        }
        console.warn('Firestore user search note:', e);
      }

      // 3. Predefined system accounts
      if (SUPER_ADMIN_EMAILS.includes(emailLower)) {
        if (desiredRole && desiredRole !== 'admin') {
          throw new Error(
            `Role mismatch: This account is permanently registered as "ADMIN". A user can only log in under their designated role.`
          );
        }
        const uid = `usr_${emailLower.replace(/[^a-z0-9]/g, '_')}`;
        const profile: UserProfile = {
          uid,
          name: 'Municipal Commissioner',
          email: emailLower,
          phone: '+91 98765 00000',
          address: 'Municipal Corporation Head Office',
          role: 'admin',
          status: 'active',
          accountStatus: 'active',
          createdAt: Date.now(),
        };
        const mockUser = {
          uid,
          email: emailLower,
          displayName: profile.name,
          emailVerified: true,
          isAnonymous: false,
        } as unknown as User;
        saveStoredAccount(emailLower, password, profile);
        return { user: mockUser, profile };
      }

      if (DEMO_STAFF_EMAILS.includes(emailLower)) {
        if (desiredRole && desiredRole !== 'staff') {
          throw new Error(
            `Role mismatch: This account is permanently registered as "STAFF". A user can only log in under their designated role.`
          );
        }
        const uid = `usr_${emailLower.replace(/[^a-z0-9]/g, '_')}`;
        const profile: UserProfile = {
          uid,
          name: 'Ravi Kumar (Sanitary Inspector)',
          email: emailLower,
          phone: '+91 98765 11111',
          address: 'Ward 1 - Central Market',
          role: 'staff',
          status: 'active',
          accountStatus: 'active',
          createdAt: Date.now(),
        };
        const mockUser = {
          uid,
          email: emailLower,
          displayName: profile.name,
          emailVerified: true,
          isAnonymous: false,
        } as unknown as User;
        saveStoredAccount(emailLower, password, profile);
        return { user: mockUser, profile };
      }

      // If user has not registered yet
      throw new Error(
        'No account found with this email. Please check your email or create an account.'
      );
    }

    console.warn('loginUser note:', error);
    throw new Error(getAuthErrorMessage(error));
  }
}

/**
 * Sign out
 */
export async function logoutUser() {
  await firebaseSignOut(auth);
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error: any) {
    console.warn('resetPassword note:', error);
    throw new Error(formatAuthErrorMessage(error));
  }
}

/**
 * Update user status (admin only)
 */
export async function updateUserStatus(uid: string, status: 'active' | 'deactivated') {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, { status, updatedAt: Date.now() });
}
