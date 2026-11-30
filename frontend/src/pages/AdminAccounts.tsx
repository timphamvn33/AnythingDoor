import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createAdminAccounts, type NewAdminAccount } from '@/services/admin.service';
import { toast, Toaster } from 'sonner';

type AccountRow = { email: string; role: 'restaurant_owner' | 'driver' };

export default function AdminAccounts() {
  const [params] = useSearchParams();
  const requestedCount = Number(params.get('count'));
  const count =
    Number.isInteger(requestedCount) && requestedCount >= 1 && requestedCount <= 50
      ? requestedCount
      : 1;
  const [rows, setRows] = useState<AccountRow[]>(() =>
    Array.from({ length: count }, () => ({ email: '', role: 'restaurant_owner' })),
  );
  const [created, setCreated] = useState<NewAdminAccount[]>([]);
  const [saving, setSaving] = useState(false);

  const updateRow = (index: number, patch: Partial<AccountRow>) =>
    setRows(current =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
    );

  const submit = async () => {
    if (rows.some(row => !row.email.trim())) {
      toast.error('Enter an email address for every account.');
      return;
    }
    setSaving(true);
    try {
      const accounts = await createAdminAccounts(rows);
      setCreated(accounts);
      toast.success(`${accounts.length} account${accounts.length === 1 ? '' : 's'} created.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create accounts.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageWrapper>
      <Navbar />
      <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-8">
        <div>
          <h1 className="text-2xl font-bold">Create accounts</h1>
          <p className="mt-1 text-sm text-gray-600">
            Add owner or driver accounts. Share each temporary password securely; it is only shown
            here.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">User email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Temporary password</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t">
                  <td className="px-4 py-3">
                    <Input
                      aria-label={`Email for account ${index + 1}`}
                      type="email"
                      autoComplete="off"
                      value={row.email}
                      disabled={saving || created.length > 0}
                      onChange={event => updateRow(index, { email: event.target.value })}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for account ${index + 1}`}
                      className="h-10 rounded-md border bg-white px-3"
                      value={row.role}
                      disabled={saving || created.length > 0}
                      onChange={event =>
                        updateRow(index, { role: event.target.value as AccountRow['role'] })
                      }
                    >
                      <option value="restaurant_owner">Owner</option>
                      <option value="driver">Driver</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {created[index]?.temporaryPassword ?? (
                      <span className="text-gray-400">Generated on create</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {created.length > 0 && (
          <p
            role="status"
            className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          >
            Copy these temporary passwords now. They will not be available after leaving this page.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => window.history.back()}>
            Back
          </Button>
          <Button disabled={saving || created.length > 0} onClick={() => void submit()}>
            {saving ? 'Creating…' : 'Create accounts'}
          </Button>
        </div>
      </main>
      <Toaster richColors position="top-center" />
    </PageWrapper>
  );
}
