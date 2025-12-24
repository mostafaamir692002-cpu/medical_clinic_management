export type Role = 'admin' | 'branch_manager' | 'doctor' | 'reception' | 'accountant' | 'nurse';

export interface UserSummary {
  id: string;
  name: string;
  role: Role;
  branch_id?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO
  end?: string; // ISO
  patient_id?: string;
  doctor_id?: string;
  visit_id?: string;
  status?: string;
}

export interface KPIItem {
  key: string;
  value: number;
  trend?: number; // percent change
}
