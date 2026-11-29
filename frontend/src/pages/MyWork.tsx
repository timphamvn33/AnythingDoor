import { useCallback, useEffect, useState } from 'react';
import { toast, Toaster } from 'sonner';
import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LoadingCards from '@/components/skeletons/LoadingCards';
import {
  getMyWork,
  leaveDate,
  comebackDate,
  getMyWorkOrders,
  myClock,
  myLeave,
  OFF_REASON_LABELS,
  type Employee,
  type WorkOrder,
} from '@/services/employee.service';

const dateTime = (value: string | null) => (value ? new Date(value).toLocaleString() : '—');

function Workplace({ job, onChange }: { job: Employee; onChange: (job: Employee) => void }) {
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<WorkOrder[] | null>(null);
  const [leave, setLeave] = useState({ type: 'pto' as 'pto' | 'sick', startsAt: '', endsAt: '' });

  const run = async (action: () => Promise<Employee>, message: string) => {
    setBusy(true);
    try {
      onChange(await action());
      toast.success(message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const loadOrders = async () => {
    try {
      setOrders(await getMyWorkOrders(job.restaurantId));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to load orders');
    }
  };

  const submitLeave = () => {
    if (!leave.startsAt || !leave.endsAt || leave.endsAt < leave.startsAt) {
      return toast.error('Choose valid leave dates.');
    }
    void run(() => myLeave(job.id, leave), 'Leave request sent').then(() =>
      setLeave({ type: 'pto', startsAt: '', endsAt: '' }),
    );
  };

  return (
    <section className="space-y-4 rounded-xl border bg-white p-4 shadow-sm" aria-label={job.storeName}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{job.storeName}</h2>
          <p className="text-sm capitalize text-gray-600">
            {job.position} · {job.shiftDays.map(d => d.slice(0, 3)).join(', ') || 'No shift days'}
            {job.shiftStart && job.shiftEnd ? ` ${job.shiftStart}–${job.shiftEnd}` : ''}
          </p>
        </div>
        <Button disabled={busy} onClick={() => run(() => myClock(job.id, job.clockedIn ? 'out' : 'in'), job.clockedIn ? 'Clocked out' : 'Clocked in')}>
          {job.clockedIn ? 'Clock out' : 'Clock in'}
        </Button>
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-4">
        <div><dt className="text-gray-500">Working</dt><dd>{job.isWorking ? 'Y' : 'N'}{!job.isWorking && job.offReason ? ` · ${OFF_REASON_LABELS[job.offReason]}` : ''}</dd></div>
        <div><dt className="text-gray-500">Last clock in</dt><dd>{dateTime(job.lastClockIn)}</dd></div>
        <div><dt className="text-gray-500">Last clock out</dt><dd>{dateTime(job.lastClockOut)}</dd></div>
        <div><dt className="text-gray-500">Leave request pending</dt><dd>{job.leaveRequested ? 'Yes' : 'No'}</dd></div>
      </dl>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Leave type
          <select className="mt-1 h-9 rounded-md border bg-transparent px-2" value={leave.type} onChange={e => setLeave({ ...leave, type: e.target.value as 'pto' | 'sick' })}>
            <option value="pto">Time off</option>
            <option value="sick">Sick</option>
          </select>
        </label>
        <label className="text-sm">From <Input type="date" value={leave.startsAt} onChange={e => setLeave({ ...leave, startsAt: e.target.value })} /></label>
        <label className="text-sm">To <Input type="date" value={leave.endsAt} onChange={e => setLeave({ ...leave, endsAt: e.target.value })} /></label>
        <Button variant="outline" disabled={busy} onClick={submitLeave}>Request leave</Button>
      </div>
      <div className="space-y-2">
        <h3 className="font-medium">My leave requests</h3>
        {job.leaves.length === 0 ? (
          <p className="text-sm text-gray-600">No leave requests yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                <tr>
                  {['Type', 'From', 'To', 'Comes back', 'Status'].map(h => (
                    <th key={h} className="px-3 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {job.leaves.map(l => (
                  <tr key={l.id} className="border-t">
                    <td className="px-3 py-2">{l.type === 'sick' ? 'Sick' : 'Time off'}</td>
                    <td className="px-3 py-2">{leaveDate(l.startsAt)}</td>
                    <td className="px-3 py-2">{leaveDate(l.endsAt)}</td>
                    <td className="px-3 py-2">{comebackDate(l.endsAt)}</td>
                    <td className="px-3 py-2 capitalize">{l.status === 'pending' ? 'Waiting for owner' : l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={() => void loadOrders()}>
          {orders ? 'Refresh orders' : 'View incoming orders'}
        </Button>
        {orders && (
          <ul className="mt-3 space-y-2 text-sm">
            {orders.length === 0 && <li className="text-gray-600">No active orders.</li>}
            {orders.map(o => (
              <li key={o.id} className="rounded-md border p-2">
                <span className="font-medium capitalize">{o.status}</span> · {dateTime(o.createdAt)}
                <div className="text-gray-600">{o.orderItems.map(i => `${i.quantity}× ${i.itemName ?? 'Item'}`).join(', ')}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function MyWork() {
  const [jobs, setJobs] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setJobs(await getMyWork());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load your work');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageWrapper>
      <Navbar />
      <main className="space-y-4 p-4 md:p-8">
        <h1 className="text-2xl font-bold">My Work</h1>
        {loading ? (
          <LoadingCards label="Loading your work" count={2} />
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error} <Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
          </div>
        ) : jobs.length === 0 ? (
          <p className="rounded-lg border bg-white p-8 text-center text-gray-600">
            You are not listed as an employee of any restaurant yet.
          </p>
        ) : (
          jobs.map(job => (
            <Workplace key={job.id} job={job} onChange={updated => setJobs(cur => cur.map(j => (j.id === updated.id ? { ...updated, storeName: j.storeName } : j)))} />
          ))
        )}
      </main>
      <Toaster richColors position="top-center" />
    </PageWrapper>
  );
}
