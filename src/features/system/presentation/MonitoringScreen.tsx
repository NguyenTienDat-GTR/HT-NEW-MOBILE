import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { fmtNumber } from '@/core/domain/number-format';
import { useResourceGateway } from '@/shared/resource/resource-context';
import { TrendChart } from '@/shared/charts/TrendChart';
import { ChartCard } from '@/shared/charts/ChartCard';
import { useTheme } from '@/shared/theme/theme-provider';
import { Banner } from '@/shared/ui/Banner';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { FilterChips } from '@/shared/ui/FilterChips';
import { InfoRow } from '@/shared/ui/InfoRow';
import { LoadingState } from '@/shared/ui/LoadingState';
import { Screen } from '@/shared/ui/Screen';
import { Text } from '@/shared/ui/Text';

type Summary = {
  totalRequests: number; serverErrors: number; deniedRequests: number;
  failedLogins: number; uniqueIps: number; uniqueAccounts: number;
  privateIpRequests: number; p95Ms: number | null;
};
type Endpoint = { method: string; path: string; requests: number; serverErrors: number; p95Ms: number | null };
type Overview = {
  generatedAt: string; summary: Summary; rateLimitedRequests: number | null;
  ipDataReliable: boolean;
  timeline: { time: string; requests: number; serverErrors: number; deniedRequests: number; p95Ms: number | null }[];
  alerts: { code: string; severity: string; title: string; detail: string }[];
  topIps: { ipAddress: string; requests: number; accounts: number; errors: number; deniedRequests: number; failedLogins: number; lastSeenAt: string }[];
  topAccounts: { username: string; requests: number; ipAddresses: number; errors: number; lastSeenAt: string }[];
  busiestEndpoints: Endpoint[]; slowestEndpoints: Endpoint[];
};

const RANGES = [
  { value: '1', label: '1 giờ' }, { value: '6', label: '6 giờ' },
  { value: '24', label: '24 giờ' }, { value: '72', label: '3 ngày' },
  { value: '168', label: '7 ngày' }, { value: '240', label: '10 ngày' },
] as const;
const time = (value: string) => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const duration = (value: number | null) => value == null ? '—' : `${fmtNumber(value)} ms`;

export function MonitoringScreen() {
  const gateway = useResourceGateway();
  const { colors, spacing } = useTheme();
  const [hours, setHours] = useState<string>('24');
  const query = useQuery({
    queryKey: ['system', 'monitoring', hours],
    queryFn: () => gateway.call<Overview>('GET', '/system/monitoring/overview', { query: { hours: Number(hours) } }),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  const data = query.data;
  const points = (data?.timeline ?? []).map((point) => ({
    period: point.time,
    values: { requests: point.requests, serverErrors: point.serverErrors, deniedRequests: point.deniedRequests, p95Ms: point.p95Ms },
  }));
  const stats: [string, string][] = data ? [
    ['Tổng request', fmtNumber(data.summary.totalRequests)],
    ['Lỗi hệ thống (5xx)', fmtNumber(data.summary.serverErrors)],
    ['Bị từ chối (401, 403)', fmtNumber(data.summary.deniedRequests)],
    ['Đăng nhập thất bại', fmtNumber(data.summary.failedLogins)],
    ['Bị giới hạn tần suất (429)', data.rateLimitedRequests == null ? '—' : fmtNumber(data.rateLimitedRequests)],
    ['Địa chỉ IP', fmtNumber(data.summary.uniqueIps)],
    ['Tài khoản', fmtNumber(data.summary.uniqueAccounts)],
    ['Thời gian xử lý P95', duration(data.summary.p95Ms)],
  ] : [];
  const chart = (title: string, series: { key: string; label: string; color: string }[]) => (
    <ChartCard title={title}>
      <TrendChart rows={points} series={series} ariaLabel={title} formatPeriod={time} />
    </ChartCard>
  );
  const endpoints = (title: string, rows: Endpoint[]) => (
    <ChartCard title={title}>
      {rows.length ? rows.map((item) => (
        <Card key={`${item.method} ${item.path}`}>
          <Text variant="bodyStrong">{item.method} {item.path}</Text>
          <Text variant="secondary" tone="muted">{fmtNumber(item.requests)} request · {fmtNumber(item.serverErrors)} lỗi 5xx · P95 {duration(item.p95Ms)}</Text>
        </Card>
      )) : <Text tone="muted">Chưa có dữ liệu.</Text>}
    </ChartCard>
  );

  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <Text variant="secondary" tone="muted">Số liệu tự làm mới mỗi phút.</Text>
      <FilterChips options={RANGES} value={hours} onChange={setHours} />
      <Button label="Làm mới" variant="outline" size="sm" onPress={() => void query.refetch()} disabled={query.isFetching} />
      {query.isPending ? <LoadingState /> : null}
      {query.isError ? <Banner tone="danger" message="Không tải được số liệu giám sát. Kéo xuống để thử lại." /> : null}
      {data ? (
        <>
          <Text variant="secondary" tone="muted">Cập nhật lúc {time(data.generatedAt)}</Text>
          <ChartCard title="Cảnh báo bất thường">
            {data.alerts.length ? data.alerts.map((alert) => (
              <Card key={`${alert.code}-${alert.title}`}>
                <Text variant="bodyStrong" tone={alert.severity === 'CRITICAL' ? 'danger' : alert.severity === 'WARNING' ? 'warning' : 'foreground'}>{alert.title}</Text>
                <Text variant="secondary">{alert.detail}</Text>
              </Card>
            )) : <Text>Chưa phát hiện bất thường.</Text>}
          </ChartCard>
          <View style={{ gap: spacing.xs }}>
            {stats.map(([label, value]) => <Card key={label}><InfoRow label={label} value={value} /></Card>)}
          </View>
          {chart('Lưu lượng', [{ key: 'requests', label: 'Request', color: colors.primary }])}
          {chart('Lỗi và từ chối', [
            { key: 'serverErrors', label: 'Lỗi 5xx', color: colors.danger },
            { key: 'deniedRequests', label: 'Bị từ chối', color: colors.warning },
          ])}
          {chart('Thời gian xử lý P95 (ms)', [{ key: 'p95Ms', label: 'P95', color: colors.primary }])}
          <ChartCard title="Địa chỉ IP" description={data.ipDataReliable ? 'Các địa chỉ gửi nhiều request nhất.' : 'Phần lớn là địa chỉ nội bộ.'}>
            {data.topIps.map((item) => <Card key={item.ipAddress}><Text variant="bodyStrong">{item.ipAddress}</Text><Text variant="secondary">{fmtNumber(item.requests)} request · {fmtNumber(item.errors)} lỗi · {fmtNumber(item.failedLogins)} đăng nhập thất bại</Text></Card>)}
          </ChartCard>
          <ChartCard title="Tài khoản">
            {data.topAccounts.map((item) => <Card key={item.username}><Text variant="bodyStrong">{item.username}</Text><Text variant="secondary">{fmtNumber(item.requests)} request · {fmtNumber(item.errors)} lỗi · {fmtNumber(item.ipAddresses)} IP</Text></Card>)}
          </ChartCard>
          {endpoints('API gọi nhiều nhất', data.busiestEndpoints)}
          {endpoints('API chậm nhất', data.slowestEndpoints)}
        </>
      ) : null}
    </Screen>
  );
}
