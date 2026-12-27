import { Route, Routes, Link, useLocation, useNavigationType } from 'react-router-dom';
import { useLayoutEffect, useMemo } from 'react';
import { useMeta, usePlayers } from './api/hooks';
import { getPassword, MOCK_MODE } from './api/client';
import type { Meta } from './api/types';
import { tierLabel } from './api/metaRank';
import { TeamPage } from './pages/TeamPage';
import { PlayerPage } from './pages/PlayerPage';
import { CompositionsPage } from './pages/CompositionsPage';
import { MatchupPage } from './pages/MatchupPage';
import { SavedPage } from './pages/SavedPage';
import { DraftPage } from './pages/DraftPage';
import { DraftHomePage } from './pages/DraftHomePage';
import { MetaPage } from './pages/MetaPage';
import { useAdviceTier, useMetaCollectorBridge, useMetaStatus } from './api/metaHooks';
import { EmptyState } from './components/ui';
import { PasswordGate } from './components/PasswordGate';
import { Icon, type IconName } from './components/icons';

/** `also`: other paths that belong to the same entry (saved compositions, player profiles). */
const NAV: { to: string; label: string; icon: IconName; also?: string }[] = [
  { to: '/', label: 'Équipe', icon: 'team', also: '/players' },
  { to: '/draft', label: 'Draft', icon: 'draft' },
  { to: '/compositions', label: 'Compos', icon: 'compos', also: '/saved' },
  { to: '/matchup', label: 'Matchup', icon: 'matchup' },
  { to: '/meta', label: 'Méta', icon: 'meta' },
];

function isCurrent(path: string, item: { to: string; also?: string }): boolean {
  const under = (base: string) => path === base || path.startsWith(`${base}/`);
  return (item.to === '/' ? path === '/' : under(item.to)) || Boolean(item.also && under(item.also));
}

function Logo() {
  return (
    <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${3 + i * 6.4} 2h4.600l-2.600 18H${0.400 + i * 6.4}z`} fill={i === 2 ? 'var(--accent)' : 'currentColor'} opacity={i === 2 ? 1 : 0.55} />
      ))}
    </svg>
  );
}

/** "Méta : patch 16.22 · Or · 412 parties": tier used by the advice for all the friends. */
function FooterMeta({ app }: { app: Meta }) {
  const enabled = !app.password_required || Boolean(getPassword());
  const players = usePlayers(enabled);
  const ranks = useMemo(() => (players.data ?? []).map((p) => p.rank), [players.data]);
  const choice = useAdviceTier(ranks, enabled);
  const status = useMetaStatus(enabled);
  const summary = app.meta_stats ?? null;
  const tier = choice?.tier ?? null;
  const progress = (tier && status.data?.tiers.find((t) => t.tier === tier)) || null;
  if (!summary && !progress) return null;
  const nf = (n: number) => n.toLocaleString('fr-FR');
  const label = progress && tier
    ? `Méta : patch ${progress.patch || summary?.patch || '—'} · ${tierLabel(tier)} · ${nf(progress.games)} parties`
    : `Méta : patch ${summary?.patch} · ${nf(summary?.games ?? 0)} parties`;
  return <Link to="/meta" className="footer__link">{label}</Link>;
}

export function App() {
  const meta = useMeta();
  useMetaCollectorBridge();
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  // A followed link starts at the top; Back keeps the browser's restored position.
  useLayoutEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigation]);
  return (
    <div className="app">
      <a href="#main" className="skip-link">Aller au contenu</a>
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="brand">
            <Logo />
            <span>Compo entre amis</span>
          </Link>
          <nav className="nav" aria-label="Navigation principale">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={`nav__link ${isCurrent(pathname, n) ? 'is-active' : ''}`} aria-current={isCurrent(pathname, n) ? 'page' : undefined}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {meta.data && !meta.data.riot_configured && pathname === '/' && (
        <div className="banner" role="status">
          <span>Sans clé API Riot, les joueurs sont en mode manuel : ajoute leurs champions à la main depuis leur profil.</span>
        </div>
      )}
      {meta.isError && (
        <div className="banner banner--error" role="alert">
          Impossible de joindre le serveur : {meta.error.message}
        </div>
      )}

      <main id="main" className={`main ${pathname.startsWith('/draft/') ? 'main--wide' : ''}`}>
        <PasswordGate required={Boolean(meta.data?.password_required)}>
        <Routes>
          <Route path="/" element={<TeamPage />} />
          <Route path="/players/:id" element={<PlayerPage />} />
          <Route path="/compositions" element={<CompositionsPage />} />
          <Route path="/matchup" element={<MatchupPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/draft" element={<DraftHomePage />} />
          <Route path="/draft/:kind/:id" element={<DraftPage />} />
          <Route path="/meta" element={<MetaPage />} />
          <Route
            path="*"
            element={<EmptyState title="Page introuvable" action={<Link className="btn btn--primary" to="/">Retour à l’équipe</Link>} />}
          />
        </Routes>
        </PasswordGate>
      </main>
      <footer className="footer">
        {meta.data && <span>Patch {meta.data.ddragon_version} · {meta.data.platform.toUpperCase()}</span>}
        {meta.data && <FooterMeta app={meta.data} />}
        {MOCK_MODE && <span className="chip chip--amber">Mode démo (données fictives)</span>}
        <span>Projet non affilié à Riot Games.</span>
      </footer>
    </div>
  );
}
