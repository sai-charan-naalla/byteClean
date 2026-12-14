import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { StaffProfile, WardInfo } from '../types';

export const DEFAULT_WARDS: WardInfo[] = [
  { id: 'w1', name: 'Ward 1 - Central Market', code: 'W-01', zone: 'Central', lat: 17.3850, lng: 78.4867, description: 'Commercial dense sector' },
  { id: 'w2', name: 'Ward 2 - Green Meadows', code: 'W-02', zone: 'North', lat: 17.4125, lng: 78.4750, description: 'Residential township' },
  { id: 'w3', name: 'Ward 3 - Industrial Corridor', code: 'W-03', zone: 'East', lat: 17.3610, lng: 78.5320, description: 'Manufacturing & logistics hub' },
  { id: 'w4', name: 'Ward 4 - Lake View Colony', code: 'W-04', zone: 'West', lat: 17.4399, lng: 78.3908, description: 'Waterfront residential sector' },
  { id: 'w5', name: 'Ward 5 - Railway Station Area', code: 'W-05', zone: 'South', lat: 17.3713, lng: 78.4738, description: 'Transit hub & heavy footfall' },
  { id: 'w6', name: 'Ward 6 - University Town', code: 'W-06', zone: 'Central', lat: 17.4260, lng: 78.5290, description: 'Educational & student campuses' },
];

export const INITIAL_STAFF_MEMBERS: Omit<StaffProfile, 'id'>[] = [
  {
    staffId: 'STF-001',
    name: 'Ravi Kumar',
    email: 'staff@example.com',
    phone: '+91 98765 43210',
    department: 'Sanitation & Solid Waste',
    designation: 'Senior Sanitary Inspector',
    ward: 'Ward 1 - Central Market',
    status: 'active',
    createdAt: Date.now() - 30 * 86400000,
  },
  {
    staffId: 'STF-002',
    name: 'Priya Sharma',
    email: 'priya.sanitation@byteclean.gov',
    phone: '+91 98765 43211',
    department: 'Solid Waste Management',
    designation: 'Field Sanitation Officer',
    ward: 'Ward 2 - Green Meadows',
    status: 'active',
    createdAt: Date.now() - 25 * 86400000,
  },
  {
    staffId: 'STF-003',
    name: 'Manoj Singh',
    email: 'manoj.waste@byteclean.gov',
    phone: '+91 98765 43212',
    department: 'Drainage & Cleanliness',
    designation: 'Rapid Response Worker',
    ward: 'Ward 3 - Industrial Corridor',
    status: 'active',
    createdAt: Date.now() - 20 * 86400000,
  },
  {
    staffId: 'STF-004',
    name: 'Anjali Verma',
    email: 'anjali.byteclean@gov.in',
    phone: '+91 98765 43213',
    department: 'Sanitation & Health',
    designation: 'Ward Supervisor',
    ward: 'Ward 4 - Lake View Colony',
    status: 'active',
    createdAt: Date.now() - 15 * 86400000,
  },
  {
    staffId: 'STF-005',
    name: 'Suresh Reddy',
    email: 'suresh.sanitation@byteclean.gov',
    phone: '+91 98765 43214',
    department: 'Sanitation & Solid Waste',
    designation: 'Field Sanitary Inspector',
    ward: 'Ward 5 - Railway Station Area',
    status: 'active',
    createdAt: Date.now() - 10 * 86400000,
  },
  {
    staffId: 'STF-006',
    name: 'Neha Kulkarni',
    email: 'neha.byteclean@gov.in',
    phone: '+91 98765 43215',
    department: 'Solid Waste Management',
    designation: 'Ward Supervisor',
    ward: 'Ward 6 - University Town',
    status: 'active',
    createdAt: Date.now() - 5 * 86400000,
  },
];

/**
 * Seed master staff and wards if database is clean
 */
export async function seedInitialMunicipalData() {
  try {
    // Only attempt seed if a user is authenticated (prevents guest permission denied errors)
    if (!auth.currentUser) {
      return;
    }

    const staffRef = collection(db, 'staff');
    const staffSnap = await getDocs(staffRef);
    if (staffSnap.empty) {
      for (const stf of INITIAL_STAFF_MEMBERS) {
        const d = doc(staffRef);
        await setDoc(d, { ...stf, id: d.id });
      }
    }

    const wardsRef = collection(db, 'wards');
    const wardsSnap = await getDocs(wardsRef);
    if (wardsSnap.empty) {
      for (const ward of DEFAULT_WARDS) {
        const d = doc(wardsRef, ward.id);
        await setDoc(d, ward);
      }
    }
  } catch (err) {
    console.warn('Municipal data bootstrap note:', err);
  }
}

/**
 * Get the designated staff officer assigned to a specific ward/area
 */
export async function getStaffForWard(wardName: string): Promise<StaffProfile | null> {
  try {
    const staffRef = collection(db, 'staff');
    const q = query(staffRef, where('ward', '==', wardName), where('status', '==', 'active'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { ...(d.data() as StaffProfile), id: d.id };
    }
  } catch (err) {
    console.warn('getStaffForWard error:', err);
  }

  // Fallback to initial mapped staff
  const fallback = INITIAL_STAFF_MEMBERS.find((s) => s.ward === wardName);
  if (fallback) {
    return { ...fallback, id: fallback.staffId };
  }
  return null;
}

/**
 * Update a staff member's assigned area/ward and sync across staff and user collections
 */
export async function updateStaffAssignedWard(
  staffIdOrUid: string,
  newWard: string,
  staffName?: string
): Promise<void> {
  try {
    // 1. Update in staff collection if document matches ID or UID
    const staffRef = collection(db, 'staff');
    const snap = await getDocs(staffRef);
    let updated = false;

    for (const docSnap of snap.docs) {
      const data = docSnap.data() as StaffProfile;
      if (
        docSnap.id === staffIdOrUid ||
        data.uid === staffIdOrUid ||
        data.staffId === staffIdOrUid ||
        (staffName && data?.name && data.name.toLowerCase() === staffName.toLowerCase())
      ) {
        await updateDoc(docSnap.ref, { ward: newWard, updatedAt: Date.now() });
        updated = true;
      }
    }

    if (!updated && staffIdOrUid) {
      // Direct doc reference set
      const directRef = doc(db, 'staff', staffIdOrUid);
      await setDoc(directRef, { ward: newWard, updatedAt: Date.now() }, { merge: true });
    }

    // 2. Also update in users collection if this is an authenticated user UID
    try {
      const userRef = doc(db, 'users', staffIdOrUid);
      await setDoc(userRef, { address: newWard, updatedAt: Date.now() }, { merge: true });
    } catch {
      // Ignored if not a direct user doc
    }
  } catch (err) {
    console.warn('Error updating staff assigned ward note:', err);
    throw err;
  }
}

/**
 * Staff management CRUD
 */
export async function getAllStaff(): Promise<StaffProfile[]> {
  const staffRef = collection(db, 'staff');
  const snap = await getDocs(staffRef);
  if (snap.empty) {
    return INITIAL_STAFF_MEMBERS.map((s, idx) => ({ ...s, id: `stf-doc-${idx}` }));
  }
  return snap.docs.map((d) => {
    const data = d.data() as StaffProfile;
    return { ...data, id: d.id };
  });
}

export async function addStaffMember(data: Omit<StaffProfile, 'id' | 'createdAt'>): Promise<StaffProfile> {
  const staffRef = collection(db, 'staff');
  const newDoc = doc(staffRef);
  const staffObj: StaffProfile = {
    ...data,
    id: newDoc.id,
    createdAt: Date.now(),
  };
  await setDoc(newDoc, staffObj);
  return staffObj;
}

export async function updateStaffMember(id: string, updates: Partial<StaffProfile>) {
  const docRef = doc(db, 'staff', id);
  await updateDoc(docRef, updates);
}

export async function deleteStaffMember(id: string) {
  const docRef = doc(db, 'staff', id);
  await deleteDoc(docRef);
}
