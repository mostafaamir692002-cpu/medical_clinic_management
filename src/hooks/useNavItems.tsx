import { NAV_ITEMS, type NavItem } from '@/app/navConfig';
import { useAuthStore } from '@/store/authStore';
import { useApprovalsStore } from '@/store/approvalsStore';

export function useNavItems(): (NavItem & { badge?: number | undefined })[] {
  const { hasPermission, hasRole } = useAuthStore();
  const { pendingApprovals } = useApprovalsStore();

  const items = NAV_ITEMS.map((item) => {
    const badge = item.badgeKey === 'pendingApprovals' ? pendingApprovals.length : undefined;
    return { ...item, badge };
  }).filter((item) => {
    // Role restriction check
    if (item.requiredRoles && item.requiredRoles.length > 0) {
      const allowed = item.requiredRoles.some((r) => hasRole([r]));
      if (!allowed) return false;
    }

    // Permission check
    if (item.permission) {
      if (!hasPermission(item.permission)) return false;
    }

    return true;
  });

  // Sort by order
  return items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
