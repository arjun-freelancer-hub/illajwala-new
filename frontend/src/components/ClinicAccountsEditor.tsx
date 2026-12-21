'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { Loader2, Save, Stethoscope, UserCog } from 'lucide-react';

export interface EditableDoctor {
  id: string;
  specialty: string;
  qualification?: string;
  registrationNo?: string;
  consultationFee: number;
  avgConsultMins?: number;
  user: { id: string; name: string; phone: string };
}

export interface EditableStaff {
  id: string;
  name: string;
  phone: string;
}

interface Props {
  clinicId: string;
  doctors: EditableDoctor[];
  staff: EditableStaff[];
  token: string;
  onSaved: () => Promise<void>;
}

function DoctorCard({
  clinicId,
  doctor,
  token,
  onSaved,
}: {
  clinicId: string;
  doctor: EditableDoctor;
  token: string;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(doctor.user.name);
  const [phone, setPhone] = useState(doctor.user.phone);
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState(doctor.specialty);
  const [qualification, setQualification] = useState(doctor.qualification || '');
  const [registrationNo, setRegistrationNo] = useState(doctor.registrationNo || '');
  const [consultationFee, setConsultationFee] = useState(String(doctor.consultationFee));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.UPDATE_DOCTOR(clinicId, doctor.id), {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, '').slice(-10),
          ...(password.trim() ? { password: password.trim() } : {}),
          specialty: specialty.trim(),
          qualification: qualification.trim(),
          registrationNo: registrationNo.trim(),
          consultationFee: Number(consultationFee),
        }),
      });
      setPassword('');
      await onSaved();
      setMsg('Doctor details & login updated!');
    } catch (e: any) {
      setErr(e?.message || 'Failed to update doctor');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center gap-2 text-emerald-700">
        <Stethoscope className="h-4 w-4" />
        <h3 className="text-sm font-extrabold uppercase tracking-wide">Doctor Account</h3>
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

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">Doctor Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Login Phone (10 digits)
          </label>
          <input
            required
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">Specialty</label>
          <input
            required
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">Qualification</label>
          <input
            required
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">Reg No</label>
          <input
            required
            value={registrationNo}
            onChange={(e) => setRegistrationNo(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Consultation Fee (₹)
          </label>
          <input
            required
            type="number"
            min={0}
            value={consultationFee}
            onChange={(e) => setConsultationFee(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-600">
            Reset Password (leave blank to keep current)
          </label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password (min 6 chars)"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        {saving ? 'Saving...' : 'Save Doctor'}
      </button>
    </form>
  );
}

function StaffCard({
  clinicId,
  staff,
  token,
  onSaved,
}: {
  clinicId: string;
  staff: EditableStaff;
  token: string;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(staff.name);
  const [phone, setPhone] = useState(staff.phone);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.UPDATE_STAFF(clinicId, staff.id), {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, '').slice(-10),
          ...(password.trim() ? { password: password.trim() } : {}),
        }),
      });
      setPassword('');
      await onSaved();
      setMsg('Receptionist details & login updated!');
    } catch (e: any) {
      setErr(e?.message || 'Failed to update staff');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center gap-2 text-sky-700">
        <UserCog className="h-4 w-4" />
        <h3 className="text-sm font-extrabold uppercase tracking-wide">Receptionist / Staff</h3>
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

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">Staff Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Login Phone (10 digits)
          </label>
          <input
            required
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-600">
            Reset Password (leave blank to keep current)
          </label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password (min 6 chars)"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        {saving ? 'Saving...' : 'Save Staff'}
      </button>
    </form>
  );
}

export default function ClinicAccountsEditor({ clinicId, doctors, staff, token, onSaved }: Props) {
  return (
    <div className="space-y-4">
      {doctors.map((d) => (
        <DoctorCard key={d.id} clinicId={clinicId} doctor={d} token={token} onSaved={onSaved} />
      ))}
      {staff.map((s) => (
        <StaffCard key={s.id} clinicId={clinicId} staff={s} token={token} onSaved={onSaved} />
      ))}
    </div>
  );
}
