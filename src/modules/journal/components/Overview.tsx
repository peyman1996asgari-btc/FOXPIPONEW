import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber, formatSigned, parseNumber } from '@/shared/format/number';
import { Notice, Panel, Stats, TextField } from '@/shared/ui';
import type { Entry } from '../data/journal.schemas';
import { tradeStats } from '../logic/trade';
import { EquityChart } from './EquityChart';

const LIMIT_KEY = 'journal.dailyloss.foxpipo';
const readLimit = () => {
  try {
    return localStorage.getItem(LIMIT_KEY) ?? '';
  } catch {
    return '';
  }
};

/** Figures, the equity curve and the person's daily loss limit. */
export function Overview({ entries }: { entries: Entry[] }) {
  const { t } = useTranslation('journal');
  const [limit, setLimit] = useState(readLimit);
  const s = tradeStats(entries);
  const max = parseNumber(limit);
  const percent = (v: number | null) => (v === null ? '—' : `${formatNumber(v, 0)}%`);

  const save = (value: string) => {
    setLimit(value);
    try {
      localStorage.setItem(LIMIT_KEY, value);
    } catch {
      /* Private mode: kept until the page is closed. */
    }
  };

  if (s.trades === 0) return null;
  return (
    <Panel tone="journal" title={t('stats.title')}>
      <Stats
        items={[
          {
            key: 'net',
            label: t('stats.net'),
            value: `${formatSigned(s.net)} $`,
            tone: s.net < 0 ? 'bad' : 'good',
          },
          { key: 'trades', label: t('stats.trades'), value: String(s.trades) },
          { key: 'winRate', label: t('stats.winRate'), value: percent(s.winRate) },
          {
            key: 'pf',
            label: t('stats.profitFactor'),
            value: s.profitFactor === null ? '—' : formatNumber(s.profitFactor),
          },
          { key: 'dd', label: t('stats.drawdown'), value: `${formatNumber(s.maxDrawdown)} $` },
          { key: 'plan', label: t('stats.onPlan'), value: percent(s.onPlan) },
          {
            key: 'today',
            label: t('stats.today'),
            value: `${formatSigned(s.today)} $`,
            tone: s.today < 0 ? 'bad' : 'good',
          },
        ]}
      />
      <EquityChart points={s.equity} label={t('stats.chart')} />
      <TextField
        label={t('stats.dailyLimit')}
        inputMode="decimal"
        value={limit}
        onChange={(e) => save(e.target.value)}
      />
      {max && max > 0 && s.today <= -max ? <Notice tone="danger">{t('stats.limitReached')}</Notice> : null}
    </Panel>
  );
}
