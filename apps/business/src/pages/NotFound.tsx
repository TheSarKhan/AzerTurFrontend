import { ButtonLink, EmptyState } from '@aztrip/ui';

export function NotFoundPage() {
  return <EmptyState illustration="error-404" title="Səhifə tapılmadı" description="Ünvan səhv yazılıb və ya səhifə köçürülüb." action={<ButtonLink to="/">İdarə panelinə qayıt</ButtonLink>} />;
}
