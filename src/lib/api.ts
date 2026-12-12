import type {
  CampusObservation,
  Complaint,
  ComplaintStatus,
  ObservationCategory,
  ObservationIconKey,
  PublicStats,
  UserProfile,
  UserRole,
} from '../types.ts';

const TOKEN_STORAGE_KEY = 'campus_care_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data;
}

export async function fetchStats(): Promise<PublicStats> {
  return request<PublicStats>('/api/stats');
}

export async function fetchObservations(): Promise<CampusObservation[]> {
  const data = await request<{ observations: CampusObservation[] }>(
    '/api/observations',
  );
  return data.observations;
}

export async function createObservation(payload: {
  title: string;
  category: ObservationCategory;
  description: string;
  suggestedImprovement: string;
  locationHint: string;
  icon: ObservationIconKey;
}): Promise<CampusObservation> {
  const data = await request<{ observation: CampusObservation }>(
    '/api/observations',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return data.observation;
}

export async function updateObservation(
  id: string,
  payload: Partial<CampusObservation>,
): Promise<CampusObservation> {
  const data = await request<{ observation: CampusObservation }>(
    `/api/observations/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
  return data.observation;
}

export async function deleteObservation(id: string): Promise<void> {
  await request<{ ok: boolean }>(
    `/api/observations/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function loginUser(payload: {
  email: string;
  password: string;
  expectedRole?: UserRole;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  setStoredToken(data.token);
  return data;
}

export async function registerStudent(payload: {
  name: string;
  usn: string;
  email: string;
  department: string;
  semester: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  setStoredToken(data.token);
  return data;
}

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const data = await request<{ user: UserProfile }>('/api/auth/me');
    return data.user;
  } catch {
    setStoredToken(null);
    return null;
  }
}

export async function fetchComplaints(): Promise<Complaint[]> {
  const data = await request<{ complaints: Complaint[] }>('/api/complaints');
  return data.complaints;
}

export async function submitComplaint(payload: {
  title: string;
  category: ObservationCategory;
  description: string;
  location: string;
  observationId?: string;
  imageData?: string;
}): Promise<Complaint> {
  const data = await request<{ complaint: Complaint }>('/api/complaints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.complaint;
}

export async function updateComplaint(
  id: string,
  payload: {
    status?: ComplaintStatus;
    adminResponse?: string;
  },
): Promise<Complaint> {
  const data = await request<{ complaint: Complaint }>(
    `/api/complaints/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return data.complaint;
}
