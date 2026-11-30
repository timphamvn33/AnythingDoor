import { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getStores } from '@/services/store.service';
import type { Store } from '@/types/store.types';
import {
  deleteAdminEmployee,
  getAllAdminEmployees,
  saveAdminEmployee,
  type AdminEmployee,
} from '@/services/admin.service';
import { toast, Toaster } from 'sonner';

type FormRow = { name: string; email: string; position: string; storeId: string };
const emptyForm = (storeId = ''): FormRow => ({ name: '', email: '', position: 'waiter', storeId });

export default function AdminEmployees() {
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [form, setForm] = useState<FormRow>(emptyForm());
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [employeeRows, storeResponse] = await Promise.all([
        getAllAdminEmployees(),
        getStores('', true),
      ]);
      setEmployees(employeeRows);
      setStores(storeResponse?.data || []);
      setForm(current => ({
        ...current,
        storeId: current.storeId || storeResponse?.data?.[0]?.id || '',
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to load employees.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async () => {
    if (!form.storeId || !form.name.trim() || !form.email.trim() || !form.position.trim()) {
      toast.error('Choose a store and enter an employee name, email, and role.');
      return;
    }
    setSaving(true);
    try {
      await saveAdminEmployee(
        form.storeId,
        {
          name: form.name.trim(),
          email: form.email.trim(),
          position: form.position.trim(),
        },
        editing ?? undefined,
      );
      setEditing(null);
      setForm(emptyForm(stores[0]?.id));
      await load();
      toast.success(editing ? 'Employee updated.' : 'Employee created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (employee: AdminEmployee) => {
    setEditing(employee.id);
    setForm({
      name: employee.name,
      email: employee.email,
      position: employee.position,
      storeId: employee.restaurantId,
    });
  };

  const remove = async (employee: AdminEmployee) => {
    if (!window.confirm(`Remove ${employee.name}?`)) return;
    try {
      await deleteAdminEmployee(employee.id);
      setEmployees(current => current.filter(row => row.id !== employee.id));
      toast.success('Employee removed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to remove employee.');
    }
  };

  return (
    <PageWrapper>
      <Navbar />
      <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
        <div>
          <h1 className="text-2xl font-bold">Manage employees</h1>
          <p className="mt-1 text-sm text-gray-600">
            Employee pay and personal information is not available in this admin view.
          </p>
        </div>
        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">{editing ? 'Edit employee' : 'Add employee'}</h2>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              aria-label="Store"
              className="h-10 rounded-md border bg-white px-3"
              value={form.storeId}
              disabled={Boolean(editing)}
              onChange={event => setForm({ ...form, storeId: event.target.value })}
            >
              <option value="">Select a store</option>
              {stores.map(store => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
            <Input
              aria-label="Employee name"
              placeholder="Name"
              value={form.name}
              onChange={event => setForm({ ...form, name: event.target.value })}
            />
            <Input
              aria-label="Employee email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={event => setForm({ ...form, email: event.target.value })}
            />
            <Input
              aria-label="Employee role"
              placeholder="Role"
              value={form.position}
              onChange={event => setForm({ ...form, position: event.target.value })}
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            {editing && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setForm(emptyForm(stores[0]?.id));
                }}
              >
                Cancel
              </Button>
            )}
            <Button disabled={saving || stores.length === 0} onClick={() => void save()}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add employee'}
            </Button>
          </div>
        </section>
        {loading ? (
          <p>Loading employees…</p>
        ) : employees.length === 0 ? (
          <p className="rounded-lg border bg-white p-6 text-center text-gray-600">
            No employees found.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                <tr>
                  {['Name', 'Email', 'Role', 'Store', 'Actions'].map(label => (
                    <th key={label} className="px-4 py-3">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map(employee => (
                  <tr key={employee.id} className="border-t">
                    <td className="px-4 py-3">{employee.name}</td>
                    <td className="px-4 py-3">{employee.email}</td>
                    <td className="px-4 py-3">{employee.position}</td>
                    <td className="px-4 py-3">{employee.storeName}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => startEdit(employee)}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => void remove(employee)}
                        >
                          Remove
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Toaster richColors position="top-center" />
    </PageWrapper>
  );
}
