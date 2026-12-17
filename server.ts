import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  checkAuthRateLimit,
  claimFirstRunAdmin,
  extractBearerToken,
  isAdminConfigured,
  isEnvAdminConfigured,
  issueSessionToken,
  requireAdmin,
  revokeSessionToken,
  verifyAdminCredentials,
  verifySessionToken,
  type AuthenticatedRequest,
} from './server/auth';
import { readDatabase, writeDatabase } from './server/storage';
import type { ArtworkTheme, Destination, Inquiry, Trip, TripCategory } from './src/types/travel';
import {
  isSafeImageUrl,
  validateCompanyPayload,
  validateDestinationPayload,
  validateInquiryPayload,
  validateTripPayload,
} from './src/utils/tripLogic';

dotenv.config();

const ALLOWED_THEMES: ArtworkTheme[] = [
  'meghalaya',
  'himachal',
  'desert',
  'coastal',
  'mountain',
  'heritage',
];

function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${base || 'item'}-${crypto.randomBytes(3).toString('hex')}`;
}

function sanitizeStringList(value: unknown, maxItems = 12, maxLen = 180): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .slice(0, maxItems)
    .map((v) => v.slice(0, maxLen));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  // Public site data (never exposes admin hashes or private traveler inquiries)
  app.get('/api/site', (_req, res) => {
    const db = readDatabase();
    res.json(db.site);
  });

  // Public traveler inquiry submission
  app.post('/api/inquiries', (req, res) => {
    const body = req.body ?? {};
    const payload = {
      tripId: typeof body.tripId === 'string' ? body.tripId.trim() : '',
      travelerName: typeof body.travelerName === 'string' ? body.travelerName.trim() : '',
      email: typeof body.email === 'string' ? body.email.trim() : '',
      phone: typeof body.phone === 'string' ? body.phone.trim() : '',
      travelersCount: Number(body.travelersCount),
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
    };

    const validationError = validateInquiryPayload(payload);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const db = readDatabase();
    const trip = db.site.trips.find((t) => t.id === payload.tripId);
    if (!trip) {
      res.status(404).json({ error: 'Selected trip was not found.' });
      return;
    }
    const destination = db.site.destinations.find((d) => d.id === trip.destinationId);

    const inquiry: Inquiry = {
      id: `inq-${crypto.randomBytes(4).toString('hex')}`,
      tripId: trip.id,
      tripTitle: trip.title,
      destinationName: destination?.name ?? 'Destination',
      travelerName: payload.travelerName,
      email: payload.email,
      phone: payload.phone,
      travelersCount: payload.travelersCount,
      preferredDate: trip.departureDate,
      notes: payload.notes,
      status: 'New',
      createdAt: new Date().toISOString(),
    };

    db.inquiries.unshift(inquiry);
    writeDatabase(db);

    res.status(201).json({
      id: inquiry.id,
      message: 'Your trip inquiry has been received. Our team will reach out shortly.',
    });
  });

  // Auth status
  app.get('/api/auth/status', (req, res) => {
    const token = extractBearerToken(req);
    const session = verifySessionToken(token);
    res.json({
      isConfigured: isAdminConfigured(),
      isEnvManaged: isEnvAdminConfigured(),
      isAuthenticated: Boolean(session),
      adminEmail: session?.email ?? null,
    });
  });

  // One-time first-run admin account setup
  app.post('/api/auth/setup', (req, res) => {
    if (!checkAuthRateLimit(req.ip ?? 'unknown')) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const result = claimFirstRunAdmin(email, password);
    if (!result.ok || !result.adminEmail) {
      res.status(400).json({ error: result.error ?? 'Unable to complete admin setup.' });
      return;
    }

    const token = issueSessionToken(result.adminEmail);
    res.status(201).json({
      token,
      adminEmail: result.adminEmail,
      isConfigured: true,
      isEnvManaged: false,
      isAuthenticated: true,
    });
  });

  // Client admin login
  app.post('/api/auth/login', (req, res) => {
    if (!checkAuthRateLimit(req.ip ?? 'unknown')) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Admin account is not set up yet. Complete first-run setup first.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const verified = verifyAdminCredentials(email, password);
    if (!verified.ok || !verified.adminEmail) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = issueSessionToken(verified.adminEmail);
    res.json({
      token,
      adminEmail: verified.adminEmail,
      isConfigured: true,
      isEnvManaged: isEnvAdminConfigured(),
      isAuthenticated: true,
    });
  });

  // Client admin logout
  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    revokeSessionToken(token);
    res.json({ ok: true });
  });

  // --- PROTECTED CLIENT ADMIN ROUTES ---

  // Update company profile & headings
  app.put('/api/admin/company', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const nextCompany = {
      companyName: typeof body.companyName === 'string' ? body.companyName.trim() : '',
      tagline: typeof body.tagline === 'string' ? body.tagline.trim() : '',
      seasonHeading: typeof body.seasonHeading === 'string' ? body.seasonHeading.trim() : '',
      seasonSubheading: typeof body.seasonSubheading === 'string' ? body.seasonSubheading.trim().slice(0, 260) : '',
      contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim() : '',
      contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone.trim() : '',
      officeLocation: typeof body.officeLocation === 'string' ? body.officeLocation.trim().slice(0, 100) : '',
    };

    const validationError = validateCompanyPayload(nextCompany);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const db = readDatabase();
    db.site.company = nextCompany;
    writeDatabase(db);
    res.json({ company: db.site.company });
  });

  // Add destination
  app.post('/api/admin/destinations', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const rawTheme = typeof body.artworkTheme === 'string' ? body.artworkTheme : 'heritage';
    const artworkTheme: ArtworkTheme = ALLOWED_THEMES.includes(rawTheme as ArtworkTheme)
      ? (rawTheme as ArtworkTheme)
      : 'heritage';

    const db = readDatabase();
    const candidate: Destination = {
      id: slugifyId(typeof body.name === 'string' ? body.name : 'destination'),
      name: typeof body.name === 'string' ? body.name.trim() : '',
      region: typeof body.region === 'string' ? body.region.trim() : '',
      bestSeason: typeof body.bestSeason === 'string' ? body.bestSeason.trim() : '',
      shortDescription: typeof body.shortDescription === 'string' ? body.shortDescription.trim() : '',
      overview:
        typeof body.overview === 'string' && body.overview.trim().length > 0
          ? body.overview.trim().slice(0, 600)
          : typeof body.shortDescription === 'string'
            ? body.shortDescription.trim()
            : '',
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '',
      artworkTheme,
      featuredOrder:
        typeof body.featuredOrder === 'number' && Number.isFinite(body.featuredOrder)
          ? Math.max(1, Math.round(body.featuredOrder))
          : db.site.destinations.length + 1,
    };

    const validationError = validateDestinationPayload(candidate);
    if (validationError || !isSafeImageUrl(candidate.imageUrl)) {
      res.status(400).json({ error: validationError ?? 'Invalid image URL.' });
      return;
    }

    db.site.destinations.push(candidate);
    db.site.destinations.sort((a, b) => a.featuredOrder - b.featuredOrder);
    writeDatabase(db);
    res.status(201).json({ destination: candidate, site: db.site });
  });

  // Update destination
  app.put('/api/admin/destinations/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const db = readDatabase();
    const index = db.site.destinations.findIndex((d) => d.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }

    const body = req.body ?? {};
    const existing = db.site.destinations[index];
    const rawTheme = typeof body.artworkTheme === 'string' ? body.artworkTheme : existing.artworkTheme ?? 'heritage';
    const artworkTheme: ArtworkTheme = ALLOWED_THEMES.includes(rawTheme as ArtworkTheme)
      ? (rawTheme as ArtworkTheme)
      : 'heritage';

    const updated: Destination = {
      ...existing,
      name: typeof body.name === 'string' ? body.name.trim() : existing.name,
      region: typeof body.region === 'string' ? body.region.trim() : existing.region,
      bestSeason: typeof body.bestSeason === 'string' ? body.bestSeason.trim() : existing.bestSeason,
      shortDescription:
        typeof body.shortDescription === 'string' ? body.shortDescription.trim() : existing.shortDescription,
      overview: typeof body.overview === 'string' ? body.overview.trim().slice(0, 600) : existing.overview,
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl.trim() : existing.imageUrl,
      artworkTheme,
      featuredOrder:
        typeof body.featuredOrder === 'number' && Number.isFinite(body.featuredOrder)
          ? Math.max(1, Math.round(body.featuredOrder))
          : existing.featuredOrder,
    };

    const validationError = validateDestinationPayload(updated);
    if (validationError || !isSafeImageUrl(updated.imageUrl)) {
      res.status(400).json({ error: validationError ?? 'Invalid image URL.' });
      return;
    }

    db.site.destinations[index] = updated;
    db.site.destinations.sort((a, b) => a.featuredOrder - b.featuredOrder);
    writeDatabase(db);
    res.json({ destination: updated, site: db.site });
  });

  // Delete destination and associated trips
  app.delete('/api/admin/destinations/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const db = readDatabase();
    const exists = db.site.destinations.some((d) => d.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }

    db.site.destinations = db.site.destinations.filter((d) => d.id !== id);
    db.site.trips = db.site.trips.filter((t) => t.destinationId !== id);
    writeDatabase(db);
    res.json({ site: db.site });
  });

  // Add trip
  app.post('/api/admin/trips', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const db = readDatabase();
    const destinationId = typeof body.destinationId === 'string' ? body.destinationId.trim() : '';
    if (!db.site.destinations.some((d) => d.id === destinationId)) {
      res.status(400).json({ error: 'Destination does not exist.' });
      return;
    }

    const candidate: Trip = {
      id: slugifyId(typeof body.title === 'string' ? body.title : 'trip'),
      destinationId,
      title: typeof body.title === 'string' ? body.title.trim() : '',
      departureDate: typeof body.departureDate === 'string' ? body.departureDate.trim() : '',
      durationDays: Number(body.durationDays),
      budget: Number(body.budget),
      category: (typeof body.category === 'string' ? body.category.trim() : '') as TripCategory,
      seatsAvailable: Number(body.seatsAvailable),
      startingCity:
        typeof body.startingCity === 'string' && body.startingCity.trim().length > 0
          ? body.startingCity.trim().slice(0, 60)
          : 'Major Hub',
      highlights: sanitizeStringList(body.highlights, 8, 120),
      itinerary: sanitizeStringList(body.itinerary, 15, 200),
    };

    const validationError = validateTripPayload(candidate);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    db.site.trips.push(candidate);
    db.site.trips.sort((a, b) => a.departureDate.localeCompare(b.departureDate));
    writeDatabase(db);
    res.status(201).json({ trip: candidate, site: db.site });
  });

  // Update trip
  app.put('/api/admin/trips/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const db = readDatabase();
    const index = db.site.trips.findIndex((t) => t.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }

    const existing = db.site.trips[index];
    const body = req.body ?? {};
    const destinationId =
      typeof body.destinationId === 'string' ? body.destinationId.trim() : existing.destinationId;
    if (!db.site.destinations.some((d) => d.id === destinationId)) {
      res.status(400).json({ error: 'Destination does not exist.' });
      return;
    }

    const updated: Trip = {
      ...existing,
      destinationId,
      title: typeof body.title === 'string' ? body.title.trim() : existing.title,
      departureDate: typeof body.departureDate === 'string' ? body.departureDate.trim() : existing.departureDate,
      durationDays: body.durationDays !== undefined ? Number(body.durationDays) : existing.durationDays,
      budget: body.budget !== undefined ? Number(body.budget) : existing.budget,
      category: (typeof body.category === 'string' ? body.category.trim() : existing.category) as TripCategory,
      seatsAvailable: body.seatsAvailable !== undefined ? Number(body.seatsAvailable) : existing.seatsAvailable,
      startingCity:
        typeof body.startingCity === 'string' ? body.startingCity.trim().slice(0, 60) : existing.startingCity,
      highlights:
        body.highlights !== undefined ? sanitizeStringList(body.highlights, 8, 120) : existing.highlights,
      itinerary:
        body.itinerary !== undefined ? sanitizeStringList(body.itinerary, 15, 200) : existing.itinerary,
    };

    const validationError = validateTripPayload(updated);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    db.site.trips[index] = updated;
    db.site.trips.sort((a, b) => a.departureDate.localeCompare(b.departureDate));
    writeDatabase(db);
    res.json({ trip: updated, site: db.site });
  });

  // Delete trip
  app.delete('/api/admin/trips/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const db = readDatabase();
    const exists = db.site.trips.some((t) => t.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }

    db.site.trips = db.site.trips.filter((t) => t.id !== id);
    writeDatabase(db);
    res.json({ site: db.site });
  });

  // List & update traveler inquiries
  app.get('/api/admin/inquiries', requireAdmin, (_req: AuthenticatedRequest, res) => {
    const db = readDatabase();
    res.json({ inquiries: db.inquiries });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const status = req.body?.status;
    if (status !== 'New' && status !== 'Contacted' && status !== 'Confirmed') {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }

    const db = readDatabase();
    const inquiry = db.inquiries.find((i) => i.id === id);
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    inquiry.status = status;
    writeDatabase(db);
    res.json({ inquiry, inquiries: db.inquiries });
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
