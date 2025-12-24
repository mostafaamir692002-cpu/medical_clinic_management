import { BarChart3, Users, Calendar, FileText, CreditCard, Settings, ClipboardCheck, Stethoscope } from 'lucide-react';
import type { ComponentType } from 'react';

export type NavItem = {
  name: string;
  href: string;
  icon: ComponentType<any>;
  permission?: string | null;
  requiredRoles?: string[];
  badgeKey?: 'pendingApprovals' | null;
  order?: number;
};

export const NAV_ITEMS: NavItem[] = [
  { name: 'لوحة التحكم', href: '/dashboard', icon: BarChart3, permission: null, order: 10 },
  { name: 'المرضى', href: '/patients', icon: Users, permission: 'view_patients', order: 20 },
  { name: 'الزيارات', href: '/visits', icon: Calendar, permission: 'view_visits', order: 30 },
  { name: 'الإجراءات الطبية', href: '/procedures', icon: Stethoscope, permission: 'view_procedures', order: 40 },
  { name: 'الموافقات', href: '/approvals', icon: ClipboardCheck, permission: 'view_approvals', requiredRoles: ['admin', 'branch_manager'], badgeKey: 'pendingApprovals', order: 50 },
  { name: 'الفواتير', href: '/billing/invoices', icon: FileText, permission: 'view_invoices', order: 60 },
  { name: 'المدفوعات', href: '/payments', icon: CreditCard, permission: 'view_payments', order: 70 },
  { name: 'التقارير', href: '/reports', icon: BarChart3, permission: 'view_reports', order: 80 },
  { name: 'الإعدادات', href: '/settings', icon: Settings, permission: 'manage_doctors', requiredRoles: ['admin'], order: 90 },
];
