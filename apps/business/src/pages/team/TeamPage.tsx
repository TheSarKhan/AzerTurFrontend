import { Card, PageHeader } from '@aztrip/ui';
import { useAuth } from '../../auth/AuthProvider';
import { MembersTab } from './MembersTab';
import { RolesTab } from './RolesTab';

export function TeamPage() {
  const { can } = useAuth();
  return (
    <>
      <PageHeader title="Komanda" description="Əməkdaşlar, rolları və icazələri." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Komanda' }]} />
      <div className="flex flex-col gap-6">
        <Card>
          <div className="mb-4"><h2 className="type-p-section text-fg">Əməkdaşlar</h2><p className="type-p-body text-fg-2">Panelə girişi olan insanlar.</p></div>
          <MembersTab />
        </Card>
        {can('roles.view') && (
          <Card>
            <div className="mb-4"><h2 className="type-p-section text-fg">Rollar və icazələr</h2></div>
            <RolesTab />
          </Card>
        )}
      </div>
    </>
  );
}
