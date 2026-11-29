import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LoadingCards from '@/components/skeletons/LoadingCards';
import { getStores } from '@/services/store.service';
import type { Store } from '@/types/store.types';
import EmployeeDraftTable, {
  draftFromEmployee,
  duplicateDraft,
  emptyDraft,
  type Draft,
} from '@/components/shared/EmployeeDraftTable';
import {
  clockEmployee,
  deleteEmployee,
  getEmployees,
  OFF_REASON_LABELS,
  resolveEmployeeLeave,
  leaveDate,
  comebackDate,
  setEmployeeStatus,
  type Employee,
  type OffReason,
} from '@/services/employee.service';

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' }) : '—';
const formatDateTime = (value: string | null) => (value ? new Date(value).toLocaleString() : '—');
const formatShift = (e: Employee) =>
  e.shiftDays.length || e.shiftStart
    ? `${e.shiftDays.map(d => d.slice(0, 3)).join(', ') || 'Any day'}${
        e.shiftStart && e.shiftEnd ? ` ${e.shiftStart}–${e.shiftEnd}` : ''
      }`
    : '—';

export default function Employees() {
  const { id: ownerId = '' } = useParams();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [list, storeRes] = await Promise.all([getEmployees(ownerId), getStores(ownerId)]);
      setEmployees(list);
      setStores(storeRes?.data || []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Unable to load employees');
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    void load();
  }, [load]);

  const replace = (updated: Employee) =>
    setEmployees(current => current.map(e => (e.id === updated.id ? updated : e)));

  const act = async (employee: Employee, action: () => Promise<Employee>, message: string) => {
    setBusyId(employee.id);
    try {
      replace(await action());
      toast.success(message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (employee: Employee) => {
    if (!window.confirm(`Remove ${employee.name}?`)) return;
    setBusyId(employee.id);
    try {
      await deleteEmployee(employee.id);
      setEmployees(current => current.filter(e => e.id !== employee.id));
      toast.success('Employee removed');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to remove the employee');
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = (employee: Employee, value: string) =>
    act(
      employee,
      () =>
        value === 'working'
          ? setEmployeeStatus(employee.id, true)
          : setEmployeeStatus(employee.id, false, value as OffReason),
      'Status updated',
    );

  const pending = (e: Employee) => e.leaves?.find(l => l.status === 'pending');

  const approvedLeave = useMemo(
    () =>
      employees
        .flatMap(employee =>
          (employee.leaves ?? []).filter(l => l.status === 'approved').map(leave => ({ employee, leave })),
        )
        .sort((a, b) => a.leave.startsAt.localeCompare(b.leave.startsAt)),
    [employees],
  );

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter(e =>
      [e.name, e.email, e.position].some(value => value.toLowerCase().includes(term)),
    );
  }, [employees, query]);

  const storeOptions = stores.flatMap(s => (s.id ? [{ id: s.id, name: s.name }] : []));

  const openAdd = () => setDrafts(current => [...current, emptyDraft(storeOptions[0]?.id)]);

  const startEdit = (e: Employee) =>
    setDrafts(current => (current.some(d => d.id === e.id) ? current : [...current, draftFromEmployee(e)]));

  const startDuplicate = (e: Employee) =>
    setDrafts(current => [...current, duplicateDraft(draftFromEmployee(e))]);

  return (
    <PageWrapper>
      <Navbar />
      <main className="p-4 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/landing/stores/owner')}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Your stores
            </Button>
            <h1 className="text-2xl font-bold">Employees</h1>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Input
              aria-label="Search employees"
              placeholder="Search name, email or role"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="sm:w-64"
            />
            <Button onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" /> Add employee
            </Button>
          </div>
        </div>

        {loading ? (
          <LoadingCards label="Loading employees" count={5} />
        ) : loadError ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {loadError}{' '}
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Retry
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-lg border bg-white p-8 text-center text-gray-600">
            {employees.length ? 'No employees match your search.' : 'No employees yet. Add your first employee.'}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                <tr>
                  {[
                    'Name',
                    'Birthday',
                    'Email',
                    'Joined',
                    'Role',
                    'Store',
                    'Shift',
                    'Leave request',
                    'Last clock in',
                    'Last clock out',
                    'Working',
                    'Actions',
                  ].map(h => (
                    <th key={h} className="px-3 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map(e => (
                  <tr key={e.id} className="border-t align-top">
                    <td className="px-3 py-2 font-medium">{e.name}</td>
                    <td className="px-3 py-2">{formatDate(e.birthday)}</td>
                    <td className="px-3 py-2">{e.email}</td>
                    <td className="px-3 py-2">{formatDate(e.createdAt)}</td>
                    <td className="px-3 py-2 capitalize">{e.position}</td>
                    <td className="px-3 py-2">{e.storeName || '—'}</td>
                    <td className="px-3 py-2">{formatShift(e)}</td>
                    <td className="px-3 py-2">
                      {e.leaveRequested ? (
                        <div className="space-y-1">
                          <span>
                            Yes
                            {pending(e) && ` · ${leaveDate(pending(e)!.startsAt)}–${leaveDate(pending(e)!.endsAt)}`}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === e.id}
                              onClick={() =>
                                act(e, () => resolveEmployeeLeave(e.id, 'approved', pending(e)?.id), 'Leave approved')
                              }
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === e.id}
                              onClick={() =>
                                act(e, () => resolveEmployeeLeave(e.id, 'rejected', pending(e)?.id), 'Leave declined')
                              }
                            >
                              Decline
                            </Button>
                          </div>
                        </div>
                      ) : (
                        'No'
                      )}
                    </td>
                    <td className="px-3 py-2">{formatDateTime(e.lastClockIn)}</td>
                    <td className="px-3 py-2">{formatDateTime(e.lastClockOut)}</td>
                    <td className="px-3 py-2">
                      <div className="mb-1">{e.isWorking ? 'Y' : 'N'}</div>
                      <select
                        aria-label={`Status for ${e.name}`}
                        className="h-8 rounded-md border bg-transparent px-1 text-xs"
                        disabled={busyId === e.id}
                        value={e.isWorking ? 'working' : (e.offReason ?? 'not_notified')}
                        onChange={ev => void changeStatus(e, ev.target.value)}
                      >
                        <option value="working">Working</option>
                        {(Object.keys(OFF_REASON_LABELS) as OffReason[]).map(reason => (
                          <option key={reason} value={reason}>
                            {OFF_REASON_LABELS[reason]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === e.id}
                          onClick={() =>
                            act(
                              e,
                              () => clockEmployee(e.id, e.clockedIn ? 'out' : 'in'),
                              e.clockedIn ? 'Clocked out' : 'Clocked in',
                            )
                          }
                        >
                          {e.clockedIn ? 'Clock out' : 'Clock in'}
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          aria-label={`Edit ${e.name}`}
                          onClick={() => startEdit(e)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          aria-label={`Duplicate ${e.name}`}
                          onClick={() => startDuplicate(e)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          aria-label={`Remove ${e.name}`}
                          disabled={busyId === e.id}
                          onClick={() => void remove(e)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !loadError && (
          <section aria-label="Approved leave" className="mt-8 space-y-3">
            <h2 className="text-lg font-semibold">Approved leave</h2>
            {approvedLeave.length === 0 ? (
              <p className="rounded-lg border bg-white p-6 text-center text-gray-600">No approved leave.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                    <tr>
                      {['Employee', 'Store', 'Type', 'Leave from', 'Leave to', 'Comes back'].map(h => (
                        <th key={h} className="px-3 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {approvedLeave.map(({ employee, leave }) => (
                      <tr key={leave.id} className="border-t">
                        <td className="px-3 py-2 font-medium">{employee.name}</td>
                        <td className="px-3 py-2">{employee.storeName || '—'}</td>
                        <td className="px-3 py-2">{leave.type === 'sick' ? 'Sick' : 'Time off'}</td>
                        <td className="px-3 py-2">{leaveDate(leave.startsAt)}</td>
                        <td className="px-3 py-2">{leaveDate(leave.endsAt)}</td>
                        <td className="px-3 py-2">{comebackDate(leave.endsAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
      {drafts.length > 0 && (
        <div className="px-4 pb-8 md:px-8">
          <EmployeeDraftTable
            drafts={drafts}
            setDrafts={setDrafts}
            stores={storeOptions}
            onSaved={() => void load()}
          />
        </div>
      )}
      <Toaster richColors position="top-center" />
    </PageWrapper>
  );
}
