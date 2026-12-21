'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { apiFetch, setAuth, StoredAuth } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { Stethoscope } from 'lucide-react';

export default function ClinicLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('9876543211');
  const [password, setPassword] = useState('Staff@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<StoredAuth>(API_ENDPOINTS.AUTH.LOGIN, {
        method: 'POST',
        body: JSON.stringify({ phone, password }),
      });
      if (res.user.role !== 'DOCTOR' && res.user.role !== 'RECEPTIONIST') {
        throw new Error('Please log in with a Doctor or Receptionist account');
      }
      setAuth('staff', res);
      router.push('/clinic');
    } catch (err: any) {
      setError(err?.message || 'Login failed');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Stethoscope className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Clinic Counter & Doctor Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in to manage today&rsquo;s live token queue, billing, and Rx uploads.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setPhone('9876543211');
                setPassword('Staff@123');
              }}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Demo Receptionist (City Care)
            </button>
            <button
              type="button"
              onClick={() => {
                setPhone('9876543210');
                setPassword('Doctor@123');
              }}
              className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Demo Doctor (Dr. Verma)
            </button>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Open Clinic Queue Board'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
