import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { formatNumber, parseNumber } from '@/shared/format/number';
import { SYMBOL_INFO } from '@/shared/market/quotes';
import type { Quote } from '@/shared/market/quotes';
import { Button, Segmented, TextField } from '@/shared/ui';
import { edit } from '../data/store';
import type { PaperTrade } from '../data/trades.repository';
import { REWARD_RATIOS, suggestLevels } from '../logic/suggest';
import { levelErrors } from '../logic/trading';
import styles from './paper.module.css';

const BALANCE_KEY = 'paper.balance.foxpipo';
const readBalance = (): string => {
  try {
    return localStorage.getItem(BALANCE_KEY) ?? '1000';
  } catch {
    return '1000';
  }
};

/** Adds, changes or removes the stop and the target of an open position, with calculated proposals. */
export function LevelEditor({
  trade,
  quote,
  onDone,
}: {
  trade: PaperTrade;
  quote: Quote;
  onDone: () => void;
}) {
  const { t } = useTranslation('paper-trading');
  const common = useTranslation('common').t;
  const info = SYMBOL_INFO[trade.symbol];
  const [stop, setStop] = useState(trade.stop_loss === null ? '' : String(trade.stop_loss));
  const [target, setTarget] = useState(trade.take_profit === null ? '' : String(trade.take_profit));
  const [balance, setBalance] = useState(readBalance);
  const [ratio, setRatio] = useState<string>('2');
  const [errors, setErrors] = useState<Partial<Record<'stop' | 'target', string>>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const usable = quote.price !== null && (quote.status === 'live' || quote.status === 'delayed');
  const proposals = usable
    ? suggestLevels(trade, quote.price!, parseNumber(balance) ?? 0, Number(ratio), info.decimals)
    : [];
  const sign = trade.direction === 'buy' ? 1 : -1;
  const inProfit = usable && sign * (quote.price! - trade.entry_price) > 0;

  const saveBalance = (value: string) => {
    setBalance(value);
    try {
      localStorage.setItem(BALANCE_KEY, value);
    } catch {
      /* Remembered only until the editor closes. */
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!usable || busy) return;
    const level = (text: string) => (text.trim() === '' ? null : parseNumber(text));
    const sl = level(stop);
    const tp = level(target);
    const next: typeof errors = {};
    if (stop.trim() && (sl === null || sl <= 0)) next.stop = t('errors.number');
    if (target.trim() && (tp === null || tp <= 0)) next.target = t('errors.number');
    // Checked against the price now: a stop may move past the entry to protect a profit.
    for (const wrong of levelErrors(trade.direction, quote.price!, sl, tp))
      next[wrong] ??= t(`errors.${wrong}`);
    setErrors(next);
    setFailure('');
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await edit(trade, sl, tp);
      onDone();
    } catch (error) {
      reportError(error, { moduleId: 'paper-trading', code: 'PAPER_EDIT_FAILED' });
      setFailure(common(`errors.${toAppError(error).code}`));
      setBusy(false);
    }
  };

  const number = (value: number) => formatNumber(value, info.decimals);

  return (
    <form
      className={styles.editor}
      onSubmit={(e) => void submit(e)}
      noValidate
      aria-label={t('editor.title')}
    >
      <div className={styles.fields}>
        <TextField
          label={t('stop')}
          inputMode="decimal"
          dir="ltr"
          value={stop}
          error={errors.stop}
          onChange={(e) => setStop(e.target.value)}
        />
        <TextField
          label={t('target')}
          inputMode="decimal"
          dir="ltr"
          value={target}
          error={errors.target}
          onChange={(e) => setTarget(e.target.value)}
        />
      </div>
      <fieldset className={styles.suggest}>
        <legend>{t('editor.suggestions')}</legend>
        <TextField
          label={t('editor.balance')}
          inputMode="decimal"
          dir="ltr"
          value={balance}
          onChange={(e) => saveBalance(e.target.value)}
        />
        <Segmented
          label={t('editor.ratio')}
          value={ratio}
          options={REWARD_RATIOS.map((r) => ({ value: String(r), label: `1:${r}` }))}
          onChange={setRatio}
        />
        <ul>
          {proposals.map((p) => (
            <li key={p.riskPct}>
              <button
                type="button"
                className={styles.proposal}
                onClick={() => {
                  setStop(String(p.stop));
                  setTarget(String(p.target));
                  setErrors({});
                }}
              >
                <strong>{t('editor.risk', { pct: p.riskPct })}</strong>
                <span className={styles.bad}>
                  {t('stop')} <bdi dir="ltr">{number(p.stop)}</bdi>{' '}
                  <bdi dir="ltr">(−{formatNumber(p.risk)}$)</bdi>
                </span>
                <span className={styles.good}>
                  {t('target')} <bdi dir="ltr">{number(p.target)}</bdi>{' '}
                  <bdi dir="ltr">(+{formatNumber(p.reward)}$)</bdi>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {usable && !proposals.length ? <p className={styles.muted}>{t('editor.none')}</p> : null}
        {inProfit ? (
          <Button type="button" variant="secondary" onClick={() => setStop(String(trade.entry_price))}>
            {t('editor.breakEven')}
          </Button>
        ) : null}
      </fieldset>
      {usable ? null : <p className={styles.muted}>{t('noPrice')}</p>}
      {failure ? (
        <p role="alert" className={styles.bad}>
          {failure}
        </p>
      ) : null}
      <div className={styles.confirmActions}>
        <Button type="submit" variant="brand" loading={busy} disabled={!usable}>
          {t('editor.save')}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onDone}>
          {t('confirmNo')}
        </Button>
      </div>
    </form>
  );
}
