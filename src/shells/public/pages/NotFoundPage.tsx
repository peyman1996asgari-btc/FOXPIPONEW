import { useTranslation } from 'react-i18next';
import { ButtonLink, EmptyState } from '@/shared/ui';

export function NotFoundPage() {
  const { t } = useTranslation('shell');
  return (
    <EmptyState
      title={t('public.notFound.title')}
      description={t('public.notFound.text')}
      action={<ButtonLink to="/">{t('actions.backHome', { ns: 'common' })}</ButtonLink>}
    />
  );
}
