import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import {
  INITIAL_COMPLAINTS,
  INITIAL_OBSERVATIONS,
  COMPLAINT_STATUSES,
  OBSERVATION_CATEGORIES,
} from './src/data/seedData.ts';
import type {
  CampusObservation,
  Complaint,
  ComplaintStatus,
  ObservationCategory,
  ObservationIconKey,
  StoredUser,
  UserProfile,
  UserRole,
} from './src/types.ts';

dotenv.config();

interface DatabaseSchema {
  users: StoredUser[];
  observations: CampusObservation[];
  complaints: Complaint[];
}

interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.CAMPUS_CARE_DATA_DIR?.trim()
  ? path.resolve(process.env.CAMPUS_CARE_DATA_DIR.trim())
  : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'campus-care-db.json');

const DEMO_FALLBACK_SECRET = 'campus-care-jain-fet-ctis-2026-demo-secret';
const configuredSecret = process.env.CAMPUS_CARE_SECRET?.trim();
if (
  process.env.NODE_ENV === 'production' &&
  (!configuredSecret || configuredSecret === DEMO_FALLBACK_SECRET)
) {
  throw new Error(
    'CAMPUS_CARE_SECRET environment variable must be set to a non-default secret in production.',
  );
}
const TOKEN_SECRET = configuredSecret || DEMO_FALLBACK_SECRET;

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function toUserProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    usn: user.usn,
    department: user.department,
    semester: user.semester,
  };
}

function createToken(user: UserProfile): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token: string): { sub: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { sub: string; role: UserRole; exp: number };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

function createInitialDatabase(): DatabaseSchema {
  const now = '2026-09-01T09:00:00.000Z';
  const defaultUsers: StoredUser[] = [
    {
      id: 'stu-shivashankar',
      name: 'Shivashankar',
      email: 'student@example.com',
      role: 'student',
      usn: '26BTRCF048',
      department: 'B.Tech CSE (CTIS)',
      semester: '1st Year · Sem I',
      passwordHash: hashPassword('demo-student-pass'),
      createdAt: now,
    },
    {
      id: 'adm-shiva',
      name: 'Shiva',
      email: 'admin@jainuniversity.ac.in',
      role: 'admin',
      department: 'Campus Operations & Facility Desk',
      passwordHash: hashPassword('admin123'),
      createdAt: now,
    },
  ];

  return {
    users: defaultUsers,
    observations: INITIAL_OBSERVATIONS,
    complaints: INITIAL_COMPLAINTS,
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === decoded.sub);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.user = toUserProfile(user);
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

async function startServer() {
  // Ensure database file is initialized on boot
  readDb();

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'campus-care' });
  });

  app.get('/api/stats', (_req: Request, res: Response) => {
    const db = readDb();
    const totalObservations = db.observations.length;
    const totalComplaints = db.complaints.length;
    const pendingReview = db.complaints.filter(
      (c) => c.status === 'Submitted' || c.status === 'Under Review',
    ).length;
    const inProgress = db.complaints.filter(
      (c) => c.status === 'In Progress',
    ).length;
    const resolvedComplaints = db.complaints.filter(
      (c) => c.status === 'Resolved',
    ).length;

    res.json({
      totalObservations,
      totalComplaints,
      pendingReview,
      inProgress,
      resolvedComplaints,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password, expectedRole } = req.body as {
      email?: string;
      password?: string;
      expectedRole?: UserRole;
    };

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = readDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail,
    );

    if (!user || user.passwordHash !== hashPassword(password)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({
        error:
          expectedRole === 'admin'
            ? 'This login form is restricted to Campus Administrators.'
            : 'Please use the Administrator Portal to sign in with an admin account.',
      });
      return;
    }

    const profile = toUserProfile(user);
    const token = createToken(profile);
    res.json({ token, user: profile });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { name, usn, email, department, semester, password } = req.body as {
      name?: string;
      usn?: string;
      email?: string;
      department?: string;
      semester?: string;
      password?: string;
    };

    if (!name || !usn || !email || !password) {
      res.status(400).json({
        error: 'Full name, USN, email address, and password are required.',
      });
      return;
    }

    const trimmedName = name.trim();
    const trimmedUsn = usn.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      res.status(400).json({ error: 'Please enter a valid full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({ error: 'Please enter a valid college email address.' });
      return;
    }
    if (password.length < 6) {
      res
        .status(400)
        .json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const db = readDb();
    const existingEmail = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail,
    );
    if (existingEmail) {
      res
        .status(409)
        .json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      name: trimmedName,
      email: normalizedEmail,
      role: 'student',
      usn: trimmedUsn,
      department: department?.trim() || 'B.Tech CSE (CTIS)',
      semester: semester?.trim() || '1st Year · Sem I',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDb(db);

    const profile = toUserProfile(newUser);
    const token = createToken(profile);
    res.status(201).json({ token, user: profile });
  });

  app.get(
    '/api/auth/me',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      res.json({ user: req.user });
    },
  );

  // Observations endpoints
  app.get('/api/observations', (_req: Request, res: Response) => {
    const db = readDb();
    const sorted = [...db.observations].sort((a, b) => a.number - b.number);
    res.json({ observations: sorted });
  });

  app.post(
    '/api/observations',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const {
        title,
        category,
        description,
        suggestedImprovement,
        locationHint,
        icon,
      } = req.body as {
        title?: string;
        category?: ObservationCategory;
        description?: string;
        suggestedImprovement?: string;
        locationHint?: string;
        icon?: ObservationIconKey;
      };

      if (!title || !category || !description || !suggestedImprovement) {
        res.status(400).json({
          error:
            'Title, category, description, and suggested improvement are required.',
        });
        return;
      }

      if (!OBSERVATION_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Invalid observation category.' });
        return;
      }

      const db = readDb();
      const maxNum = db.observations.reduce(
        (max, o) => (o.number > max ? o.number : max),
        0,
      );

      const newObservation: CampusObservation = {
        id: `obs-${crypto.randomUUID().slice(0, 6)}`,
        number: maxNum + 1,
        title: title.trim(),
        category,
        description: description.trim(),
        suggestedImprovement: suggestedImprovement.trim(),
        locationHint: locationHint?.trim() || 'Main Campus',
        icon: icon || 'building',
        updatedAt: new Date().toISOString(),
      };

      db.observations.push(newObservation);
      writeDb(db);
      res.status(201).json({ observation: newObservation });
    },
  );

  app.put(
    '/api/observations/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const {
        title,
        category,
        description,
        suggestedImprovement,
        locationHint,
        icon,
      } = req.body as Partial<CampusObservation>;

      const db = readDb();
      const idx = db.observations.findIndex((o) => o.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Observation not found.' });
        return;
      }

      if (category && !OBSERVATION_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Invalid observation category.' });
        return;
      }

      const current = db.observations[idx];
      const updated: CampusObservation = {
        ...current,
        title: title ? title.trim() : current.title,
        category: category || current.category,
        description: description ? description.trim() : current.description,
        suggestedImprovement: suggestedImprovement
          ? suggestedImprovement.trim()
          : current.suggestedImprovement,
        locationHint:
          locationHint !== undefined
            ? locationHint.trim() || 'Main Campus'
            : current.locationHint,
        icon: icon || current.icon,
        updatedAt: new Date().toISOString(),
      };

      db.observations[idx] = updated;
      writeDb(db);
      res.json({ observation: updated });
    },
  );

  app.delete(
    '/api/observations/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const db = readDb();
      const idx = db.observations.findIndex((o) => o.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Observation not found.' });
        return;
      }
      db.observations.splice(idx, 1);
      // Re-number sequentially
      db.observations.forEach((obs, index) => {
        obs.number = index + 1;
      });
      writeDb(db);
      res.json({ ok: true });
    },
  );

  // Complaints endpoints
  app.get(
    '/api/complaints',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const db = readDb();
      const user = req.user!;
      const list =
        user.role === 'admin'
          ? db.complaints
          : db.complaints.filter((c) => c.studentId === user.id);

      const sorted = [...list].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
      res.json({ complaints: sorted });
    },
  );

  app.post(
    '/api/complaints',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.user!;
      if (user.role !== 'student') {
        res
          .status(403)
          .json({ error: 'Only student accounts can submit complaints.' });
        return;
      }

      const {
        title,
        category,
        description,
        location,
        observationId,
        imageData,
      } = req.body as {
        title?: string;
        category?: ObservationCategory;
        description?: string;
        location?: string;
        observationId?: string;
        imageData?: string;
      };

      if (!title || !category || !description || !location) {
        res.status(400).json({
          error:
            'Category, complaint title, location, and description are required.',
        });
        return;
      }

      if (!OBSERVATION_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Please select a valid category.' });
        return;
      }

      if (title.trim().length < 5) {
        res.status(400).json({
          error: 'Complaint title must be at least 5 characters.',
        });
        return;
      }

      if (description.trim().length < 10) {
        res.status(400).json({
          error: 'Please provide at least 10 characters describing the issue.',
        });
        return;
      }

      if (imageData && !imageData.startsWith('data:image/')) {
        res.status(400).json({ error: 'Invalid uploaded image format.' });
        return;
      }

      const db = readDb();
      const nextNum = db.complaints.length + 1;
      const referenceCode = `CC-2026-${String(nextNum).padStart(3, '0')}`;
      const now = new Date().toISOString();

      const newComplaint: Complaint = {
        id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
        referenceCode,
        studentId: user.id,
        studentName: user.name,
        studentUsn: user.usn || 'N/A',
        studentEmail: user.email,
        observationId: observationId || undefined,
        category,
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        imageData: imageData || undefined,
        status: 'Submitted',
        createdAt: now,
        updatedAt: now,
        timeline: [
          {
            status: 'Submitted',
            note: 'Complaint submitted via Student Portal.',
            timestamp: now,
            actor: user.name,
          },
        ],
      };

      db.complaints.unshift(newComplaint);
      writeDb(db);
      res.status(201).json({ complaint: newComplaint });
    },
  );

  app.patch(
    '/api/complaints/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const { status, adminResponse } = req.body as {
        status?: ComplaintStatus;
        adminResponse?: string;
      };

      const db = readDb();
      const idx = db.complaints.findIndex((c) => c.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }

      if (status && !COMPLAINT_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid complaint status value.' });
        return;
      }

      const existing = db.complaints[idx];
      const now = new Date().toISOString();
      const nextStatus = status || existing.status;
      const trimmedResponse =
        adminResponse !== undefined
          ? adminResponse.trim()
          : existing.adminResponse;

      const updatedTimeline = [...existing.timeline];
      if (
        nextStatus !== existing.status ||
        (trimmedResponse && trimmedResponse !== existing.adminResponse)
      ) {
        updatedTimeline.push({
          status: nextStatus,
          note:
            trimmedResponse && trimmedResponse !== existing.adminResponse
              ? trimmedResponse
              : `Status updated to ${nextStatus}.`,
          timestamp: now,
          actor: req.user!.name,
        });
      }

      const updated: Complaint = {
        ...existing,
        status: nextStatus,
        adminResponse: trimmedResponse || undefined,
        respondedBy: req.user!.name,
        updatedAt: now,
        timeline: updatedTimeline,
      };

      db.complaints[idx] = updated;
      writeDb(db);
      res.json({ complaint: updated });
    },
  );

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Care server running at http://localhost:${PORT}`);
  });
}

startServer();
