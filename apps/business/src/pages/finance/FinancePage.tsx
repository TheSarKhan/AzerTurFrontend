import { Card, DateRangePicker, PageHeader, Tabs, toIsoDate, type DateRange } from '@aztrip/ui';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { CommissionTab, ExpensesTab, OverviewTab, PaymentsTab } from './FinanceTabs';

const TABS = [['overview', 'İcmal'], ['payments', 'Ödənişlər'], ['expenses', 'Xərclər'], ['commission', 'Komissiya və hesablaşma']] as const;

/** Last 30 days: a month-to-date default would look empty on the 1st of every month. */
function last30Days(): DateRange {
  const now = new Date();
  return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)), to: toIsoDate(now) };
}

export function FinancePage() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([v]) => v === params.get('tab')) ? params.get('tab')! : 'overview';
  const [period, setPeriod] = useState<DateRange>(last30Days);

  return (
    <>
      <PageHeader
        title="Maliyyə"
        description="Gəlir, xərclər və AzTrip ilə hesablaşmalar."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }]}
        actions={tab !== 'commission' && <DateRangePicker value={period} onChange={(r) => r.from && r.to && setPeriod(r)} label="Dövr" placeholder="Dövr seçin" />}
      />
      <Card padded={false} className="overflow-hidden">
        <div className="px-4 pt-2 md:px-6">
          <Tabs label="Maliyyə bölmələri" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={TABS.map(([value, label]) => ({ value, label }))} />
        </div>
        <div className="p-4 md:p-6">
          {tab === 'overview' && <OverviewTab period={period} />}
          {tab === 'payments' && <PaymentsTab period={period} />}
          {tab === 'expenses' && <ExpensesTab period={period} canManage={can('finance.manage')} canExport={can('finance.export')} />}
          {tab === 'commission' && <CommissionTab canManage={can('finance.manage')} />}
        </div>
      </Card>
    </>
  );
}
