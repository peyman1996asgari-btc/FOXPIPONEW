import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BrandLogo, Credit } from '@/shared/ui';
import { APP_RELEASE } from '@/shared/version';
import { SocialLinks } from '../SocialLinks';
import styles from './PublicFooter.module.css';

const PRODUCT_LINKS = ['principles', 'features', 'how'] as const;

export function PublicFooter() {
  const { t } = useTranslation('shell');
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <BrandLogo />
          <p className={styles.tagline}>{t('public.footer.tagline')}</p>
        </div>

        <div className={styles.groups}>
          <nav className={styles.group} aria-labelledby="footer-product">
            <h2 id="footer-product" className={styles.groupTitle}>
              {t('public.footer.product')}
            </h2>
            <ul className={styles.list}>
              {PRODUCT_LINKS.map((id) => (
                <li key={id}>
                  <a className={styles.link} href={`/#${id}`}>
                    {t(`public.nav.${id}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav className={styles.group} aria-labelledby="footer-account">
            <h2 id="footer-account" className={styles.groupTitle}>
              {t('public.footer.account')}
            </h2>
            <ul className={styles.list}>
              <li>
                <Link className={styles.link} to="/auth/login">
                  {t('public.footer.login')}
                </Link>
              </li>
              <li>
                <Link className={styles.link} to="/auth/register">
                  {t('public.footer.register')}
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <SocialLinks />

        <p className={styles.notice}>{t('public.footer.notice')}</p>
        <p className={styles.rights}>
          {t('public.footer.rights', { year: new Date().getFullYear() })} <bdi dir="ltr">v{APP_RELEASE}</bdi>
        </p>
      </div>
      <Credit />
    </footer>
  );
}
