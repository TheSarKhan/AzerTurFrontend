import { Card, DateRangePicker, PageHeader, toIsoDate, type DateRange } from '@aztrip/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { CommissionTab, ExpensesTab, OverviewTab, PaymentsTab } from './FinanceTabs';

/** Last 30 days: a month-to-date default would look empty on the 1st of every month. */
function last30Days(): DateRange {
  const now = new Date();
  return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)), to: toIsoDate(now) };
}

function Block({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-6">
      <Card>
        <div className="mb-4"><h2 className="type-p-section text-fg">{title}</h2><p className="type-p-body text-fg-2">{description}</p></div>
        {children}
      </Card>
    </div>
  );
}

export function FinancePage() {
  const { can } = useAuth();
  const { hash } = useLocation();
  const [period, setPeriod] = useState<DateRange>(last30Days);

  // deep links such as /finance#expenses scroll to their section once it has rendered
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <>
      <PageHeader
        title="Maliyyə"
        description="Gəlir, xərclər və AzTrip ilə hesablaşmalar."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }]}
        actions={<DateRangePicker value={period} onChange={(r) => r.from && r.to && setPeriod(r)} label="Dövr" placeholder="Dövr seçin" />}
      />
      <div className="flex flex-col gap-6">
        <OverviewTab period={period} />
        <Block id="payments" title="Ödənişlər" description="Seçilən dövrdə qəbul edilən ödənişlər."><PaymentsTab period={period} /></Block>
        <Block id="expenses" title="Xərclər" description="Seçilən dövrdəki xərclər."><ExpensesTab period={period} canManage={can('finance.manage')} canExport={can('finance.export')} /></Block>
        <Block id="commission" title="Komissiya və hesablaşma" description="AzTrip komissiyası və dövr üzrə hesablar."><CommissionTab canManage={can('finance.manage')} /></Block>
      </div>
    </>
  );
}
