import type {
  AuthStatus,
  CompanyProfile,
  Destination,
  Inquiry,
  SiteData,
  Trip,
} from '../types/travel';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  authToken?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string' && data.error.length > 0
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchSiteData(): Promise<SiteData> {
  return requestJson<SiteData>('/api/site', { method: 'GET' });
}

export function submitTravelerInquiry(payload: {
  tripId: string;
  travelerName: string;
  email: string;
  phone: string;
  travelersCount: number;
  notes: string;
}): Promise<{ id: string; message: string }> {
  return requestJson<{ id: string; message: string }>('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAuthStatus(authToken?: string | null): Promise<AuthStatus> {
  return requestJson<AuthStatus>('/api/auth/status', { method: 'GET' }, authToken);
}

export function setupFirstRunAdmin(payload: {
  email: string;
  password: string;
}): Promise<AuthStatus & { token: string }> {
  return requestJson<AuthStatus & { token: string }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<AuthStatus & { token: string }> {
  return requestJson<AuthStatus & { token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAdmin(authToken: string | null): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, authToken);
}

export function updateCompanyProfile(
  authToken: string,
  payload: CompanyProfile
): Promise<{ company: CompanyProfile }> {
  return requestJson<{ company: CompanyProfile }>(
    '/api/admin/company',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    authToken
  );
}

export function createDestination(
  authToken: string,
  payload: Omit<Destination, 'id'>
): Promise<{ destination: Destination; site: SiteData }> {
  return requestJson<{ destination: Destination; site: SiteData }>(
    '/api/admin/destinations',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    authToken
  );
}

export function updateDestination(
  authToken: string,
  id: string,
  payload: Partial<Destination>
): Promise<{ destination: Destination; site: SiteData }> {
  return requestJson<{ destination: Destination; site: SiteData }>(
    `/api/admin/destinations/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    authToken
  );
}

export function deleteDestination(
  authToken: string,
  id: string
): Promise<{ site: SiteData }> {
  return requestJson<{ site: SiteData }>(
    `/api/admin/destinations/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    authToken
  );
}

export function createTrip(
  authToken: string,
  payload: Omit<Trip, 'id'>
): Promise<{ trip: Trip; site: SiteData }> {
  return requestJson<{ trip: Trip; site: SiteData }>(
    '/api/admin/trips',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    authToken
  );
}

export function updateTrip(
  authToken: string,
  id: string,
  payload: Partial<Trip>
): Promise<{ trip: Trip; site: SiteData }> {
  return requestJson<{ trip: Trip; site: SiteData }>(
    `/api/admin/trips/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    authToken
  );
}

export function deleteTrip(
  authToken: string,
  id: string
): Promise<{ site: SiteData }> {
  return requestJson<{ site: SiteData }>(
    `/api/admin/trips/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    authToken
  );
}

export function fetchInquiries(authToken: string): Promise<{ inquiries: Inquiry[] }> {
  return requestJson<{ inquiries: Inquiry[] }>('/api/admin/inquiries', { method: 'GET' }, authToken);
}

export function updateInquiryStatus(
  authToken: string,
  id: string,
  status: Inquiry['status']
): Promise<{ inquiry: Inquiry; inquiries: Inquiry[] }> {
  return requestJson<{ inquiry: Inquiry; inquiries: Inquiry[] }>(
    `/api/admin/inquiries/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    authToken
  );
}
