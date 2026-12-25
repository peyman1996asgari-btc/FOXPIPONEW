import { useTranslation } from 'react-i18next';
import { formatSigned, parseNumber } from '@/shared/format/number';
import { Select, TextField } from '@/shared/ui';
import { EMOTIONS, NO_TRADE, SYMBOL_PATTERN } from '../data/journal.schemas';
import type { Entry, Trade } from '../data/journal.schemas';
import { grossResult, netResult } from '../logic/trade';
import styles from './journal.module.css';

const NUMBERS = [
  'volume',
  'entry_price',
  'exit_price',
  'stop_loss',
  'take_profit',
  'pnl',
  'commission',
  'swap',
] as const;
type NumberField = (typeof NUMBERS)[number];

export type TradeForm = Record<
  NumberField | 'symbol' | 'direction' | 'traded_at' | 'followed_plan' | 'emotion',
  string
>;

/** `YYYY-MM-DDTHH:mm` in the device's time zone, as a datetime-local input expects. */
const localInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function toForm(entry: Entry | null): TradeForm {
  const t = entry ?? NO_TRADE;
  const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return {
    ...(Object.fromEntries(NUMBERS.map((k) => [k, text(t[k])])) as Record<NumberField, string>),
    // The stored result is net; the form shows it as entered.
    symbol: text(t.symbol),
    direction: text(t.direction),
    traded_at: t.traded_at ? localInput(t.traded_at) : '',
    followed_plan: t.followed_plan === null ? '' : t.followed_plan ? 'yes' : 'no',
    emotion: text(t.emotion),
  };
}

/** The trade to save, or the fields that are wrong. An empty result is computed when the symbol allows it. */
export function fromForm(form: TradeForm): { trade: Trade } | { invalid: (keyof TradeForm)[] } {
  const invalid: (keyof TradeForm)[] = [];
  const numbers = {} as Record<NumberField, number | null>;
  for (const key of NUMBERS) {
    const raw = form[key].trim();
    const n = raw === '' ? null : parseNumber(raw);
    const signed = key === 'pnl' || key === 'swap';
    const limit = key === 'volume' ? 1e6 : signed || key === 'commission' ? 1e9 : 1e8;
    const ok =
      raw === '' ||
      (n !== null && Math.abs(n) <= limit && (signed || n > 0 || (key === 'commission' && n === 0)));
    if (!ok) invalid.push(key);
    numbers[key] = ok ? n : null;
  }
  const symbol = form.symbol.trim().toUpperCase();
  if (symbol && !SYMBOL_PATTERN.test(symbol)) invalid.push('symbol');
  if (invalid.length) return { invalid };
  const trade: Trade = {
    ...numbers,
    symbol: symbol || null,
    direction: (form.direction || null) as Trade['direction'],
    traded_at: form.traded_at ? new Date(form.traded_at).toISOString() : null,
    followed_plan: form.followed_plan ? form.followed_plan === 'yes' : null,
    emotion: (form.emotion || null) as Trade['emotion'],
  };
  if (trade.pnl === null) {
    const gross = grossResult(trade);
    if (gross !== null) trade.pnl = netResult(gross, trade.commission, trade.swap);
  }
  return { trade };
}

export function TradeFields({
  form,
  invalid,
  onChange,
}: {
  form: TradeForm;
  invalid: (keyof TradeForm)[];
  onChange: (patch: Partial<TradeForm>) => void;
}) {
  const { t } = useTranslation('journal');
  const computed = fromForm({ ...form, pnl: '' });
  const auto = 'trade' in computed ? computed.trade.pnl : null;
  const field = (key: keyof TradeForm, mode: 'decimal' | 'text' = 'decimal') => (
    <TextField
      label={t(`trade.${key}`)}
      inputMode={mode}
      value={form[key]}
      dir="ltr"
      error={invalid.includes(key) ? t('validation.value') : undefined}
      onChange={(e) => onChange({ [key]: e.target.value })}
    />
  );
  const select = (key: 'direction' | 'followed_plan' | 'emotion', values: readonly string[]) => (
    <Select
      label={t(`trade.${key}`)}
      value={form[key]}
      options={[{ value: '', label: '—' }, ...values.map((v) => ({ value: v, label: t(`options.${v}`) }))]}
      onChange={(e) => onChange({ [key]: e.target.value })}
    />
  );
  return (
    <div className={styles.tradeGrid}>
      {field('symbol', 'text')}
      {select('direction', ['buy', 'sell'])}
      {field('volume')}
      {field('entry_price')}
      {field('exit_price')}
      {field('stop_loss')}
      {field('take_profit')}
      {field('commission')}
      {field('swap')}
      <div>
        {field('pnl')}
        {form.pnl === '' && auto !== null ? (
          <p className={styles.meta}>
            {t('trade.computed')} <bdi dir="ltr">{formatSigned(auto)} $</bdi>
          </p>
        ) : null}
      </div>
      <TextField
        label={t('trade.traded_at')}
        type="datetime-local"
        value={form.traded_at}
        onChange={(e) => onChange({ traded_at: e.target.value })}
      />
      {select('followed_plan', ['yes', 'no'])}
      {select('emotion', EMOTIONS)}
    </div>
  );
}
