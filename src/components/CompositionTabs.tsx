import { NavLink } from 'react-router-dom';

/** Generated and saved compositions are two views of the same section. */
export function CompositionTabs() {
  const cls = ({ isActive }: { isActive: boolean }) => `tab ${isActive ? 'is-active' : ''}`;
  return (
    <nav className="tabs" aria-label="Compositions">
      <NavLink to="/compositions" className={cls}>Générer</NavLink>
      <NavLink to="/saved" className={cls}>Sauvegardées</NavLink>
    </nav>
  );
}
