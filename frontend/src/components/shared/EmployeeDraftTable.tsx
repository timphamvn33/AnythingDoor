import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  createEmployee,
  updateEmployee,
  WEEKDAYS,
  type Employee,
  type EmployeePayload,
  type Weekday,
} from '@/services/employee.service';

export type Draft = {
  key: string;
  id?: string;
  storeId: string;
  name: string;
  email: string;
  birthday: string;
  position: string;
  payType: 'hourly' | 'salary';
  payRate: string;
  shiftDays: Weekday[];
  shiftStart: string;
  shiftEnd: string;
  bankName: string;
  bankAccount: string;
  bankLastFour?: string | null;
  error?: string;
};

let counter = 0;
const nextKey = () => `draft-${Date.now()}-${counter++}`;

export const emptyDraft = (storeId = ''): Draft => ({
  key: nextKey(),
  storeId,
  name: '',
  email: '',
  birthday: '',
  position: 'waiter',
  payType: 'hourly',
  payRate: '',
  shiftDays: [],
  shiftStart: '',
  shiftEnd: '',
  bankName: '',
  bankAccount: '',
});

export const draftFromEmployee = (e: Employee): Draft => ({
  ...emptyDraft(e.restaurantId),
  id: e.id,
  name: e.name,
  email: e.email,
  birthday: e.birthday?.slice(0, 10) ?? '',
  position: e.position,
  payType: e.payType,
  payRate: String(Number(e.payRate)),
  shiftDays: e.shiftDays,
  shiftStart: e.shiftStart ?? '',
  shiftEnd: e.shiftEnd ?? '',
  bankName: e.bankAccount?.provider ?? '',
  bankLastFour: e.bankAccount?.lastFour,
});

// A copy keeps the shared setup (store, role, pay, shift) and leaves personal fields blank.
export const duplicateDraft = (d: Draft): Draft => ({
  ...d,
  key: nextKey(),
  id: undefined,
  name: '',
  email: '',
  birthday: '',
  bankAccount: '',
  bankLastFour: null,
  error: undefined,
});

const validate = (d: Draft) => {
  if (!d.storeId) return 'Choose a store.';
  if (!d.name.trim()) return 'Enter the name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return 'Enter a valid email.';
  if (!d.birthday || new Date(d.birthday) > new Date()) return 'Enter a valid birthday.';
  if (!d.position.trim()) return 'Enter a role.';
  if (d.payRate.trim() && !(Number(d.payRate) >= 0)) return 'Enter a valid pay rate.';
  if (d.bankAccount && !/^\d{4,17}$/.test(d.bankAccount)) return 'Bank account must be 4 to 17 digits.';
  return '';
};

const toPayload = (d: Draft): EmployeePayload => ({
  name: d.name.trim(),
  email: d.email.trim(),
  birthday: d.birthday,
  position: d.position.trim(),
  payType: d.payType,
  payRate: d.payRate.trim() ? Number(d.payRate) : 0,
  shiftDays: d.shiftDays,
  shiftStart: d.shiftStart || null,
  shiftEnd: d.shiftEnd || null,
  ...(d.bankAccount ? { bankName: d.bankName.trim(), bankAccount: d.bankAccount } : {}),
});

type Props = {
  drafts: Draft[];
  setDrafts: (update: (current: Draft[]) => Draft[]) => void;
  stores: { id: string; name: string }[];
  onSaved: () => void;
};

const cell = 'h-8 min-w-24 px-2 text-sm';

export default function EmployeeDraftTable({ drafts, setDrafts, stores, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const [count, setCount] = useState('1');

  const patch = (key: string, change: Partial<Draft>) =>
    setDrafts(current => current.map(d => (d.key === key ? { ...d, ...change, error: undefined } : d)));

  const addRows = () => {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 50) return toast.error('Enter a number of rows between 1 and 50.');
    setDrafts(current => [...current, ...Array.from({ length: n }, () => emptyDraft(stores[0]?.id))]);
  };

  const duplicate = (d: Draft) => {
    const n = Number(count);
    const copies = Number.isInteger(n) && n >= 1 && n <= 50 ? n : 1;
    setDrafts(current => {
      const at = current.findIndex(x => x.key === d.key);
      const rows = Array.from({ length: copies }, () => duplicateDraft(d));
      return [...current.slice(0, at + 1), ...rows, ...current.slice(at + 1)];
    });
  };

  const saveAll = async () => {
    const checked = drafts.map(d => ({ ...d, error: validate(d) || undefined }));
    setDrafts(() => checked);
    if (checked.some(d => d.error)) return toast.error('Fix the highlighted rows before saving.');
    setSaving(true);
    const saved = new Set<string>();
    const failures = new Map<string, string>();
    for (const d of checked) {
      try {
        if (d.id) await updateEmployee(d.id, toPayload(d));
        else await createEmployee(d.storeId, toPayload(d));
        saved.add(d.key);
      } catch (e) {
        failures.set(d.key, e instanceof Error ? e.message : 'Unable to save');
      }
    }
    setDrafts(current =>
      current.filter(d => !saved.has(d.key)).map(d => ({ ...d, error: failures.get(d.key) })),
    );
    setSaving(false);
    if (saved.size) {
      toast.success(`${saved.size} employee${saved.size === 1 ? '' : 's'} saved`);
      onSaved();
    }
    if (failures.size) toast.error(`${failures.size} row${failures.size === 1 ? '' : 's'} could not be saved`);
  };

  return (
    <section aria-label="Add or edit employees" className="mt-8 space-y-3">
      <h2 className="text-lg font-semibold">Add / edit employees</h2>
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full min-w-[1500px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              {['Store', 'Name', 'Email', 'Birthday', 'Role', 'Pay', 'Shift days', 'Start', 'End', 'Bank', 'Account', ''].map(
                h => (
                  <th key={h} className="px-2 py-2">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {drafts.map((d, i) => (
              <tr key={d.key} className={`border-t align-top ${d.error ? 'bg-red-50' : ''}`}>
                <td className="px-2 py-2">
                  <select
                    aria-label={`Store for row ${i + 1}`}
                    className={`${cell} rounded-md border bg-transparent`}
                    value={d.storeId}
                    disabled={!!d.id || saving}
                    onChange={e => patch(d.key, { storeId: e.target.value })}
                  >
                    {stores.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Name for row ${i + 1}`} className={cell} disabled={saving} value={d.name} onChange={e => patch(d.key, { name: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Email for row ${i + 1}`} type="email" className={cell} disabled={saving} value={d.email} onChange={e => patch(d.key, { email: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Birthday for row ${i + 1}`} type="date" className={cell} disabled={saving} value={d.birthday} onChange={e => patch(d.key, { birthday: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Role for row ${i + 1}`} className={cell} disabled={saving} value={d.position} onChange={e => patch(d.key, { position: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <div className="flex gap-1">
                    <select
                      aria-label={`Pay type for row ${i + 1}`}
                      className={`${cell} rounded-md border bg-transparent`}
                      disabled={saving}
                      value={d.payType}
                      onChange={e => patch(d.key, { payType: e.target.value as Draft['payType'] })}
                    >
                      <option value="hourly">Hourly</option>
                      <option value="salary">Salary</option>
                    </select>
                    <Input aria-label={`Pay rate for row ${i + 1}`} type="number" min="0" step="0.01" className={`${cell} w-24`} disabled={saving} value={d.payRate} onChange={e => patch(d.key, { payRate: e.target.value })} />
                  </div>
                </td>
                <td className="px-2 py-2">
                  <div className="flex gap-1">
                    {WEEKDAYS.map(day => (
                      <label key={day} className="flex flex-col items-center text-[10px] capitalize">
                        {day.slice(0, 2)}
                        <input
                          type="checkbox"
                          aria-label={`${day} for row ${i + 1}`}
                          disabled={saving}
                          checked={d.shiftDays.includes(day)}
                          onChange={() =>
                            patch(d.key, {
                              shiftDays: d.shiftDays.includes(day)
                                ? d.shiftDays.filter(x => x !== day)
                                : [...d.shiftDays, day],
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Shift start for row ${i + 1}`} type="time" className={cell} disabled={saving} value={d.shiftStart} onChange={e => patch(d.key, { shiftStart: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Shift end for row ${i + 1}`} type="time" className={cell} disabled={saving} value={d.shiftEnd} onChange={e => patch(d.key, { shiftEnd: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input aria-label={`Bank name for row ${i + 1}`} className={cell} disabled={saving} value={d.bankName} onChange={e => patch(d.key, { bankName: e.target.value })} />
                </td>
                <td className="px-2 py-2">
                  <Input
                    aria-label={`Bank account for row ${i + 1}`}
                    inputMode="numeric"
                    autoComplete="off"
                    className={cell}
                    disabled={saving}
                    placeholder={d.bankLastFour ? `•••• ${d.bankLastFour}` : ''}
                    value={d.bankAccount}
                    onChange={e => patch(d.key, { bankAccount: e.target.value.replace(/\D/g, '') })}
                  />
                  {d.error && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {d.error}
                    </p>
                  )}
                </td>
                <td className="px-2 py-2">
                  <div className="flex gap-1">
                    <Button size="icon" variant="outline" disabled={saving} aria-label={`Duplicate row ${i + 1}`} onClick={() => duplicate(d)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="outline" disabled={saving} aria-label={`Delete row ${i + 1}`} onClick={() => setDrafts(current => current.filter(x => x.key !== d.key))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          Rows
          <Input aria-label="Number of rows" type="number" min="1" max="50" className="h-9 w-20" value={count} onChange={e => setCount(e.target.value)} />
        </label>
        <Button variant="outline" disabled={saving} onClick={addRows}>
          <Plus className="mr-2 h-4 w-4" /> Add rows
        </Button>
        <Button variant="outline" disabled={saving} onClick={() => setDrafts(() => [])}>
          Cancel
        </Button>
        <Button disabled={saving || drafts.length === 0} onClick={() => void saveAll()}>
          {saving ? 'Saving…' : 'Save all'}
        </Button>
      </div>
    </section>
  );
}
