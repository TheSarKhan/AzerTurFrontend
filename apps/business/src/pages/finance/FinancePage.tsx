import { Card, DateRangePicker, PageHeader, toIsoDate, type DateRange } from '@aztrip/ui';
import { Outlet, useOutletContext } from 'react-router';
import { useState, type ReactNode } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { CommissionTab, ExpensesTab, OverviewTab, PaymentsTab } from './FinanceTabs';

/** Last 30 days: a month-to-date default would look empty on the 1st of every month. */
function last30Days(): DateRange {
  const now = new Date();
  return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)), to: toIsoDate(now) };
}

interface PeriodCtx { period: DateRange; setPeriod: (r: DateRange) => void }

/** Finance pages share one period, so moving between them in the sidebar keeps the chosen dates. */
export function FinanceLayout() {
  const [period, setPeriod] = useState<DateRange>(last30Days);
  return <Outlet context={{ period, setPeriod } satisfies PeriodCtx} />;
}

function Page({ title, description, withPeriod, actions, children }: { title: string; description: string; withPeriod?: boolean; actions?: ReactNode; children: ReactNode }) {
  const { period, setPeriod } = useOutletContext<PeriodCtx>();
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə', to: '/finance' }, ...(title === 'Maliyyə icmalı' ? [] : [{ label: title }])]}
        actions={<>{actions}{withPeriod && <DateRangePicker value={period} onChange={(r) => r.from && r.to && setPeriod(r)} label="Dövr" placeholder="Dövr seçin" />}</>}
      />
      {children}
    </>
  );
}

export function FinanceOverviewPage() {
  const { period } = useOutletContext<PeriodCtx>();
  return <Page title="Maliyyə icmalı" description="Gəlir, xərclər və AzTrip ilə hesablaşmalar." withPeriod><OverviewTab period={period} /></Page>;
}

export function FinancePaymentsPage() {
  const { period } = useOutletContext<PeriodCtx>();
  return <Page title="Ödənişlər" description="Seçilən dövrdə qəbul edilən ödənişlər." withPeriod><Card><PaymentsTab period={period} /></Card></Page>;
}

export function FinanceExpensesPage() {
  const { can } = useAuth();
  const { period } = useOutletContext<PeriodCtx>();
  return <Page title="Xərclər" description="Seçilən dövrdəki xərclər." withPeriod><Card><ExpensesTab period={period} canManage={can('finance.manage')} canExport={can('finance.export')} /></Card></Page>;
}

export function FinanceCommissionPage() {
  const { can } = useAuth();
  return <Page title="Komissiya və hesablaşma" description="AzTrip komissiyası və dövr üzrə hesablar."><Card><CommissionTab canManage={can('finance.manage')} /></Card></Page>;
}
