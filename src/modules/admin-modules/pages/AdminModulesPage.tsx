import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { moduleStateStore, useRegistry } from '@/core/modules';
import { reportError } from '@/core/errors/report';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import type { BadgeTone } from '@/shared/ui';
import { ModuleEditDialog } from '../components/ModuleEditDialog';
import styles from '../components/modules.module.css';
import { listModuleRows, updateModuleState } from '../data/modules.repository';
import type { ModuleChange, ModuleRow, Status } from '../data/modules.schemas';

const TONE: Record<Status, BadgeTone> = { enabled: 'success', disabled: 'neutral', updating: 'warning' };

/** /admin/admin-modules: switch feature modules on, off or "updating". Every change is written under RLS and audited by the database. */
export default function AdminModulesPage() {
  const { t, i18n } = useTranslation('admin-modules');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const registry = useRegistry();
  const [rows, setRows] = useState<Map<string, ModuleRow> | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setRows(new Map((await listModuleRows()).map((r) => [r.module_id, r])));
    } catch (error) {
      reportError(error, { moduleId: 'admin-modules', code: 'MODULE_STATE_LIST_FAILED' });
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const features = registry.modules.filter((m) => m.kind === 'feature');
  const system = registry.modules.filter((m) => m.kind === 'system');
  const editingModule = features.find((m) => m.id === editing);
  const editingRow = editing ? rows?.get(editing) : undefined;

  const apply = async (id: string, change: ModuleChange) => {
    try {
      const row = await updateModuleState(id, change);
      // Only now, after the server confirmed, does the screen say "saved".
      setRows((prev) => new Map(prev ?? []).set(id, row));
      setEditing(null);
      setSaved(t(registry.byId.get(id)?.nameKey ?? id));
      void moduleStateStore.refresh();
    } catch (error) {
      reportError(error, { moduleId: 'admin-modules', code: 'MODULE_STATE_UPDATE_FAILED' });
      throw error;
    }
  };

  return (
    <PageLayout title={t('title')}>
      <p className={styles.note}>{t('intro')}</p>
      <p role="status" className={styles.success}>
        {saved ? t('saved', { module: saved }) : ''}
      </p>
      {failed ? (
        <ErrorState
          title={common('states.errorTitle')}
          message={t('loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={() => void load()}
        />
      ) : rows === null ? (
        <div aria-busy="true" className={styles.list}>
          <Skeleton height="96px" />
          <Skeleton height="96px" />
        </div>
      ) : features.length === 0 ? (
        <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
      ) : (
        <ul className={styles.list}>
          {features.map((m) => {
            const row = rows.get(m.id);
            const name = t(m.nameKey);
            return (
              <li key={m.id} className={styles.item}>
                <div className={styles.head}>
                  <span className={styles.name}>{name}</span>
                  {row ? (
                    <Badge tone={TONE[row.status]}>{common(`status.${row.status}`)}</Badge>
                  ) : (
                    <Badge tone="danger">{t('notRegistered')}</Badge>
                  )}
                </div>
                {row ? (
                  <>
                    {row.message?.[lang] ? <p className={styles.meta}>{row.message[lang]}</p> : null}
                    <p className={styles.meta} dir="ltr">
                      {row.eta ? `${t('eta')}: ${formatDateTime(row.eta, lang) ?? ''} · ` : ''}
                      {t('updatedAt')}: {formatDateTime(row.updated_at, lang) ?? ''}
                    </p>
                    <div className={styles.actions}>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSaved(null);
                          setEditing(m.id);
                        }}
                      >
                        {t('change')}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className={styles.meta}>{t('notRegisteredHelp')}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {system.length > 0 ? (
        <section>
          <h2>{t('systemTitle')}</h2>
          <p className={styles.note}>{t('systemText')}</p>
          <p className={styles.meta}>{system.map((m) => t(m.nameKey)).join(' · ')}</p>
        </section>
      ) : null}
      {editingModule && editingRow ? (
        <ModuleEditDialog
          moduleId={editingModule.id}
          moduleName={t(editingModule.nameKey)}
          row={editingRow}
          onClose={() => setEditing(null)}
          onApply={(c) => apply(editingModule.id, c)}
        />
      ) : null}
    </PageLayout>
  );
}
