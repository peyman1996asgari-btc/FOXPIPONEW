import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import type { IconName } from '@/shared/icons';
import type { IconLook, IconTone } from '@/shared/ui';
import { BrandLogo, BrandMark, Credit, IconButton, IconTile, Sheet, cx } from '@/shared/ui';
import styles from './AppFrame.module.css';

export interface NavItem {
  id: string;
  to: string;
  label: string;
  icon: IconName;
  /** An uploaded picture and a colour chosen by the admins. */
  image?: string;
  tone?: IconTone;
  /** Match the exact path only (use for the home item). */
  end?: boolean;
  /** Small status text next to the label (for example "Updating"). */
  badge?: string;
  /** Called when the person is about to open the item (pointer over it, focus or touch). */
  warm?: () => void;
}

const warming = (item: NavItem) => ({
  onPointerEnter: item.warm,
  onTouchStart: item.warm,
  onFocus: item.warm,
});

export interface AppFrameLabels {
  skip: string;
  primaryNav: string;
  /** Title of the menu sheet and name of the menu button. */
  menu: string;
  /** Label of the last bottom-navigation item when more than four items exist. */
  more: string;
  closeMenu: string;
  collapse: string;
  expand: string;
}

export interface AppFrameProps {
  /** app: collapsible sidebar and bottom navigation on compact. admin: sidebar always open from 1024 and a drawer on compact. */
  variant: 'app' | 'admin';
  /** Name of the area, shown in the top bar from medium up. */
  title: string;
  homeTo: string;
  nav: NavItem[];
  /** Right side of the top bar (controls, notifications, avatar). */
  topbarEnd: ReactNode;
  labels: AppFrameLabels;
  children: ReactNode;
  iconLook?: IconLook;
}

const COLLAPSE_KEY = 'sidebar.foxpipo';
const BOTTOM_NAV_MAX = 4;

function readCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveCollapsed(value: boolean): void {
  try {
    window.localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts only for this visit.
  }
}

const linkClass = ({ isActive }: { isActive: boolean }) => cx(styles.link, isActive && styles.active);

/** Shell frame shared by the app and admin shells: sidebar, rail, top bar, bottom navigation and menu sheet. */
export function AppFrame({
  variant,
  title,
  homeTo,
  nav,
  topbarEnd,
  labels,
  children,
  iconLook,
}: AppFrameProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => variant === 'app' && readCollapsed());
  const [sheetOpen, setSheetOpen] = useState(false);
  const isApp = variant === 'app';
  // On phones the app always has "More": it also holds the controls that do not fit in the top bar.
  const hasMore = isApp;
  const bottomItems = hasMore ? nav.slice(0, BOTTOM_NAV_MAX) : nav;
  const closeSheet = () => setSheetOpen(false);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    saveCollapsed(next);
  };

  return (
    <div className={styles.frame} data-variant={variant} data-collapsed={collapsed ? 'true' : 'false'}>
      <a className={styles.skip} href="#main">
        {labels.skip}
      </a>

      <aside className={styles.sidebar}>
        <div className={styles.sidebarHead}>
          <Link to={homeTo} className={styles.brandFull}>
            <BrandLogo />
          </Link>
          <Link to={homeTo} className={styles.brandMini}>
            <BrandMark />
          </Link>
        </div>
        <nav className={styles.sidebarNav} aria-label={labels.primaryNav}>
          {nav.map((item) => (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.end}
              className={linkClass}
              title={item.label}
              {...warming(item)}
            >
              <IconTile name={item.icon} image={item.image} tone={item.tone} look={iconLook} size="sm" />
              <span className={styles.sidebarLabel}>{item.label}</span>
              {item.badge ? <span className={styles.badge}>{item.badge}</span> : null}
            </NavLink>
          ))}
        </nav>
        {isApp ? (
          <div className={styles.collapse}>
            <IconButton
              label={collapsed ? labels.expand : labels.collapse}
              icon={collapsed ? 'chevron-left' : 'chevron-right'}
              flip
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
            />
          </div>
        ) : null}
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarStart}>
            {!isApp ? (
              <div className={styles.menuButton}>
                <IconButton label={labels.menu} icon="menu" onClick={() => setSheetOpen(true)} />
              </div>
            ) : null}
            <Link to={homeTo} className={styles.topbarBrand}>
              <BrandLogo size="sm" />
            </Link>
            <span className={styles.titleText}>{title}</span>
          </div>
          <div className={styles.topbarEnd}>{topbarEnd}</div>
        </header>

        <main id="main" className={cx(styles.content, isApp && styles.withBottomNav)}>
          <div className={styles.inner}>{children}</div>
          <Credit />
        </main>
      </div>

      {isApp ? (
        <nav className={styles.bottomNav} aria-label={labels.primaryNav}>
          {bottomItems.map((item) => (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.end}
              className={styles.bottomItem}
              {...warming(item)}
            >
              <IconTile name={item.icon} image={item.image} tone={item.tone} look={iconLook} size="sm" />
              <span>{item.label}</span>
              {item.badge ? <span className={styles.dot} title={item.badge} /> : null}
            </NavLink>
          ))}
          {hasMore ? (
            <button type="button" className={styles.bottomItem} onClick={() => setSheetOpen(true)}>
              <IconTile name="modules" look={iconLook} size="sm" />
              <span>{labels.more}</span>
            </button>
          ) : null}
        </nav>
      ) : null}

      <Sheet open={sheetOpen} onClose={closeSheet} title={labels.menu} closeLabel={labels.closeMenu}>
        {sheetOpen ? <div className={styles.sheetTools}>{topbarEnd}</div> : null}
        <nav className={styles.sheetNav} aria-label={labels.primaryNav}>
          {nav.map((item) => (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.end}
              className={linkClass}
              onClick={closeSheet}
              {...warming(item)}
            >
              <IconTile name={item.icon} image={item.image} tone={item.tone} look={iconLook} size="sm" />
              <span>{item.label}</span>
              {item.badge ? <span className={styles.badge}>{item.badge}</span> : null}
            </NavLink>
          ))}
        </nav>
      </Sheet>
    </div>
  );
}
