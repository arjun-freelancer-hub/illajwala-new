export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000';

export const API_URL = `${API_BASE_URL}/api`;

export interface StoredAuth {
  accessToken: string;
  user: {
    userId: string;
    phone: string;
    name: string;
    role: 'PATIENT' | 'DOCTOR' | 'RECEPTIONIST' | 'SUPER_ADMIN';
    clinicId: string | null;
    doctorId: string | null;
    clinicName?: string | null;
    clinicSlug?: string | null;
  };
}

export function getAuth(key: 'staff' | 'admin' | 'patient'): StoredAuth | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(`illajwala_auth_${key}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

export function setAuth(key: 'staff' | 'admin' | 'patient', auth: StoredAuth): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`illajwala_auth_${key}`, JSON.stringify(auth));
}

export function clearAuth(key: 'staff' | 'admin' | 'patient'): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(`illajwala_auth_${key}`);
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (Array.isArray(errBody?.message)) {
        message = errBody.message.join(', ');
      } else if (errBody?.message) {
        message = errBody.message;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
