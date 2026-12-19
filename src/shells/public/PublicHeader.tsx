import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Slot } from '@/core/modules';
import { BrandLogo, ButtonLink, IconButton, Sheet } from '@/shared/ui';
import styles from './PublicHeader.module.css';

const SECTIONS = ['principles', 'features', 'preview', 'how'] as const;

export function PublicHeader() {
  const { t } = useTranslation('shell');
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#main">
        {t('public.skip')}
      </a>
      <div className={styles.bar}>
        <Link to="/" className={styles.brandLink}>
          <BrandLogo animate />
        </Link>

        <nav className={styles.nav} aria-label={t('public.nav.label')}>
          {SECTIONS.map((id) => (
            <a key={id} href={`/#${id}`} className={styles.navLink}>
              {t(`public.nav.${id}`)}
            </a>
          ))}
        </nav>

        <div className={styles.end}>
          <div className={styles.controls}>
            <Slot id="topbar.end" />
          </div>
          <div className={styles.cta}>
            <ButtonLink to="/auth/login" variant="primary">
              {t('public.header.login')}
            </ButtonLink>
          </div>
          <div className={styles.menuButton}>
            <IconButton label={t('public.header.openMenu')} icon="menu" onClick={() => setMenuOpen(true)} />
          </div>
        </div>
      </div>

      <Sheet
        open={menuOpen}
        onClose={closeMenu}
        title={t('public.header.menuTitle')}
        closeLabel={t('public.header.closeMenu')}
      >
        <nav className={styles.sheetNav} aria-label={t('public.nav.label')}>
          {SECTIONS.map((id) => (
            <a key={id} href={`/#${id}`} className={styles.sheetLink} onClick={closeMenu}>
              {t(`public.nav.${id}`)}
            </a>
          ))}
        </nav>
        <div className={styles.sheetControls}>
          <Slot id="topbar.end" />
        </div>
        <ButtonLink to="/auth/login" variant="primary" fullWidth onClick={closeMenu}>
          {t('public.header.login')}
        </ButtonLink>
      </Sheet>
    </header>
  );
}
