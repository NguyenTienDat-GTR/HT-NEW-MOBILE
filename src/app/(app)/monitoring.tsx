import { hasPermission } from '@/core/domain/permissions';
import { useAuthStore } from '@/features/auth/presentation/auth-store';
import { MonitoringScreen } from '@/features/system/presentation/MonitoringScreen';
import { Banner } from '@/shared/ui/Banner';

export default function MonitoringRoute() {
  const user = useAuthStore((state) => state.user);
  if (!user || user.unitLocked || !hasPermission(user, 'system.audit_log.read.all'))
    return <Banner tone="danger" message="Bạn không có quyền xem giám sát hệ thống." />;
  return <MonitoringScreen />;
}
