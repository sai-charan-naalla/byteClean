export type UserRole = 'admin' | 'staff' | 'citizen' | 'pending_admin' | 'rejected_admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  status: 'active' | 'deactivated';
  accountStatus?: 'active' | 'pending' | 'rejected';
  rejectionReason?: string;
  ward?: string;
  department?: string;
  designation?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface AdminRegistrationRequest {
  id: string; // Document ID
  requestId?: string;
  uid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  department?: string;
  designation?: string;
  requestedRole: 'admin';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  reviewedAt?: number | null;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  rejectionReason?: string | null;
}

export interface StaffProfile {
  id: string; // Document ID
  uid?: string; // Auth UID if associated
  staffId: string; // STF001
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  ward: string;
  status: 'active' | 'inactive';
  createdAt: number;
  assignedCount?: number;
  resolvedCount?: number;
}

export type ComplaintCategory =
  | 'Garbage Dump'
  | 'Overflowing Dustbin'
  | 'Waste Collection Not Done'
  | 'Roadside Garbage'
  | 'Plastic Waste'
  | 'Drainage/Waste Issue'
  | 'Other'
  | 'Others';

export type ComplaintStatus =
  | 'Pending'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface EvidenceFile {
  fileName: string;
  fileType: string;
  fileSize: number;
  storagePath?: string;
  downloadURL: string;
  uploadedBy: string;
  uploadedAt: number;
}

export interface ComplaintLocation {
  address: string;
  latitude: number;
  longitude: number;
  placeId?: string;
}

export interface Complaint {
  id: string; // Firestore document ID
  complaintId: string; // CMP-2026-00001
  citizenId: string;
  citizenName: string;
  citizenPhone: string;
  citizenEmail?: string;
  category: ComplaintCategory;
  otherIssue?: string;
  description: string;
  location?: ComplaintLocation;
  address: string;
  ward: string;
  latitude: number;
  longitude: number;
  status: ComplaintStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  citizenEvidence: EvidenceFile[];
  resolutionEvidence?: EvidenceFile[];
  resolutionDescription?: string;
  rejectionReason?: string;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
}

export interface ComplaintHistoryItem {
  id?: string;
  complaintId: string;
  action: string;
  performedBy: string;
  performedByRole: UserRole | 'system';
  timestamp: number;
  description: string;
}

export interface AppNotification {
  id: string;
  userId: string; // specific user UID or 'all'
  title: string;
  message: string;
  complaintId?: string;
  read: boolean;
  createdAt: number;
  type?: 'info' | 'success' | 'warning' | 'alert';
}

export interface WardInfo {
  id: string;
  name: string;
  code: string;
  zone: string;
  lat: number;
  lng: number;
  description: string;
}
