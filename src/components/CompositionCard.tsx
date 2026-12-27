import type { ChampionInfo, CompositionSuggestion, Player } from '../api/types';
import { ROLES } from '../api/types';
import { Lineup } from './Lineup';
import { Bar, BulletList, RoleBadge } from './ui';

export function CompositionCard({ suggestion, champions, players, rank, onPlan, onMatchup, onSave }: {
  suggestion: CompositionSuggestion;
  champions: Map<string, ChampionInfo>;
  players: Map<string, Player>;
  rank: number;
  onPlan: () => void;
  onMatchup: () => void;
  onSave: () => void;
}) {
  const b = suggestion.breakdown;
  const breakdown = ([
    ['Confort', b.comfort],
    ['Envie', b.desire],
    ['Thème', b.theme_fit],
    ['Équilibre', b.balance],
    ['Contre', b.counter],
    ['Méta', b.meta],
  ] as [string, number | null | undefined][]).filter((x): x is [string, number] => x[1] !== null && x[1] !== undefined);
  const picks = [...suggestion.picks].sort((x, y) => ROLES.indexOf(x.role) - ROLES.indexOf(y.role));
  const score = Math.round(Math.max(0, Math.min(100, suggestion.score)));
  return (
    <article className={`comp ${rank === 1 ? 'comp--first' : ''}`} aria-labelledby={`comp-${rank}`}>
      <header className="comp__head">
        <h3 id={`comp-${rank}`}>{suggestion.theme_label}</h3>
        <span className="comp__score" role="img" aria-label={`Score ${score} sur 100`}>{score}</span>
      </header>

      <Lineup
        size={rank === 1 ? 'lg' : 'md'}
        champions={champions}
        picks={picks.map((p) => ({ role: p.role, champion_id: p.champion_id, player: p.player_id ? players.get(p.player_id)?.game_name : null }))}
      />

      <div className="comp__body">
        {(suggestion.strengths.length > 0 || suggestion.warnings.length > 0) && (
          <div className="comp__notes">
            {suggestion.strengths.length > 0 && <BulletList items={suggestion.strengths} tone="green" />}
            {suggestion.warnings.length > 0 && <BulletList items={suggestion.warnings} tone="amber" />}
          </div>
        )}

        <details className="details comp__why" open={rank === 1}>
          <summary>Pourquoi cette compo</summary>
          <dl className="breakdown">
            {breakdown.map(([label, v]) => (
              <div key={label} className="breakdown__item">
                <dt>{label}</dt>
                <dd>
                  <span className="breakdown__val">{Math.round(v)}</span>
                  <Bar value={v / 100} label={`${label} : ${Math.round(v)} sur 100`} size="sm" />
                </dd>
              </div>
            ))}
          </dl>
          <ul className="reasons">
            {picks.map((p) => (
              <li key={`${p.role}-${p.champion_id}`} className="reason">
                <RoleBadge role={p.role} compact />
                <div>
                  <strong>{champions.get(p.champion_id)?.name ?? p.champion_id}</strong>
                  <span className="muted small"> confort {Math.round(p.comfort * 100)}, envie {Math.round(p.desire * 100)}</span>
                  {p.reasons.length > 0 && <p className="small reason__text">{p.reasons.join('. ')}</p>}
                </div>
              </li>
            ))}
          </ul>
        </details>

        <footer className="comp__actions">
          <button type="button" className={`btn btn--sm ${rank === 1 ? 'btn--primary' : ''}`} onClick={onPlan}>Plan de jeu</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onMatchup}>Contre une équipe</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onSave}>Sauvegarder</button>
        </footer>
      </div>
    </article>
  );
}
