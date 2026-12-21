/**
 * Centralized API endpoint constants for the Illajwala frontend.
 * Update any path here once and every page/component will pick it up.
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    PATIENT_REQUEST_OTP: '/auth/patient/request-otp',
    PATIENT_VERIFY_OTP: '/auth/patient/verify-otp',
  },

  CLINICS: {
    BY_DOMAIN: (host: string) => `/clinics/by-domain?host=${encodeURIComponent(host)}`,
    BY_SLUG: (slug: string) => `/clinics/${encodeURIComponent(slug)}`,
    ME_SETTINGS: '/clinics/me/settings',
    ME_DOMAIN: '/clinics/me/domain',
    ME_BRANDING: '/clinics/me/branding',
    ME_PROFILE: '/clinics/me/profile',
    ME_UPLOAD_ASSET: (kind: 'logo' | 'banner' | 'bill-bg') =>
      `/clinics/me/upload-asset?kind=${encodeURIComponent(kind)}`,
    ME_STAFF: '/clinics/me/staff',
    ME_STAFF_ITEM: (userId: string) => `/clinics/me/staff/${encodeURIComponent(userId)}`,
  },

  DOCTORS: {
    LIST: (queryString?: string) => (queryString ? `/doctors?${queryString}` : '/doctors'),
    FILTERS: (city?: string) =>
      city ? `/doctors/filters?city=${encodeURIComponent(city)}` : '/doctors/filters',
  },

  AI_TRIAGE: {
    MATCH: '/ai-triage',
  },

  APPOINTMENTS: {
    BOOK: '/appointments/book',
    QUEUE: '/appointments/queue',
    CALL_NEXT: '/appointments/call-next',
    DELAY: '/appointments/delay',
    WALK_IN: '/appointments/walk-in',
    TRACK: (tokenId: string) => `/appointments/track/${encodeURIComponent(tokenId)}`,
    STATUS: (appointmentId: string) =>
      `/appointments/${encodeURIComponent(appointmentId)}/status`,
    PAYMENT: (appointmentId: string) =>
      `/appointments/${encodeURIComponent(appointmentId)}/payment`,
    REORDER: '/appointments/reorder',
  },

  BILLING: {
    CREATE: '/billing',
  },

  PRESCRIPTIONS: {
    UPLOAD_PHOTO: '/prescriptions/upload',
    SAVE_DIGITAL: '/prescriptions/digital',
  },

  PATIENT: {
    MY_VISITS: '/patient/my-visits',
  },

  ADMIN: {
    STATS: '/admin/stats',
    CLINICS: '/admin/clinics',
    VERIFY_CLINIC: (id: string) => `/admin/clinics/${encodeURIComponent(id)}/verify`,
    TOGGLE_CLINIC_ACTIVE: (id: string) =>
      `/admin/clinics/${encodeURIComponent(id)}/toggle-active`,
    CLINIC_DOMAIN: (id: string) => `/admin/clinics/${encodeURIComponent(id)}/domain`,
    CLINIC_BRANDING: (id: string) => `/admin/clinics/${encodeURIComponent(id)}/branding`,
    CLINIC_PROFILE: (id: string) => `/admin/clinics/${encodeURIComponent(id)}/profile`,
    UPLOAD_CLINIC_ASSET: (id: string, kind: 'logo' | 'banner' | 'bill-bg') =>
      `/admin/clinics/${encodeURIComponent(id)}/upload-asset?kind=${encodeURIComponent(kind)}`,
    ADD_DOCTOR: (clinicId: string) =>
      `/admin/clinics/${encodeURIComponent(clinicId)}/doctors`,
    UPDATE_DOCTOR: (clinicId: string, doctorId: string) =>
      `/admin/clinics/${encodeURIComponent(clinicId)}/doctors/${encodeURIComponent(doctorId)}`,
    ADD_STAFF: (clinicId: string) =>
      `/admin/clinics/${encodeURIComponent(clinicId)}/staff`,
    UPDATE_STAFF: (clinicId: string, userId: string) =>
      `/admin/clinics/${encodeURIComponent(clinicId)}/staff/${encodeURIComponent(userId)}`,
    WHATSAPP_LOGS: '/admin/whatsapp-logs',
    RETRY_WHATSAPP_LOG: (id: string) => `/admin/whatsapp-logs/${encodeURIComponent(id)}/retry`,
  },
} as const;
