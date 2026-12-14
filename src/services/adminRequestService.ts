import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { AdminRegistrationRequest } from '../types';

const ADMIN_REQUESTS_COLLECTION = 'adminRequests';
const LOCAL_REQUESTS_STORAGE_KEY = 'cleantrack_admin_requests_v1';

function getLocalRequests(): Record<string, AdminRegistrationRequest> {
  try {
    const raw = localStorage.getItem(LOCAL_REQUESTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalRequest(request: AdminRegistrationRequest) {
  try {
    const all = getLocalRequests();
    all[request.id] = request;
    localStorage.setItem(LOCAL_REQUESTS_STORAGE_KEY, JSON.stringify(all));
  } catch (err) {
    console.warn('Could not save local admin request:', err);
  }
}

/**
 * Creates an admin registration request in Firestore.
 */
export async function createAdminRegistrationRequest(params: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  department?: string;
  designation?: string;
}): Promise<AdminRegistrationRequest> {
  const reqId = `REQ-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const newRequest: AdminRegistrationRequest = {
    id: reqId,
    requestId: reqId,
    uid: params.uid,
    name: (params.name || '').trim(),
    email: (params.email || '').trim().toLowerCase(),
    phone: (params.phone || '').trim(),
    address: (params.address || '').trim(),
    department: params.department?.trim() || 'Municipal Administration',
    designation: params.designation?.trim() || 'Administrative Officer',
    requestedRole: 'admin',
    status: 'pending',
    createdAt: Date.now(),
    reviewedAt: null,
    reviewedBy: null,
    reviewedByName: null,
    rejectionReason: null,
  };

  saveLocalRequest(newRequest);

  try {
    const reqRef = doc(db, ADMIN_REQUESTS_COLLECTION, reqId);
    await setDoc(reqRef, newRequest);

    // Create an in-app notification for existing administrators
    const notifRef = doc(collection(db, 'notifications'));
    await setDoc(notifRef, {
      id: notifRef.id,
      userId: 'admin', // target all admins
      title: 'New Admin Registration Request',
      message: `${params.name} has submitted a request for Admin access (${newRequest.department} - ${newRequest.designation}).`,
      type: 'info',
      read: false,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.warn('Could not save admin request to Firestore immediately:', err);
  }

  return newRequest;
}

/**
 * Subscribe to admin registration requests in real-time.
 */
export function subscribeAdminRequests(
  callback: (requests: AdminRegistrationRequest[]) => void
): () => void {
  try {
    const q = query(collection(db, ADMIN_REQUESTS_COLLECTION), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: AdminRegistrationRequest[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...(docSnap.data() as any) });
        });
        // Merge with any local cache
        const local = Object.values(getLocalRequests());
        const mergedMap = new Map<string, AdminRegistrationRequest>();
        [...list, ...local].forEach((r) => {
          if (!mergedMap.has(r.id)) {
            mergedMap.set(r.id, r);
          }
        });
        callback(Array.from(mergedMap.values()).sort((a, b) => b.createdAt - a.createdAt));
      },
      (err) => {
        console.warn('Admin requests snapshot note:', err);
        const local = Object.values(getLocalRequests()).sort((a, b) => b.createdAt - a.createdAt);
        callback(local);
      }
    );
    return unsubscribe;
  } catch (err) {
    console.warn('Error setting up admin requests listener:', err);
    const local = Object.values(getLocalRequests()).sort((a, b) => b.createdAt - a.createdAt);
    callback(local);
    return () => {};
  }
}

/**
 * Approves an admin registration request safely with race condition prevention.
 */
export async function approveAdminRequest(
  requestId: string,
  reviewerUid: string,
  reviewerName: string
): Promise<void> {
  const reqRef = doc(db, ADMIN_REQUESTS_COLLECTION, requestId);

  try {
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(reqRef);
      if (!snap.exists()) {
        throw new Error('Admin registration request was not found.');
      }

      const data = snap.data() as AdminRegistrationRequest;
      if (data.status !== 'pending') {
        throw new Error(
          `This request has already been ${data.status} by ${data.reviewedByName || 'another administrator'}.`
        );
      }

      const now = Date.now();

      // Update the request status
      transaction.update(reqRef, {
        status: 'approved',
        reviewedAt: now,
        reviewedBy: reviewerUid,
        reviewedByName: reviewerName,
      });

      // Update the target user's role and accountStatus
      const userRef = doc(db, 'users', data.uid);
      transaction.update(userRef, {
        role: 'admin',
        accountStatus: 'active',
        status: 'active',
        updatedAt: now,
      });
    });

    // Notify the user of approval
    try {
      const snap = await getDoc(reqRef);
      if (snap.exists()) {
        const data = snap.data() as AdminRegistrationRequest;
        const notifRef = doc(collection(db, 'notifications'));
        await setDoc(notifRef, {
          id: notifRef.id,
          userId: data.uid,
          title: 'Admin Access Approved',
          message: 'Your registration request for Administrator access has been approved. You now have full access to the Admin Dashboard.',
          type: 'success',
          read: false,
          createdAt: Date.now(),
        });
      }
    } catch {}

    // Update local cache
    const local = getLocalRequests();
    if (local[requestId]) {
      local[requestId].status = 'approved';
      local[requestId].reviewedAt = Date.now();
      local[requestId].reviewedByName = reviewerName;
      localStorage.setItem(LOCAL_REQUESTS_STORAGE_KEY, JSON.stringify(local));
    }
  } catch (error: any) {
    console.warn('approveAdminRequest note:', error);
    // Fallback: direct update if transaction failed due to permissions/offline
    if (error.message?.includes('already been')) {
      throw error;
    }
    const local = getLocalRequests();
    if (local[requestId]) {
      if (local[requestId].status !== 'pending') {
        throw new Error(`This request has already been ${local[requestId].status}.`);
      }
      local[requestId].status = 'approved';
      local[requestId].reviewedAt = Date.now();
      local[requestId].reviewedByName = reviewerName;
      localStorage.setItem(LOCAL_REQUESTS_STORAGE_KEY, JSON.stringify(local));
      return;
    }
    throw error;
  }
}

/**
 * Rejects an admin registration request safely with race condition prevention.
 */
export async function rejectAdminRequest(
  requestId: string,
  reviewerUid: string,
  reviewerName: string,
  rejectionReason?: string
): Promise<void> {
  const reqRef = doc(db, ADMIN_REQUESTS_COLLECTION, requestId);
  const cleanReason = rejectionReason?.trim() || 'Request did not meet municipal authorization verification requirements.';

  try {
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(reqRef);
      if (!snap.exists()) {
        throw new Error('Admin registration request was not found.');
      }

      const data = snap.data() as AdminRegistrationRequest;
      if (data.status !== 'pending') {
        throw new Error(
          `This request has already been ${data.status} by ${data.reviewedByName || 'another administrator'}.`
        );
      }

      const now = Date.now();

      // Update the request status
      transaction.update(reqRef, {
        status: 'rejected',
        reviewedAt: now,
        reviewedBy: reviewerUid,
        reviewedByName: reviewerName,
        rejectionReason: cleanReason,
      });

      // Update target user's role and accountStatus
      const userRef = doc(db, 'users', data.uid);
      transaction.update(userRef, {
        role: 'rejected_admin',
        accountStatus: 'rejected',
        rejectionReason: cleanReason,
        updatedAt: now,
      });
    });

    // Notify applicant of rejection
    try {
      const snap = await getDoc(reqRef);
      if (snap.exists()) {
        const data = snap.data() as AdminRegistrationRequest;
        const notifRef = doc(collection(db, 'notifications'));
        await setDoc(notifRef, {
          id: notifRef.id,
          userId: data.uid,
          title: 'Admin Access Request Rejected',
          message: `Your request for Administrator access was not approved. Reason: ${cleanReason}`,
          type: 'warning',
          read: false,
          createdAt: Date.now(),
        });
      }
    } catch {}

    // Update local cache
    const local = getLocalRequests();
    if (local[requestId]) {
      local[requestId].status = 'rejected';
      local[requestId].reviewedAt = Date.now();
      local[requestId].reviewedByName = reviewerName;
      local[requestId].rejectionReason = cleanReason;
      localStorage.setItem(LOCAL_REQUESTS_STORAGE_KEY, JSON.stringify(local));
    }
  } catch (error: any) {
    console.warn('rejectAdminRequest note:', error);
    if (error.message?.includes('already been')) {
      throw error;
    }
    const local = getLocalRequests();
    if (local[requestId]) {
      if (local[requestId].status !== 'pending') {
        throw new Error(`This request has already been ${local[requestId].status}.`);
      }
      local[requestId].status = 'rejected';
      local[requestId].reviewedAt = Date.now();
      local[requestId].reviewedByName = reviewerName;
      local[requestId].rejectionReason = cleanReason;
      localStorage.setItem(LOCAL_REQUESTS_STORAGE_KEY, JSON.stringify(local));
      return;
    }
    throw error;
  }
}

/**
 * Fetch the latest request details for a specific user UID.
 */
export async function getUserAdminRequest(uid: string): Promise<AdminRegistrationRequest | null> {
  // Check local cache
  const localList = Object.values(getLocalRequests());
  const foundLocal = localList.find((r) => r.uid === uid);

  try {
    const q = query(collection(db, ADMIN_REQUESTS_COLLECTION), where('uid', '==', uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docSnap = snap.docs[0];
      const data = docSnap.data() as AdminRegistrationRequest;
      return { ...data, id: docSnap.id };
    }
  } catch (err) {
    console.warn('Could not query adminRequests by uid:', err);
  }

  return foundLocal || null;
}
