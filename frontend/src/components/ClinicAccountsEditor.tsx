'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { Loader2, Plus, Save, Stethoscope, UserCog, X } from 'lucide-react';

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
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newSpecialty, setNewSpecialty] = useState('');
  const [newQualification, setNewQualification] = useState('');
  const [newRegNo, setNewRegNo] = useState('');
  const [newFee, setNewFee] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [adding, setAdding] = useState(false);
  const [addingStaff, setAddingStaff] = useState(false);
  const [addMsg, setAddMsg] = useState('');
  const [addErr, setAddErr] = useState('');

  async function handleAddDoctor(e: React.FormEvent) {
    e.preventDefault();
    setAddMsg('');
    setAddErr('');
    setAdding(true);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.ADD_DOCTOR(clinicId), {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.replace(/\D/g, '').slice(-10),
          password: newPassword.trim(),
          specialty: newSpecialty.trim(),
          qualification: newQualification.trim(),
          registrationNo: newRegNo.trim(),
          consultationFee: Number(newFee) || 0,
        }),
      });
      setNewName('');
      setNewPhone('');
      setNewPassword('');
      setNewSpecialty('');
      setNewQualification('');
      setNewRegNo('');
      setNewFee('');
      setShowAddDoctor(false);
      await onSaved();
      setAddMsg('New doctor added to this hospital/clinic!');
    } catch (e: any) {
      setAddErr(e?.message || 'Failed to add doctor');
    } finally {
      setAdding(false);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setAddMsg('');
    setAddErr('');
    setAddingStaff(true);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.ADD_STAFF(clinicId), {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: newStaffName.trim(),
          phone: newStaffPhone.replace(/\D/g, '').slice(-10),
          password: newStaffPassword.trim(),
        }),
      });
      setNewStaffName('');
      setNewStaffPhone('');
      setNewStaffPassword('');
      setShowAddStaff(false);
      await onSaved();
      setAddMsg('New counter staff account added to this clinic!');
    } catch (e: any) {
      setAddErr(e?.message || 'Failed to add staff');
    } finally {
      setAddingStaff(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-600">
          {doctors.length} {doctors.length === 1 ? 'Doctor' : 'Doctors'} • {staff.length} Staff
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setShowAddStaff((v) => !v);
              setShowAddDoctor(false);
              setAddErr('');
              setAddMsg('');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            {showAddStaff ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddStaff ? 'Cancel' : 'Add Staff'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddDoctor((v) => !v);
              setShowAddStaff(false);
              setAddErr('');
              setAddMsg('');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            {showAddDoctor ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddDoctor ? 'Cancel' : 'Add Another Doctor'}
          </button>
        </div>
      </div>

      {addMsg && (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          {addMsg}
        </p>
      )}
      {addErr && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {addErr}
        </p>
      )}

      {showAddStaff && (
        <form
          onSubmit={handleAddStaff}
          className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5 shadow-xs"
        >
          <h3 className="text-sm font-extrabold text-sky-900">
            Add Counter / Reception Staff Login
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <input
              required
              minLength={2}
              placeholder="Staff Name"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              type="tel"
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              placeholder="10-digit Login Phone"
              value={newStaffPhone}
              onChange={(e) => setNewStaffPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={newStaffPassword}
              onChange={(e) => setNewStaffPassword(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={addingStaff}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {addingStaff ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {addingStaff ? 'Adding Staff...' : 'Save New Staff'}
          </button>
        </form>
      )}

      {showAddDoctor && (
        <form
          onSubmit={handleAddDoctor}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-xs"
        >
          <h3 className="text-sm font-extrabold text-emerald-900">
            Add Doctor to This Hospital / Clinic
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Doctor Name (e.g. Dr. Priya Sharma)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              maxLength={10}
              placeholder="10-digit Login Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Login Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Specialty (e.g. Pediatrician)"
              value={newSpecialty}
              onChange={(e) => setNewSpecialty(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Qualification (e.g. MBBS, MD)"
              value={newQualification}
              onChange={(e) => setNewQualification(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                required
                placeholder="Reg No"
                value={newRegNo}
                onChange={(e) => setNewRegNo(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                placeholder="Fee (₹)"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            {adding ? 'Adding Doctor...' : 'Save New Doctor'}
          </button>
        </form>
      )}

      {doctors.map((d) => (
        <DoctorCard key={d.id} clinicId={clinicId} doctor={d} token={token} onSaved={onSaved} />
      ))}
      {staff.map((s) => (
        <StaffCard key={s.id} clinicId={clinicId} staff={s} token={token} onSaved={onSaved} />
      ))}
    </div>
  );
}
