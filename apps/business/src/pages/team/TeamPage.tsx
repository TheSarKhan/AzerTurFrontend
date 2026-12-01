import { Card, PageHeader, Tabs } from '@aztrip/ui';
import { useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { MembersTab } from './MembersTab';
import { RolesTab } from './RolesTab';

export function TeamPage() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = [['members', 'Əməkdaşlar'] as const, ...(can('roles.view') ? [['roles', 'Rollar və icazələr'] as const] : [])];
  const tab = tabs.some(([v]) => v === params.get('tab')) ? params.get('tab')! : 'members';
  return (
    <>
      <PageHeader title="Komanda" description="Əməkdaşlar, rolları və icazələri." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Komanda' }]} />
      <Card padded={false} className="overflow-hidden">
        {tabs.length > 1 && <div className="px-4 pt-2 md:px-6"><Tabs label="Komanda bölmələri" value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} items={tabs.map(([value, label]) => ({ value, label }))} /></div>}
        <div className="p-4 md:p-6">{tab === 'roles' ? <RolesTab /> : <MembersTab />}</div>
      </Card>
    </>
  );
}
