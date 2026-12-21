'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import {
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';

interface StaffMember {
  id: string;
  name: string;
  phone: string;
  createdAt?: string;
}

interface Props {
  token: string;
  currentUserId: string;
}

function StaffRow({
  member,
  isSelf,
  token,
  onUpdated,
  onRemoved,
}: {
  member: StaffMember;
  isSelf: boolean;
  token: string;
  onUpdated: () => Promise<void>;
  onRemoved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      await apiFetch(API_ENDPOINTS.CLINICS.ME_STAFF_ITEM(member.id), {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, '').slice(-10),
          ...(password.trim() ? { password: password.trim() } : {}),
        }),
      });
      setPassword('');
      setEditing(false);
      await onUpdated();
      setMsg('Staff account updated.');
    } catch (e: any) {
      setErr(e?.message || 'Failed to update staff account');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (isSelf) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Remove counter login for "${member.name}" (+91 ${member.phone})?`)
    ) {
      return;
    }
    setErr('');
    setRemoving(true);
    try {
      await apiFetch(API_ENDPOINTS.CLINICS.ME_STAFF_ITEM(member.id), {
        method: 'DELETE',
        token,
      });
      await onRemoved();
    } catch (e: any) {
      setErr(e?.message || 'Failed to remove staff account');
      setRemoving(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <UserCog className="h-4 w-4" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <span>{member.name}</span>
              {isSelf && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  You
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500">Login phone: +91 {member.phone}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setErr('');
              setMsg('');
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {editing ? 'Cancel' : 'Edit'}
          </button>
          {!isSelf && (
            <button
              type="button"
              disabled={removing}
              onClick={handleRemove}
              aria-label={`Remove ${member.name}`}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              {removing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Remove
            </button>
          )}
        </div>
      </div>

      {msg && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          {msg}
        </p>
      )}
      {err && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {err}
        </p>
      )}

      {editing && (
        <form onSubmit={handleSave} className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">Staff Name</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600">
              10-Digit Login Phone
            </label>
            <input
              required
              type="tel"
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600">
              New Password (leave blank to keep current)
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? 'text' : 'password'}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-sm outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ClinicStaffManager({ token, currentUserId }: Props) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adding, setAdding] = useState(false);

  async function loadStaff() {
    try {
      const list = await apiFetch<StaffMember[]>(API_ENDPOINTS.CLINICS.ME_STAFF, { token });
      setStaff(list);
      setError('');
    } catch (e: any) {
      setError(e?.message || 'Unable to load counter staff');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStaff();
  }, [token]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setAdding(true);
    try {
      await apiFetch(API_ENDPOINTS.CLINICS.ME_STAFF, {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, '').slice(-10),
          password: password.trim(),
        }),
      });
      setName('');
      setPhone('');
      setPassword('');
      setShowAdd(false);
      await loadStaff();
      setMessage('New counter staff account added! They can now sign in at Counter Login.');
    } catch (e: any) {
      setError(e?.message || 'Failed to add staff account');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section
      id="staff"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-600" />
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Counter &amp; Reception Staff
            </h2>
            <p className="text-xs text-slate-500">
              Add multiple receptionist/counter logins for your clinic queue desk.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAdd((v) => !v);
            setError('');
            setMessage('');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          {showAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showAdd ? 'Cancel' : 'Add Staff'}
        </button>
      </div>

      {message && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5"
        >
          <h3 className="text-sm font-extrabold text-emerald-900">New Counter Staff Login</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                required
                minLength={2}
                placeholder="e.g. Sunita Devi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                10-Digit Login Phone *
              </label>
              <input
                required
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                maxLength={10}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Password (min 6 chars) *
              </label>
              <div className="relative mt-1">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  placeholder="Create password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-sm outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={adding}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {adding ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {adding ? 'Adding Staff...' : 'Create Staff Login'}
          </button>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {loading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
          </div>
        ) : staff.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            No counter staff accounts added yet. Click &ldquo;Add Staff&rdquo; to create one.
          </p>
        ) : (
          staff.map((member) => (
            <StaffRow
              key={member.id}
              member={member}
              isSelf={member.id === currentUserId}
              token={token}
              onUpdated={loadStaff}
              onRemoved={async () => {
                setMessage('Staff account removed.');
                await loadStaff();
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}
