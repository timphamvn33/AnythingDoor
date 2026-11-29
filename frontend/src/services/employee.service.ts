import api from '@/api/axios';

export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export type OffReason = 'on_leave' | 'sick_leave' | 'not_notified';

export const OFF_REASON_LABELS: Record<OffReason, string> = {
  on_leave: 'On leave',
  sick_leave: 'Sick leave',
  not_notified: 'Not notified',
};

export type Leave = {
  id: string;
  type: 'pto' | 'sick';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  startsAt: string;
  endsAt: string;
};

export const leaveDate = (value: string) => new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' });

// The employee returns the day after the last leave day.
export const comebackDate = (endsAt: string) => {
  const next = new Date(endsAt);
  next.setUTCDate(next.getUTCDate() + 1);
  return leaveDate(next.toISOString());
};

export type Employee = {
  id: string;
  restaurantId: string;
  storeName?: string;
  name: string;
  email: string;
  birthday: string | null;
  position: string;
  payType: 'hourly' | 'salary';
  payRate: number | string;
  shiftDays: Weekday[];
  shiftStart: string | null;
  shiftEnd: string | null;
  isWorking: boolean;
  offReason: OffReason | null;
  createdAt: string;
  leaveRequested: boolean;
  leaves: Leave[];
  lastClockIn: string | null;
  lastClockOut: string | null;
  clockedIn: boolean;
  bankAccount: { provider: string; lastFour: string | null } | null;
};

export type EmployeePayload = {
  name: string;
  email: string;
  birthday: string;
  position: string;
  payType: 'hourly' | 'salary';
  payRate: number;
  shiftDays: Weekday[];
  shiftStart: string | null;
  shiftEnd: string | null;
  bankName?: string;
  bankAccount?: string;
};

const request = async <T>(call: () => Promise<{ data: T }>, fallback: string) => {
  try {
    return (await call()).data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || fallback);
  }
};

export const getEmployees = (ownerId: string) =>
  request<Employee[]>(() => api.get(`employees/owner/${ownerId}`), 'Unable to load employees');

export const createEmployee = (storeId: string, data: EmployeePayload) =>
  request<Employee>(() => api.post(`employees/store/${storeId}`, data), 'Unable to add the employee');

export const updateEmployee = (id: string, data: Partial<EmployeePayload>) =>
  request<Employee>(() => api.patch(`employees/${id}`, data), 'Unable to update the employee');

export const deleteEmployee = (id: string) =>
  request<{ id: string }>(() => api.delete(`employees/${id}`), 'Unable to remove the employee');

export const clockEmployee = (id: string, direction: 'in' | 'out') =>
  request<Employee>(
    () => api.post(`employees/${id}/clock-${direction}`),
    `Unable to clock ${direction} the employee`,
  );

export const setEmployeeStatus = (id: string, isWorking: boolean, offReason?: OffReason) =>
  request<Employee>(
    () => api.post(`employees/${id}/status`, { isWorking, offReason }),
    'Unable to update the status',
  );

export const requestEmployeeLeave = (
  id: string,
  data: { type: 'pto' | 'sick'; startsAt: string; endsAt: string },
) => request<Employee>(() => api.post(`employees/${id}/leave`, data), 'Unable to record the leave');

export const resolveEmployeeLeave = (id: string, status: 'approved' | 'rejected', leaveId?: string) =>
  request<Employee>(
    () => api.post(`employees/${id}/leave/resolve`, { status, leaveId }),
    'Unable to update the leave request',
  );

export type WorkOrder = {
  id: string;
  status: string;
  createdAt: string;
  orderItems: { id: string; itemName?: string | null; quantity: number }[];
};

export const getMyWork = () => request<Employee[]>(() => api.get('my-work'), 'Unable to load your work');

export const myClock = (id: string, direction: 'in' | 'out') =>
  request<Employee>(() => api.post(`my-work/${id}/clock-${direction}`), `Unable to clock ${direction}`);

export const myLeave = (id: string, data: { type: 'pto' | 'sick'; startsAt: string; endsAt: string }) =>
  request<Employee>(() => api.post(`my-work/${id}/leave`, data), 'Unable to request leave');

export const getMyWorkOrders = (storeId: string) =>
  request<WorkOrder[]>(() => api.get(`my-work/store/${storeId}/orders`), 'Unable to load orders');
