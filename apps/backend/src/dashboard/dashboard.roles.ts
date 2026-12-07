import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { RolesCatalog } from '../auth/permissions/roles-catalog';

export function registerDashboardRoles(): void {
  RolesCatalog.register(DASHBOARD_PERMISSIONS.READ);
  RolesCatalog.register(DASHBOARD_PERMISSIONS.REPORT);
  RolesCatalog.register(DASHBOARD_PERMISSIONS.SETTINGS);
}
