import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  Complaint,
  ComplaintHistoryItem,
  ComplaintStatus,
  ComplaintCategory,
  EvidenceFile,
  StaffProfile,
  AppNotification,
} from '../types';
import { getStaffForWard } from './staffService';

/**
 * Generate standardized Complaint ID e.g. CMP-2026-00045
 */
export function generateComplaintId(): string {
  const currentYear = new Date().getFullYear();
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  return `CMP-${currentYear}-${randomSuffix}`;
}

export interface CreateComplaintParams {
  citizenId: string;
  citizenName: string;
  citizenPhone: string;
  citizenEmail?: string;
  category: ComplaintCategory;
  otherIssue?: string;
  description: string;
  address: string;
  ward: string;
  latitude: number;
  longitude: number;
  placeId?: string;
  citizenEvidence: EvidenceFile[];
}

/**
 * Create a new complaint with automatic staff mapping based on ward
 */
export async function createComplaint(params: CreateComplaintParams): Promise<Complaint> {
  const complaintId = generateComplaintId();
  const complaintsRef = collection(db, 'complaints');
  const newDocRef = doc(complaintsRef);

  // Attempt automatic staff assignment based on ward matching
  let assignedStaffId: string | undefined = undefined;
  let assignedStaffName: string | undefined = undefined;
  let status: ComplaintStatus = 'Pending';

  try {
    const staffRef = collection(db, 'staff');
    const staffQuery = query(staffRef, where('ward', '==', params.ward), where('status', '==', 'active'));
    const staffSnap = await getDocs(staffQuery);

    if (!staffSnap.empty) {
      // Pick first active staff assigned to this ward or one with lowest workload
      const staffList = staffSnap.docs.map((d) => {
        const data = d.data() as StaffProfile;
        return { ...data, id: d.id };
      });
      const selectedStaff = staffList[0];
      if (selectedStaff) {
        assignedStaffId = selectedStaff.staffId || selectedStaff.id;
        assignedStaffName = selectedStaff.name;
        status = 'Assigned';
      }
    } else {
      // Check fallback designated staff for this area
      const fallbackStaff = await getStaffForWard(params.ward);
      if (fallbackStaff) {
        assignedStaffId = fallbackStaff.staffId || fallbackStaff.id;
        assignedStaffName = fallbackStaff.name;
        status = 'Assigned';
      }
    }
  } catch (err) {
    console.warn('Auto staff mapping check:', err);
    // Ensure fallback even on error
    const fallbackStaff = await getStaffForWard(params.ward);
    if (fallbackStaff) {
      assignedStaffId = fallbackStaff.staffId || fallbackStaff.id;
      assignedStaffName = fallbackStaff.name;
      status = 'Assigned';
    }
  }

  const now = Date.now();
  const complaintData: Complaint = {
    id: newDocRef.id,
    complaintId,
    citizenId: params.citizenId,
    citizenName: params.citizenName,
    citizenPhone: params.citizenPhone,
    citizenEmail: params.citizenEmail || '',
    category: params.category,
    ...(params.otherIssue ? { otherIssue: params.otherIssue } : {}),
    description: params.description,
    location: {
      address: params.address,
      latitude: params.latitude,
      longitude: params.longitude,
      placeId: params.placeId || '',
    },
    address: params.address,
    ward: params.ward,
    latitude: params.latitude,
    longitude: params.longitude,
    status,
    assignedStaffId,
    assignedStaffName,
    citizenEvidence: params.citizenEvidence,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(newDocRef, complaintData);

  // Log audit history
  await addComplaintHistory({
    complaintId,
    action: 'Complaint Submitted',
    performedBy: params.citizenName,
    performedByRole: 'citizen',
    timestamp: now,
    description: `Complaint submitted under category "${params.category}" in ${params.ward}.`,
  });

  if (assignedStaffId && assignedStaffName) {
    await addComplaintHistory({
      complaintId,
      action: 'Automatic Staff Assignment',
      performedBy: 'System Auto-Dispatcher',
      performedByRole: 'system',
      timestamp: now + 500,
      description: `Mapped automatically to ${assignedStaffName} (${assignedStaffId}) for ${params.ward}.`,
    });

    // Notify citizen
    await createNotification({
      userId: params.citizenId,
      title: 'Complaint Assigned',
      message: `Your complaint ${complaintId} has been mapped to field staff ${assignedStaffName}.`,
      complaintId,
    });
  } else {
    // Notify admin
    await createNotification({
      userId: 'admin',
      title: 'New Complaint Pending Assignment',
      message: `New complaint ${complaintId} logged in ${params.ward} awaits assignment.`,
      complaintId,
    });
  }

  return complaintData;
}

/**
 * Assign staff manually (Admin)
 */
export async function assignStaffToComplaint(
  docId: string,
  staff: StaffProfile,
  assignedByAdminName: string
) {
  const docRef = doc(db, 'complaints', docId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Complaint not found');
  const complaint = snap.data() as Complaint;

  const now = Date.now();
  await updateDoc(docRef, {
    assignedStaffId: staff.staffId,
    assignedStaffName: staff.name,
    status: 'Assigned',
    updatedAt: now,
  });

  await addComplaintHistory({
    complaintId: complaint.complaintId,
    action: 'Staff Assigned',
    performedBy: assignedByAdminName,
    performedByRole: 'admin',
    timestamp: now,
    description: `Assigned to ${staff.name} (${staff.department} - ${staff.ward}).`,
  });

  // Notify citizen
  await createNotification({
    userId: complaint.citizenId,
    title: 'Complaint Assigned',
    message: `Your complaint ${complaint.complaintId} has been assigned to municipal officer ${staff.name}.`,
    complaintId: complaint.complaintId,
  });

  // Notify staff if UID available
  if (staff.uid) {
    await createNotification({
      userId: staff.uid,
      title: 'New Complaint Assignment',
      message: `You have been assigned complaint ${complaint.complaintId} in ${complaint.ward}.`,
      complaintId: complaint.complaintId,
    });
  }
}

/**
 * Staff starts work: Assigned -> In Progress
 */
export async function staffStartWork(
  docId: string,
  staffName: string,
  staffId: string
) {
  const docRef = doc(db, 'complaints', docId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Complaint not found');
  const complaint = snap.data() as Complaint;

  const now = Date.now();
  await updateDoc(docRef, {
    status: 'In Progress',
    updatedAt: now,
  });

  await addComplaintHistory({
    complaintId: complaint.complaintId,
    action: 'Staff Started Work',
    performedBy: staffName,
    performedByRole: 'staff',
    timestamp: now,
    description: `Field officer ${staffName} (${staffId}) has commenced cleanup and remediation work.`,
  });

  // Notify citizen
  await createNotification({
    userId: complaint.citizenId,
    title: 'Work In Progress',
    message: `Municipal officer ${staffName} has begun work on your complaint ${complaint.complaintId}.`,
    complaintId: complaint.complaintId,
  });
}

/**
 * Staff resolves complaint with proof: In Progress -> Resolved
 */
export async function staffResolveComplaint(
  docId: string,
  staffName: string,
  staffId: string,
  resolutionDescription: string,
  resolutionEvidence: EvidenceFile[]
) {
  const docRef = doc(db, 'complaints', docId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Complaint not found');
  const complaint = snap.data() as Complaint;

  const now = Date.now();
  await updateDoc(docRef, {
    status: 'Resolved',
    resolutionDescription,
    resolutionEvidence,
    resolvedAt: now,
    updatedAt: now,
  });

  await addComplaintHistory({
    complaintId: complaint.complaintId,
    action: 'Issue Resolved',
    performedBy: staffName,
    performedByRole: 'staff',
    timestamp: now,
    description: `Remediation completed. Resolution notes: "${resolutionDescription}". ${resolutionEvidence.length} verification file(s) attached.`,
  });

  // Notify citizen
  await createNotification({
    userId: complaint.citizenId,
    title: 'Complaint Resolved 🎉',
    message: `Your garbage complaint ${complaint.complaintId} has been successfully resolved! You can review the inspection evidence.`,
    complaintId: complaint.complaintId,
    type: 'success',
  });
}

/**
 * Admin or Staff updates status or rejects
 */
export async function updateComplaintStatus(
  docId: string,
  newStatus: ComplaintStatus,
  performedBy: string,
  performedByRole: 'admin' | 'staff',
  note?: string
) {
  const docRef = doc(db, 'complaints', docId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Complaint not found');
  const complaint = snap.data() as Complaint;

  const now = Date.now();
  const updatePayload: Record<string, any> = {
    status: newStatus,
    updatedAt: now,
  };
  if (newStatus === 'Rejected' && note) {
    updatePayload.rejectionReason = note;
  }
  if (newStatus === 'Resolved') {
    updatePayload.resolvedAt = now;
  }

  await updateDoc(docRef, updatePayload);

  await addComplaintHistory({
    complaintId: complaint.complaintId,
    action: `Status Changed to ${newStatus}`,
    performedBy,
    performedByRole,
    timestamp: now,
    description: note || `Status updated from ${complaint.status} to ${newStatus}.`,
  });

  await createNotification({
    userId: complaint.citizenId,
    title: `Status Updated: ${newStatus}`,
    message: `Complaint ${complaint.complaintId} is now marked as ${newStatus}.${note ? ` Reason: ${note}` : ''}`,
    complaintId: complaint.complaintId,
  });
}

/**
 * Add an audit timeline item
 */
export async function addComplaintHistory(item: ComplaintHistoryItem) {
  const historyRef = collection(db, 'complaintHistory');
  const newDoc = doc(historyRef);
  await setDoc(newDoc, { ...item, id: newDoc.id });
}

/**
 * Fetch audit timeline for a complaint
 */
export async function getComplaintHistory(complaintId: string): Promise<ComplaintHistoryItem[]> {
  const historyRef = collection(db, 'complaintHistory');
  const q = query(historyRef, where('complaintId', '==', complaintId));
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ComplaintHistoryItem) }));
  return items.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * In-app notification creation
 */
export async function createNotification(params: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) {
  try {
    const notifsRef = collection(db, 'notifications');
    const newDoc = doc(notifsRef);
    await setDoc(newDoc, {
      ...params,
      id: newDoc.id,
      read: false,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.warn('Notification log skipped:', err);
  }
}

/**
 * Automatically map all pending or unassigned complaints in an area/ward to a staff officer
 */
export async function mapPendingWardComplaintsToStaff(
  wardName: string,
  staff: StaffProfile
): Promise<number> {
  try {
    const complaintsRef = collection(db, 'complaints');
    const q = query(complaintsRef, where('ward', '==', wardName));
    const snap = await getDocs(q);
    let count = 0;
    const now = Date.now();

    for (const d of snap.docs) {
      const c = d.data() as Complaint;
      // If unassigned or pending, map to this staff member
      if (!c.assignedStaffId || c.status === 'Pending' || c.assignedStaffName === 'Unassigned') {
        const staffIdVal = staff.staffId || staff.id;
        await updateDoc(d.ref, {
          assignedStaffId: staffIdVal,
          assignedStaffName: staff.name,
          status: 'Assigned',
          updatedAt: now,
        });

        await addComplaintHistory({
          complaintId: c.complaintId,
          action: 'Area Staff Mapping',
          performedBy: staff.name,
          performedByRole: 'staff',
          timestamp: now,
          description: `Automatically mapped to designated area sanitary officer ${staff.name} (${staffIdVal}) for ${wardName}.`,
        });

        count++;
      }
    }

    if (count > 0) {
      await createNotification({
        userId: staff.id || staff.uid || staff.staffId,
        title: 'Complaints Mapped to Your Area',
        message: `${count} pending complaint(s) in ${wardName} have been mapped to your roster.`,
        type: 'info',
        complaintId: wardName,
      });
    }

    return count;
  } catch (err) {
    console.warn('mapPendingWardComplaintsToStaff note:', err);
    throw err;
  }
}
