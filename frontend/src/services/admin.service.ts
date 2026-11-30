import api from '@/api/axios';

export type NewAdminAccount = {
  id: string;
  email: string;
  role: ('driver' | 'restaurant_owner')[];
  temporaryPassword: string;
};

export type AdminEmployee = {
  id: string;
  restaurantId: string;
  storeName: string;
  name: string;
  email: string;
  position: string;
  isActive: boolean;
  shiftDays: string[];
  shiftStart: string | null;
  shiftEnd: string | null;
  createdAt: string;
};

export type AdminEmployeePayload = Pick<AdminEmployee, 'name' | 'email' | 'position'>;

const errorMessage = (error: any, fallback: string) => error.response?.data?.message || fallback;

export const createAdminAccounts = async (
  accounts: { email: string; role: 'driver' | 'restaurant_owner' }[],
) => {
  try {
    const response = await api.post<{ accounts: NewAdminAccount[] }>('/admin/accounts', {
      accounts,
    });
    return response.data.accounts;
  } catch (error: any) {
    throw new Error(errorMessage(error, 'Unable to create accounts.'));
  }
};

export const getAllAdminEmployees = async () => {
  try {
    const response = await api.get<AdminEmployee[]>('/employees/admin/all');
    return response.data;
  } catch (error: any) {
    throw new Error(errorMessage(error, 'Unable to load employees.'));
  }
};

export const saveAdminEmployee = async (
  storeId: string,
  employee: AdminEmployeePayload,
  id?: string,
) => {
  try {
    const response = id
      ? await api.patch<AdminEmployee>(`/employees/admin/${id}`, employee)
      : await api.post<AdminEmployee>(`/employees/admin/store/${storeId}`, employee);
    return response.data;
  } catch (error: any) {
    throw new Error(errorMessage(error, 'Unable to save employee.'));
  }
};

export const deleteAdminEmployee = async (id: string) => {
  try {
    await api.delete(`/employees/admin/${id}`);
  } catch (error: any) {
    throw new Error(errorMessage(error, 'Unable to remove employee.'));
  }
};
