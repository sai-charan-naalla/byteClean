import { Complaint, StaffProfile, UserProfile } from '../../types';
import { DEFAULT_WARDS } from '../../services/staffService';

/**
 * Checks whether a given complaint is assigned to the specified staff member.
 * Checks staffId, staff document id, user UID, officer name, and email.
 */
export function isStaffAssignedToComplaint(
  c: Complaint,
  staffRecord: StaffProfile | null,
  userUid?: string,
  profileName?: string,
  staffEmail?: string
): boolean {
  if (!c) return false;

  const staffId = (staffRecord?.staffId || '').toLowerCase().trim();
  const staffDocId = (staffRecord?.id || '').toLowerCase().trim();
  const uid = (userUid || '').toLowerCase().trim();
  const staffName = (staffRecord?.name || '').toLowerCase().trim();
  const profName = (profileName || '').toLowerCase().trim();
  const email = (staffEmail || '').toLowerCase().trim();

  const cStaffId = (c.assignedStaffId || '').toLowerCase().trim();
  const cStaffName = (c.assignedStaffName || '').toLowerCase().trim();
  const cStaffEmail = ((c as any).assignedStaffEmail || '').toLowerCase().trim();

  // 1. Direct ID matching (staffId, Firestore doc id, or auth UID)
  if (cStaffId && (cStaffId === staffId || cStaffId === staffDocId || cStaffId === uid)) {
    return true;
  }

  // 2. Direct Name matching
  if (cStaffName && (cStaffName === staffName || cStaffName === profName)) {
    return true;
  }

  // 3. Direct Email matching
  if (cStaffEmail && email && cStaffEmail === email) {
    return true;
  }

  // 4. Ward assignment match: if the complaint is in this staff member's operational ward
  // and has not been explicitly assigned to another officer
  if (staffRecord?.ward && c.ward === staffRecord.ward) {
    if (cStaffName === staffName || cStaffName === profName || cStaffId === staffId) {
      return true;
    }
    // If complaint is in this ward and has no conflicting staff assigned
    if (!cStaffId && (!cStaffName || cStaffName === 'unassigned')) {
      return true;
    }
  }

  return false;
}

/**
 * Finds or synthesizes the staff profile record for the authenticated user.
 */
export function findOrCreateStaffRecord(
  allStaff: StaffProfile[],
  profile: UserProfile | null,
  userUid?: string,
  userEmail?: string
): StaffProfile {
  const staffEmail = profile?.email || userEmail || '';
  const match = allStaff.find(
    (s) =>
      (staffEmail && s?.email && s.email.toLowerCase() === staffEmail.toLowerCase()) ||
      (profile?.name && s?.name && s.name.toLowerCase() === profile.name.toLowerCase()) ||
      (userUid && s?.uid === userUid)
  );

  const preferredWard = profile?.address?.startsWith('Ward')
    ? profile.address
    : match?.ward || DEFAULT_WARDS[0].name;

  if (match) {
    return { ...match, ward: preferredWard };
  }

  return {
    id: userUid || 'stf-current',
    uid: userUid,
    staffId: `STF-${(userUid || '001').substring(0, 5).toUpperCase()}`,
    name: profile?.name || 'Municipal Officer',
    email: staffEmail || 'staff@byteclean.gov',
    phone: profile?.phone || '+91 98765 00000',
    department: 'Sanitation & Solid Waste',
    designation: 'Field Sanitary Inspector',
    ward: preferredWard,
    status: 'active',
    createdAt: Date.now(),
  };
}
