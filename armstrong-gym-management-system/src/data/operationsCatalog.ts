export interface GymPlan {
  name: string;
  price: number;
  months: number;
  bonusMonths: number;
  familyMembers: number;
  registrationFree: boolean;
  active: boolean;
  features: string;
}

export const INITIAL_GYM_PLANS: GymPlan[] = [
  { name: 'Monthly', price: 5000, months: 1, bonusMonths: 0, familyMembers: 1, registrationFree: false, active: true, features: 'Gym access' },
  { name: 'Quarterly', price: 15000, months: 3, bonusMonths: 0, familyMembers: 1, registrationFree: true, active: true, features: 'Gym access' },
  { name: 'Half-Yearly', price: 25000, months: 6, bonusMonths: 1, familyMembers: 1, registrationFree: true, active: true, features: 'Gym access' },
  { name: 'Yearly', price: 50000, months: 12, bonusMonths: 2, familyMembers: 1, registrationFree: true, active: true, features: 'Gym access' },
  ...[2, 3, 4].map((n, i) => ({
    name: `Family ${n} Members`, price: [9000, 12000, 15000][i], months: 1,
    bonusMonths: 0, familyMembers: n, registrationFree: true, active: true, features: 'Same-family membership',
  })),
];

export type OperationKind = 'plan' | 'day-pass' | 'staff' | 'payroll' | 'device-log' | 'training' | 'payroll-settings';
export interface OperationRecord<T = Record<string, unknown>> {
  id: number;
  kind: OperationKind;
  data: T;
  createdAt: string;
}
export interface DayPass {
  name: string; phone: string; passType: string; validUntil: string;
  amount: number; date: string; method: string;
}
export interface StaffRecord {
  name: string; phone: string; role: string; monthlySalary: number; shift: string; active: boolean;
}
export interface PayrollRecord {
  staffId: string; name: string; periodStart: string; periodEnd: string;
  presentDays: number; dailyRate: number; lateFine: number; net: number;
}
export interface DeviceLog {
  memberId: string; name: string; date: string; time: string;
  type: string; fee: string; message: string; source: string;
}
export interface TrainingProduct { name: string; price: number; active: boolean }
