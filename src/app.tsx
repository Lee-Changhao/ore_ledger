import { useState, useCallback, useMemo, useEffect } from 'react';
import type { JSX } from 'react';
import { createRoot } from 'react-dom/client';
import { useLedger, NAV_ITEMS, ToastProvider, useToast } from './utils';
import type { NavItem } from './utils';
import type { TxType } from './data';
import { Storage } from './storage';
import { LanguageProvider, useL } from './i18n';
import { Sidebar, TopBar } from './components';
import { DashboardPage, TransactionsPage, PortfolioPage, AnalyticsPage, NewEntryPage } from './pages';

/* ====================================================
   APP COMPONENT
   ==================================================== */

function App(): JSX.Element {
  const [activeNav, setActiveNav] = useState(() => {
    try { return localStorage.getItem('ore_ledger_active_nav') || 'dashboard'; }
    catch { return 'dashboard'; }
  });
  const [preselectedType, setPreselectedType] = useState<string | null>(null);
  const [editTxId, setEditTxId] = useState<string | null>(null);
  const [theme, setTheme] = useState<string>(() => {
    try { return localStorage.getItem('ore_ledger_theme') || 'dark'; }
    catch { return 'dark'; }
  });
  const [scheme, setScheme] = useState<string>(() => {
    try { return localStorage.getItem('ore_ledger_scheme') || 'amber'; }
    catch { return 'amber'; }
  });
  const ledger = useLedger();
  const { lang, t } = useL();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('ore_ledger_theme', theme); }
    catch { /* ignore */ }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-scheme', scheme);
    try { localStorage.setItem('ore_ledger_scheme', scheme); }
    catch { /* ignore */ }
  }, [scheme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
  }, [lang]);

  useEffect(() => {
    try { localStorage.setItem('ore_ledger_active_nav', activeNav); }
    catch { /* ignore */ }
  }, [activeNav]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  }, []);

  const handleSchemeChange = useCallback((s: string) => {
    setScheme(s);
  }, []);

  const handleNavigate = useCallback((page: string, type?: string) => {
    setPreselectedType(type || null);
    setActiveNav(page);
    setEditTxId(null);
  }, []);

  const toast = useToast();

  const handleExport = useCallback(() => {
    const json = Storage.exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ore_ledger_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleImport = useCallback((json: string) => {
    if (Storage.importData(json)) {
      toast(t('toast.imported'), 'success');
      setTimeout(() => window.location.reload(), 800);
    } else {
      toast(t('toast.invalidBackup'), 'error');
    }
  }, [toast, t]);

  const handleEditTransaction = useCallback((txId: string) => {
    setEditTxId(txId);
    setPreselectedType(null);
    setActiveNav('new-entry');
  }, []);

  const handleClear = useCallback(() => {
    if (window.confirm(t('confirm.clearAll'))) {
      Storage.clearAll();
      window.location.reload();
    }
  }, [t]);

  const pageTitle = useMemo(() => {
    const item = NAV_ITEMS.find((n: NavItem) => n.id === activeNav);
    return item ? t('nav.' + item.id) : t('nav.dashboard');
  }, [activeNav, t]);

  const renderPage = (): JSX.Element => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardPage ledger={ledger} onNavigate={handleNavigate} onEditTransaction={handleEditTransaction} />;
      case 'transactions':
        return <TransactionsPage ledger={ledger} onNavigate={handleNavigate} onEditTransaction={handleEditTransaction} />;
      case 'portfolio':
        return <PortfolioPage ledger={ledger} />;
      case 'analytics':
        return <AnalyticsPage ledger={ledger} theme={theme} />;
      case 'new-entry':
        return <NewEntryPage ledger={ledger} preselectedType={(preselectedType ?? undefined) as TxType | undefined} onNavigate={handleNavigate} editTxId={editTxId ?? undefined} />;
      default:
        return <DashboardPage ledger={ledger} onNavigate={handleNavigate} onEditTransaction={handleEditTransaction} />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar activeNav={activeNav} onNavChange={(page: string) => handleNavigate(page)} onExport={handleExport} onImport={handleImport} onClear={handleClear} theme={theme} onToggleTheme={toggleTheme} scheme={scheme} onSchemeChange={handleSchemeChange} />
      <div style={{ marginLeft: 'var(--sidebar-w)', flex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <TopBar title={pageTitle} cashBalance={ledger.summary.cash} />
        {renderPage()}
      </div>
    </div>
  );
}

/* ====================================================
   MOUNT
   ==================================================== */

const root = createRoot(document.getElementById('root')!);
root.render(
  <LanguageProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </LanguageProvider>
);
