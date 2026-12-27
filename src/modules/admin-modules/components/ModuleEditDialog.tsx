import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, Select, TextField } from '@/shared/ui';
import { MESSAGE_MAX, STATUSES, changeSchema, needsConfirmation } from '../data/modules.schemas';
import type { ModuleChange, ModuleRow, Status } from '../data/modules.schemas';
import styles from './modules.module.css';

export interface ModuleEditDialogProps {
  moduleId: string;
  moduleName: string;
  row: ModuleRow;
  onClose: () => void;
  /** Resolves when the server confirmed. Rejects (with the reason shown by the dialog) otherwise. */
  onApply: (change: ModuleChange) => Promise<void>;
}

const toLocal = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Edit form, then (for disabled and updating) a separate confirmation step that names the module and what ordinary people will see. */
export function ModuleEditDialog({ moduleId, moduleName, row, onClose, onApply }: ModuleEditDialogProps) {
  const { t } = useTranslation('admin-modules');
  const common = useTranslation('common').t;
  const [status, setStatus] = useState<Status>(row.status);
  const [fa, setFa] = useState(row.message?.fa ?? '');
  const [en, setEn] = useState(row.message?.en ?? '');
  const [eta, setEta] = useState(toLocal(row.eta));
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [invalid, setInvalid] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setStep('form');
  }, [moduleId]);

  const build = (): ModuleChange | null => {
    const parsed = changeSchema.safeParse({
      status,
      messageFa: fa,
      messageEn: en,
      eta: eta ? new Date(eta).toISOString() : null,
    });
    if (!parsed.success) {
      setInvalid([...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? '')))]);
      return null;
    }
    setInvalid([]);
    return parsed.data;
  };

  const apply = async () => {
    const change = build();
    if (!change) return;
    setBusy(true);
    setFailed(false);
    try {
      await onApply(change);
    } catch {
      setFailed(true);
      setStep('form');
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    const change = build();
    if (!change) return;
    if (needsConfirmation(change.status) && change.status !== row.status) setStep('confirm');
    else void apply();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('edit.title', { module: moduleName })}
      closeLabel={common('actions.close')}
    >
      {step === 'confirm' ? (
        <div className={styles.form}>
          <p className={styles.warn} role="alert">
            {t(`confirm.${status === 'disabled' ? 'disabled' : 'updating'}`, { module: moduleName })}
          </p>
          <p className={styles.note}>{t('confirm.audit')}</p>
          <div className={styles.actions}>
            <Button variant="destructive" loading={busy} onClick={() => void apply()}>
              {t('confirm.yes')}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setStep('form')}>
              {t('confirm.back')}
            </Button>
          </div>
        </div>
      ) : (
        <form
          className={styles.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          {failed ? (
            <p className={styles.error} role="alert">
              {t('edit.failed')}
            </p>
          ) : null}
          <Select
            label={t('edit.status')}
            value={status}
            options={STATUSES.map((s) => ({ value: s, label: common(`status.${s}`) }))}
            onChange={(e) => setStatus(e.target.value as Status)}
          />
          <label className={styles.label}>
            {t('edit.messageFa')}
            <textarea
              className={styles.textarea}
              dir="rtl"
              maxLength={MESSAGE_MAX}
              value={fa}
              aria-invalid={invalid.includes('messageFa') || undefined}
              onChange={(e) => setFa(e.target.value)}
            />
            <span className={styles.count} dir="ltr">
              {fa.length}/{MESSAGE_MAX}
            </span>
          </label>
          <label className={styles.label}>
            {t('edit.messageEn')}
            <textarea
              className={styles.textarea}
              dir="ltr"
              maxLength={MESSAGE_MAX}
              value={en}
              aria-invalid={invalid.includes('messageEn') || undefined}
              onChange={(e) => setEn(e.target.value)}
            />
            <span className={styles.count} dir="ltr">
              {en.length}/{MESSAGE_MAX}
            </span>
          </label>
          <TextField
            label={t('edit.eta')}
            type="datetime-local"
            dir="ltr"
            value={eta}
            hint={t('edit.etaHint')}
            error={invalid.includes('eta') ? t('edit.invalid') : undefined}
            onChange={(e) => setEta(e.target.value)}
          />
          <p className={styles.note}>{t('edit.plain')}</p>
          <div className={styles.actions}>
            <Button type="submit" loading={busy}>
              {t('edit.save')}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {common('actions.close')}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
