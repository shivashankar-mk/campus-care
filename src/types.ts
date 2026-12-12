export type UserRole = 'student' | 'admin';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Resolved';

export type ObservationCategory =
  | 'Infrastructure'
  | 'IT & Connectivity'
  | 'Classroom & Labs'
  | 'Transport'
  | 'Hygiene & Waste'
  | 'Campus Safety'
  | 'Student Amenities';

export type ObservationIconKey =
  | 'droplets'
  | 'wallpaper'
  | 'wifi'
  | 'trophy'
  | 'projector'
  | 'bus'
  | 'trash'
  | 'utensils'
  | 'alert'
  | 'armchair'
  | 'building';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  usn?: string;
  department: string;
  semester?: string;
}

export interface StoredUser extends UserProfile {
  passwordHash: string;
  createdAt: string;
}

export interface CampusObservation {
  id: string;
  number: number;
  title: string;
  category: ObservationCategory;
  description: string;
  suggestedImprovement: string;
  icon: ObservationIconKey;
  locationHint: string;
  updatedAt: string;
}

export interface ComplaintTimelineEntry {
  status: ComplaintStatus;
  note: string;
  timestamp: string;
  actor: string;
}

export interface Complaint {
  id: string;
  referenceCode: string;
  studentId: string;
  studentName: string;
  studentUsn: string;
  studentEmail: string;
  observationId?: string;
  category: ObservationCategory;
  title: string;
  description: string;
  location: string;
  imageData?: string;
  status: ComplaintStatus;
  adminResponse?: string;
  respondedBy?: string;
  createdAt: string;
  updatedAt: string;
  timeline: ComplaintTimelineEntry[];
}

export interface PublicStats {
  totalObservations: number;
  totalComplaints: number;
  pendingReview: number;
  inProgress: number;
  resolvedComplaints: number;
}
