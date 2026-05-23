import { useState, useMemo } from 'react';
import type { JSX } from 'react';
import type { Transaction, PortfolioEntry } from './data';
import { SectionCard, EmptyState, PageShell, PageHeader } from './components';
import { useL } from './i18n';
import {
  computeOreReturns,
  computeBalanceHistory,
  computePortfolioComposition,
  computeCumulativePnl,
  computePriceDistribution,
  getDateRange,
  filterByDateRange,
} from './analytics';
import {
  NetWorthTrendChart,
  PortfolioCompositionChart,
  OreReturnChart,
  ReturnRateChart,
  PriceDistributionGridChart,
} from './charts';

interface AnalyticsViewProps {
  transactions: Transaction[];
  portfolio: Record<string, PortfolioEntry>;
  theme: string;
}

export function AnalyticsView({ transactions, portfolio, theme }: AnalyticsViewProps): JSX.Element {
  const [dateRange, setDateRange] = useState('all');
  const { t } = useL();

  const DATE_RANGES = [
    { label: t('analytics.allTime'), value: 'all' },
    { label: t('analytics.week1'), value: '7d' },
    { label: t('analytics.days30'), value: '30d' },
    { label: t('analytics.days90'), value: '90d' },
    { label: t('analytics.thisYear'), value: 'year' },
  ];

  const { startDate, endDate } = useMemo(() => getDateRange(dateRange), [dateRange]);

  const filteredTxs = useMemo(
    () => filterByDateRange(transactions, startDate, endDate),
    [transactions, startDate, endDate]
  );

  const balanceHistory = useMemo(() => computeBalanceHistory(filteredTxs), [filteredTxs]);
  const oreReturns = useMemo(() => computeOreReturns(filteredTxs, portfolio), [filteredTxs, portfolio]);
  const composition = useMemo(() => computePortfolioComposition(portfolio), [portfolio]);
  const cumulativePnl = useMemo(() => computeCumulativePnl(filteredTxs), [filteredTxs]);

  const trendData = useMemo(() => {
    let lastPnl = 0;
    const pnlMap = new Map(cumulativePnl.map(p => [p.date, p.total]));
    return balanceHistory.map(point => {
      if (pnlMap.has(point.date)) lastPnl = pnlMap.get(point.date)!;
      return { ...point, cumulativePnl: lastPnl };
    });
  }, [balanceHistory, cumulativePnl]);

  const priceDist = useMemo(() => computePriceDistribution(filteredTxs), [filteredTxs]);

  const noTx = filteredTxs.length === 0;

  return (
    <PageShell>
      <PageHeader title={t('analytics.title')} subtitle={t('analytics.subtitle')} />

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {DATE_RANGES.map(r => (
          <button
            key={r.value}
            onClick={() => setDateRange(r.value)}
            style={{
              padding: '6px 16px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: dateRange === r.value ? 600 : 480,
              background: dateRange === r.value
                ? 'var(--accent)'
                : 'var(--surface)',
              color: dateRange === r.value
                ? 'oklch(1 0 0)'
                : 'var(--text-secondary)',
              outline: dateRange === r.value ? 'none' : '1px solid var(--border)',
              transition: 'all var(--transition)',
            }}
          >
            {r.label}
          </button>
        ))}
      </div>

      {noTx ? (
        <EmptyState
          icon="▤"
          title={t('analytics.noTx')}
          message={t('analytics.noTxMsg')}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <SectionCard title={t('analytics.netWorth')}>
            {balanceHistory.length > 1 ? (
              <NetWorthTrendChart data={balanceHistory} trendData={trendData} theme={theme} />
            ) : (
              <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {t('analytics.noData')}
              </div>
            )}
          </SectionCard>

          <SectionCard title={t('analytics.composition')}>
            <PortfolioCompositionChart data={composition} theme={theme} />
          </SectionCard>

          <SectionCard title={t('analytics.oreReturn')}>
            <OreReturnChart data={oreReturns} theme={theme} />
          </SectionCard>

          <SectionCard title={t('analytics.returnRate')}>
            <ReturnRateChart data={oreReturns} theme={theme} />
          </SectionCard>

          <SectionCard title={t('analytics.priceDist')}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
              {t('analytics.basedOn')}
            </p>
            <PriceDistributionGridChart data={priceDist} theme={theme} />
          </SectionCard>
        </div>
      )}
    </PageShell>
  );
}
