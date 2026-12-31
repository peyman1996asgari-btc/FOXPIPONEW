import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';
import { formatNumber, parseNumber } from '@/shared/format/number';
import { inFocus, useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { SYMBOLS, SYMBOL_INFO } from '@/shared/market/quotes';
import type { SymbolId } from '@/shared/market/quotes';
import { useQuote } from '@/shared/market/useQuote';
import { Button, Notice, Segmented, Select, TextField } from '@/shared/ui';
import { open } from '../data/store';
import { levelErrors } from '../logic/trading';
import styles from './paper.module.css';

/** Opens a position at the current price. */
export function NewTradeForm() {
  const { t } = useTranslation('paper-trading');
  const common = useTranslation('common').t;
  const focus = useFocus();
  const symbols = SYMBOLS.filter((s) => inFocus(s, focus));
  const [chosen, setSymbol] = useState<SymbolId>('XAUUSD');
  const symbol = symbols.includes(chosen) ? chosen : symbols[0]!;
  const [direction, setDirection] = useState<'buy' | 'sell'>('buy');
  const [volume, setVolume] = useState('0.10');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'volume' | 'stop' | 'target', string>>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const quote = useQuote(symbol);
  const usable = quote.price !== null && (quote.status === 'live' || quote.status === 'delayed');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!usable || busy) return;
    const entry = quote.price!;
    const lots = parseNumber(volume);
    const level = (text: string) => (text.trim() === '' ? null : parseNumber(text));
    const sl = level(stop);
    const tp = level(target);
    const next: typeof errors = {};
    if (lots === null || lots <= 0 || lots > 1000) next.volume = t('errors.volume');
    if (stop.trim() && (sl === null || sl <= 0)) next.stop = t('errors.number');
    if (target.trim() && (tp === null || tp <= 0)) next.target = t('errors.number');
    for (const wrong of levelErrors(direction, entry, sl, tp)) next[wrong] ??= t(`errors.${wrong}`);
    setErrors(next);
    setFailure('');
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await open({ symbol, direction, volume: lots!, entry_price: entry, stop_loss: sl, take_profit: tp });
      setStop('');
      setTarget('');
    } catch (error) {
      reportError(error, { moduleId: 'paper-trading', code: 'PAPER_OPEN_FAILED' });
      setFailure(common(`errors.${toAppError(error).code}`));
    }
    setBusy(false);
  };

  return (
    <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
      <div>
        <FocusChip />
      </div>
      <div className={styles.fields}>
        <Select
          label={t('symbol')}
          value={symbol}
          options={symbols.map((s) => ({ value: s, label: SYMBOL_INFO[s].label }))}
          onChange={(e) => setSymbol(e.target.value as SymbolId)}
        />
        <Segmented
          label={t('direction')}
          value={direction}
          options={[
            { value: 'buy', label: t('buy') },
            { value: 'sell', label: t('sell') },
          ]}
          onChange={setDirection}
        />
        <TextField
          label={t('volume')}
          inputMode="decimal"
          dir="ltr"
          value={volume}
          error={errors.volume}
          onChange={(e) => setVolume(e.target.value)}
        />
        <TextField
          label={t('stopOptional')}
          inputMode="decimal"
          dir="ltr"
          value={stop}
          error={errors.stop}
          onChange={(e) => setStop(e.target.value)}
        />
        <TextField
          label={t('targetOptional')}
          inputMode="decimal"
          dir="ltr"
          value={target}
          error={errors.target}
          onChange={(e) => setTarget(e.target.value)}
        />
      </div>
      <p className={styles.quote}>
        {t('price')}:{' '}
        <bdi dir="ltr">
          {quote.price === null ? '—' : formatNumber(quote.price, SYMBOL_INFO[symbol].decimals)}
        </bdi>
      </p>
      {usable ? null : <Notice tone="warning">{t('noPrice')}</Notice>}
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <Button type="submit" loading={busy} disabled={!usable}>
        {t('openTrade')}
      </Button>
    </form>
  );
}
