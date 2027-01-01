import { useTranslation } from 'react-i18next';
import { SOCIAL_PLATFORMS } from '@/core/site/config';
import { useSiteSettings } from '@/core/site/settings';
import { PageLayout } from '@/shared/layout';
import { Panel } from '@/shared/ui';
import { SocialTile, useSocialImage } from '../../SocialLinks';
import styles from './ContactPage.module.css';

/** "@name" out of a network address, as people know the account. */
export const handleOf = (url: string): string => {
  const last =
    url
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '')
      .split('/')
      .slice(3)
      .pop() ?? '';
  return last ? `@${last.replace(/^@/, '')}` : url.replace(/^https:\/\//, '');
};

/** /app/contact: every network; one without an address says it is being updated. */
export function ContactPage() {
  const { t } = useTranslation('shell');
  const { social } = useSiteSettings();
  const image = useSocialImage();
  return (
    <PageLayout title={t('app.contact.title')}>
      <Panel>
        <ul className={styles.list}>
          {SOCIAL_PLATFORMS.map((platform) => {
            const link = social.find(
              (l) => l.platform === platform && l.visible && l.url.startsWith('https://'),
            );
            const body = (
              <>
                <SocialTile platform={platform} image={image(platform)} />
                <strong>{t(`social.${platform}`)}</strong>
                {link ? <bdi dir="ltr">{handleOf(link.url)}</bdi> : <span>{t('app.contact.updating')}</span>}
              </>
            );
            return (
              <li key={platform} data-contact={platform}>
                {link ? (
                  <a className={styles.row} href={link.url} target="_blank" rel="noopener noreferrer">
                    {body}
                  </a>
                ) : (
                  <div className={styles.row}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </PageLayout>
  );
}
