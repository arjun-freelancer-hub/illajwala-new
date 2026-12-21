'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { getClinicBaseUrl } from '@/lib/domain';
import { ArrowRight, BadgeCheck, Clock, MapPin, Search, Sparkles, Stethoscope } from 'lucide-react';

interface DirectoryDoctor {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  registrationNo: string;
  consultationFee: number;
  timings: string;
  clinic: {
    id: string;
    name: string;
    slug: string;
    customDomain?: string | null;
    customDomainVerified?: boolean;
    locality: string;
    city: string;
    address: string;
    isVerified: boolean;
  };
}

interface DoctorFiltersResponse {
  localities: string[];
  specialties: string[];
}

const ALL_LOCALITIES = 'All Localities';
const ALL_SPECIALTIES = 'All Specialties';
const SYMPTOM_CHIPS = [
  'Bukhar aur khansi',
  'Daant me dard',
  'Skin allergy / rash',
  'Pet dard',
  'Child checkup',
];

export default function DoctorsDirectoryPage() {
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [localities, setLocalities] = useState<string[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [locality, setLocality] = useState(ALL_LOCALITIES);
  const [specialty, setSpecialty] = useState(ALL_SPECIALTIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [triageBanner, setTriageBanner] = useState<{
    specialty: string;
    reason: string;
    source: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [triageLoading, setTriageLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadDoctors(loc = locality, spec = specialty, q = searchQuery) {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ city: 'Patna' });
    if (loc && loc !== 'All Localities') params.set('locality', loc);
    if (spec && spec !== 'All Specialties') params.set('specialty', spec);
    if (q.trim()) params.set('q', q.trim());

    try {
      const list = await apiFetch<DirectoryDoctor[]>(
        API_ENDPOINTS.DOCTORS.LIST(params.toString()),
      );
      setDoctors(list);
    } catch (err: any) {
      setError(err?.message || 'Unable to load doctors right now');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    apiFetch<DoctorFiltersResponse>(API_ENDPOINTS.DOCTORS.FILTERS('Patna'))
      .then((res) => {
        setLocalities(res.localities || []);
        setSpecialties(res.specialties || []);
      })
      .catch(() => {
        setLocalities([]);
        setSpecialties([]);
      });
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [locality, specialty]);

  async function runSymptomMatch(text: string) {
    if (!text.trim()) return;
    setSymptoms(text);
    setTriageLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ specialty: string; reason: string; source: string }>(
        API_ENDPOINTS.AI_TRIAGE.MATCH,
        {
          method: 'POST',
          body: JSON.stringify({ symptoms: text }),
        },
      );
      setTriageBanner(res);
      setSpecialty(res.specialty);
      loadDoctors(locality, res.specialty, '');
    } catch (err: any) {
      setError(err?.message || 'Symptom matcher is temporarily unavailable');
    } finally {
      setTriageLoading(false);
    }
  }

  async function handleSymptomMatch(e: React.FormEvent) {
    e.preventDefault();
    await runSymptomMatch(symptoms);
  }

  function handleResetFilters() {
    setLocality(ALL_LOCALITIES);
    setSpecialty(ALL_SPECIALTIES);
    setSearchQuery('');
    setSymptoms('');
    setTriageBanner(null);
    loadDoctors(ALL_LOCALITIES, ALL_SPECIALTIES, '');
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified Patna Clinics Only
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Patna Doctor Discovery & AI Symptom Matcher
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search verified clinics by Patna locality or describe your symptoms in Hindi, Hinglish,
            or English.
          </p>

          {/* AI Symptom Matcher */}
          <form
            onSubmit={handleSymptomMatch}
            className="mt-5 flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 sm:flex-row"
          >
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-white px-3 py-2">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
              <input
                type="text"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder='Describe symptoms: e.g. "daant me dard hai" or "pet kharab aur bukhar"'
                className="w-full text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={triageLoading}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {triageLoading ? 'Matching...' : 'Find Right Specialist'}
            </button>
          </form>

          {/* Quick Symptom Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">Try:</span>
            {SYMPTOM_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={triageLoading}
                onClick={() => runSymptomMatch(chip)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {triageBanner && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-xs text-sky-900">
              <span>
                <strong>Recommended Specialty: {triageBanner.specialty}</strong> —{' '}
                {triageBanner.reason} ({triageBanner.source})
              </span>
              <button
                type="button"
                onClick={() => {
                  setTriageBanner(null);
                  setSymptoms('');
                  setSpecialty(ALL_SPECIALTIES);
                }}
                className="font-semibold text-sky-700 underline"
              >
                Clear Filter
              </button>
            </div>
          )}

          {/* Filters */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <select
              aria-label="Filter by locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-emerald-500"
            >
              <option value={ALL_LOCALITIES}>{ALL_LOCALITIES}</option>
              {localities.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-emerald-500"
            >
              <option value={ALL_SPECIALTIES}>{ALL_SPECIALTIES}</option>
              {specialty !== ALL_SPECIALTIES && !specialties.includes(specialty) && (
                <option value={specialty}>{specialty}</option>
              )}
              {specialties.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadDoctors();
              }}
              className="flex gap-2"
            >
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:border-emerald-500">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="search"
                  aria-label="Search doctor or clinic name"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Doctor or clinic name..."
                  className="w-full py-2 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Go
              </button>
            </form>
          </div>
        </div>

        {/* Results */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {loading ? (
            [0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="h-3 w-28 rounded bg-slate-200" />
                  <div className="h-5 w-14 rounded-full bg-slate-200" />
                </div>
                <div className="mt-3 h-6 w-48 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
                <div className="mt-5 space-y-2">
                  <div className="h-4 w-40 rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-100" />
                </div>
                <div className="mt-5 h-10 w-full rounded-xl bg-slate-200" />
              </div>
            ))
          ) : error ? (
            <div className="col-span-full rounded-2xl border border-rose-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => loadDoctors()}
                className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Retry
              </button>
            </div>
          ) : doctors.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
              <p className="font-semibold text-slate-900">No verified doctors matched this filter.</p>
              <p className="mt-1 text-sm">
                Try clearing your filters or searching a different locality or specialty.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            doctors.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-emerald-700">
                      <Stethoscope className="h-3.5 w-3.5" />
                      {doc.specialty}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      ₹{doc.consultationFee}
                    </span>
                  </div>
                  <h2 className="mt-2 flex items-center gap-1.5 text-xl font-bold text-slate-900">
                    <span>{doc.name}</span>
                    {doc.clinic.isVerified && (
                      <BadgeCheck
                        className="h-4 w-4 shrink-0 text-emerald-600"
                        aria-label="Verified Clinic"
                      />
                    )}
                  </h2>
                  <p className="text-xs font-medium text-slate-500">{doc.qualification}</p>

                  <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                    <p className="font-semibold text-slate-800">{doc.clinic.name}</p>
                    <p className="flex items-start gap-1.5 text-xs">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        {doc.clinic.locality}, {doc.clinic.city} — {doc.clinic.address}
                      </span>
                    </p>
                    {doc.timings && (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{doc.timings}</span>
                      </p>
                    )}
                  </div>
                </div>

                <a
                  href={getClinicBaseUrl(doc.clinic)}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                >
                  Book Live Token
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            ))
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
