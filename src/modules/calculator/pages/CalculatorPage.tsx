import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/format/number';
import { inFocus, useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { SYMBOLS, SYMBOL_INFO } from '@/shared/market/quotes';
import type { SymbolId } from '@/shared/market/quotes';
import { useQuote } from '@/shared/market/useQuote';
import { PageLayout } from '@/shared/layout';
import { Button, Notice, Panel, Segmented, Stats, Switch, TextField } from '@/shared/ui';
import { Ladder } from '../components/Ladder';
import { useSettings } from '../components/useSettings';
import styles from '../components/calculator.module.css';
import { buildPlan, symbolFields } from '../logic/plan';
import type { Form } from '../logic/plan';

type TextKey = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];

/** /app/calculator: position size from account risk, ported from the 0.17 Trading Lab. */
export default function CalculatorPage() {
  const { t } = useTranslation('calculator');
  const { form, set } = useSettings();
  const focus = useFocus();
  const symbols = SYMBOLS.filter((s) => inFocus(s, focus));
  const symbol: SymbolId = symbols.find((s) => s === form.sym) ?? symbols[0]!;
  const digits = SYMBOL_INFO[symbol].decimals;
  const quote = useQuote(symbol);
  const plan = buildPlan(form);

  const choose = (next: SymbolId) => {
    const fields = symbolFields(next, form);
    set('sym', fields.sym);
    set('cs', fields.cs);
    set('spr', fields.spr);
    set('e1', '');
    set('sl', '');
    set('e2', '');
  };
  // The followed market changed and no longer has the chosen symbol.
  useEffect(() => {
    if (symbol !== form.sym) choose(symbol);
  }, [symbol, form.sym]);
  const usd = (n: number) => `${formatNumber(n)} $`;

  const field = (key: TextKey, label: string) => (
    <TextField
      label={label}
      value={form[key]}
      inputMode="decimal"
      dir="ltr"
      onChange={(e) => set(key, e.target.value)}
    />
  );
  const chips = (key: 'rp' | 'rr', values: number[], text: (v: number) => string, label: string) => (
    <div className={styles.chips} role="group" aria-label={label}>
      {values.map((v) => (
        <button
          key={v}
          type="button"
          className={styles.chip}
          aria-pressed={form[key] === String(v)}
          onClick={() => set(key, String(v))}
        >
          <bdi dir="ltr">{text(v)}</bdi>
        </button>
      ))}
    </div>
  );
  const [first] = plan.legs;

  return (
    <PageLayout title={t('name')} width="full">
      <div className={styles.layout}>
        <div className={styles.column}>
          <Panel title={t('live.title', { symbol: SYMBOL_INFO[symbol].label })} tone="prices">
            <div className={styles.live}>
              <FocusChip />
              {symbols.length > 1 ? (
                <Segmented
                  label={t('live.symbol')}
                  value={symbol}
                  options={symbols.map((s) => ({ value: s, label: SYMBOL_INFO[s].label }))}
                  onChange={choose}
                />
              ) : null}
            </div>
            <div className={styles.live}>
              <span>
                <bdi dir="ltr" className={styles.price}>
                  {quote.price === null ? '—' : formatNumber(quote.price, digits)}
                </bdi>{' '}
                {t(`live.${quote.status}`)}
              </span>
              <Button
                variant="secondary"
                disabled={quote.price === null}
                onClick={() => set('e1', quote.price!.toFixed(digits))}
              >
                {t('live.use')}
              </Button>
            </div>
          </Panel>

          <Panel title={t('trade.title')} tone="lab">
            <Segmented
              label={t('trade.dir')}
              value={form.dir}
              options={[
                { value: 'buy', label: t('trade.buy') },
                { value: 'sell', label: t('trade.sell') },
              ]}
              onChange={(v) => set('dir', v)}
            />
            <div className={styles.fields}>
              {field('e1', t('trade.entry'))}
              {field('sl', t('trade.sl'))}
              {field('spr', t('trade.spread'))}
              {field('rp', t('trade.risk'))}
              {field('rr', t('trade.rr'))}
            </div>
            {chips('rp', [1, 2, 3, 5, 10], (v) => `${v}%`, t('trade.risk'))}
            {chips('rr', [1, 1.5, 2, 3, 4], (v) => `1:${v}`, t('trade.rr'))}
            <Switch
              checked={form.sim}
              onChange={(e) => set('sim', e.target.checked)}
              label={t('trade.sim')}
            />
            <Switch
              checked={form.e2on}
              onChange={(e) => set('e2on', e.target.checked)}
              label={t('trade.second')}
            />
            {form.e2on ? (
              <div className={styles.fields}>
                {field('e2', t('trade.entry2'))}
                {field('rp2', t('trade.risk'))}
                {field('rr2', t('trade.rr'))}
              </div>
            ) : null}
          </Panel>

          <Panel title={t('account.title')} tone="other">
            <Segmented
              label={t('account.type')}
              value={form.acc}
              options={[
                { value: 'std', label: t('account.std') },
                { value: 'cent', label: t('account.cent') },
              ]}
              onChange={(v) => {
                set('acc', v);
                set('cs', symbolFields(symbol, { ...form, acc: v }).cs);
              }}
            />
            <div className={styles.fields}>
              {field('bal', t(form.acc === 'cent' ? 'account.balanceCent' : 'account.balance'))}
              {field('dp', t('account.dayCap'))}
              {field('du', t('account.dayUsed'))}
            </div>
            <details className={styles.broker}>
              <summary>{t('account.broker')}</summary>
              <div className={styles.fields}>
                {field('cs', t('account.contract'))}
                {field('lev', t('account.leverage'))}
                {field('vmin', t('account.min'))}
                {field('vmax', t('account.max'))}
                {field('vstep', t('account.step'))}
                {field('comm', t('account.commission'))}
              </div>
            </details>
          </Panel>
        </div>

        <div className={styles.results} aria-live="polite">
          {plan.error ? (
            <Notice tone={plan.error === 'e_side' ? 'danger' : 'info'}>{t(`warn.${plan.error}`)}</Notice>
          ) : null}
          {plan.warnings.map((w) => (
            <Notice key={w.key} tone={w.tone}>
              {t(`warn.${w.key}`, { ...w.values })}
            </Notice>
          ))}
          {first ? (
            <>
              <Panel title={t('result.title')} tone="lab">
                <p className={styles.hero}>
                  <span>{t('result.lots')}</span>
                  <strong>
                    <bdi dir="ltr">{formatNumber(first.lots)}</bdi>
                  </strong>
                </p>
                <Stats
                  items={[
                    { key: 'loss', label: t('result.loss'), value: usd(first.actual), tone: 'bad' },
                    { key: 'profit', label: t('result.profit'), value: usd(first.profit), tone: 'good' },
                    {
                      key: 'pct',
                      label: t('result.riskPct'),
                      value: `${formatNumber((first.actual / plan.balance) * 100)}%`,
                    },
                    {
                      key: 'dist',
                      label: t('result.distance'),
                      value: `${formatNumber(first.dist, digits)} $`,
                    },
                    { key: 'tp', label: t('levels.tp'), value: formatNumber(first.tp, digits), tone: 'good' },
                    { key: 'margin', label: t('result.margin'), value: usd(first.margin) },
                  ]}
                />
                <Ladder legs={plan.legs} sl={plan.sl} digits={digits} />
              </Panel>
              {plan.legs[1] ? (
                <Panel title={t('result.second')} tone="lab">
                  <Stats
                    items={[
                      { key: 'lots', label: t('result.lots'), value: formatNumber(plan.legs[1].lots) },
                      { key: 'loss', label: t('result.loss'), value: usd(plan.legs[1].actual), tone: 'bad' },
                      {
                        key: 'tp',
                        label: t('levels.tp'),
                        value: formatNumber(plan.legs[1].tp, digits),
                        tone: 'good',
                      },
                      {
                        key: 'total',
                        label: t('result.total'),
                        value: `${usd(plan.totalRisk)} (${formatNumber(plan.totalPct)}%)`,
                        tone: 'bad',
                      },
                    ]}
                  />
                </Panel>
              ) : null}
              {plan.day ? (
                <Panel title={t('day.title')} tone="prices">
                  <Stats
                    items={[
                      { key: 'cap', label: t('day.cap'), value: usd(plan.day.cap) },
                      { key: 'used', label: t('day.used'), value: usd(plan.day.used) },
                      {
                        key: 'left',
                        label: t('day.left'),
                        value: usd(plan.day.remaining),
                        tone: plan.day.remaining < 0 ? 'bad' : 'good',
                      },
                      { key: 'fits', label: t('day.fits'), value: String(plan.day.fits), tone: 'gold' },
                    ]}
                  />
                </Panel>
              ) : null}
            </>
          ) : null}
          <p className={styles.live}>{t('disclaimer')}</p>
        </div>
      </div>
    </PageLayout>
  );
}
