import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useChampions } from '../api/hooks';
import type { ChampionInfo, Role } from '../api/types';
import { ROLES } from '../api/types';
import { norm, ROLE_LABEL } from '../lib/format';
import { ChampionAvatar } from './ChampionAvatar';
import { Icon, RoleIcon } from './icons';

interface Props {
  label: string;
  /** Hide the label visually (still read by screen readers). */
  hideLabel?: boolean;
  /** Selected champion (single-value mode). Omit for "add" mode. */
  value?: string | null;
  onSelect: (championId: string) => void;
  onClear?: () => void;
  exclude?: string[];
  role?: Role | null;
  showRoleFilter?: boolean;
  placeholder?: string;
  disabled?: boolean;
  /** Id of the focusable control (lets a portrait next to it act as its <label>). */
  controlId?: string;
  /** Draft slots: the champion's art is already shown next to the picker. */
  bare?: boolean;
}

const POP_WIDTH = 408;
const VIEWPORT_MARGIN = 12;

/** Searchable champion combobox shown as a portrait grid, like in champion select (search by French name). */
export function ChampionPicker({
  label, hideLabel, value, onSelect, onClear, exclude = [], role = null, showRoleFilter = true,
  placeholder = 'Rechercher un champion…', disabled, controlId, bare,
}: Props) {
  const { data: champions = [], isLoading } = useChampions();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [roleFilter, setRoleFilter] = useState<Role | null>(role);
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const inputId = controlId ?? `${id}-input`;
  const [box, setBox] = useState({ left: 0, width: POP_WIDTH });

  useEffect(() => setRoleFilter(role), [role]);

  const selected = value ? champions.find((c) => c.id === value) : undefined;

  const results = useMemo(() => {
    const q = norm(query.trim());
    const ex = new Set(exclude);
    const list = champions.filter(
      (c) => !ex.has(c.id) && (!roleFilter || c.roles.includes(roleFilter)) && (!q || norm(c.name).includes(q) || norm(c.id).includes(q)),
    );
    if (q) list.sort((a, b) => Number(!norm(a.name).startsWith(q)) - Number(!norm(b.name).startsWith(q)));
    return list;
  }, [champions, query, roleFilter, exclude]);

  useEffect(() => setActive(0), [query, roleFilter]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setEditing(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  // The grid is wider than most slots: keep it inside the viewport.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      const vw = document.documentElement.clientWidth;
      const width = Math.min(Math.max(POP_WIDTH, r.width), vw - 2 * VIEWPORT_MARGIN);
      setBox({ width, left: Math.max(VIEWPORT_MARGIN, Math.min(r.left, vw - VIEWPORT_MARGIN - width)) - r.left });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  // Opened near the bottom of the screen: scroll just enough to show the whole grid.
  useEffect(() => {
    if (open) popRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  /** Portraits per row, read from the laid-out grid. */
  function columns(): number {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]');
    if (!items?.length) return 1;
    const top = items[0].offsetTop;
    let n = 0;
    while (n < items.length && items[n].offsetTop === top) n++;
    return Math.max(1, n);
  }

  function choose(c: ChampionInfo) {
    onSelect(c.id);
    setQuery('');
    setOpen(false);
    setEditing(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (open ? Math.min(results.length - 1, a + columns()) : a));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - columns()));
    } else if (open && !query && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      setActive((a) => Math.max(0, Math.min(results.length - 1, a + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Enter') {
      if (open && results[active]) {
        e.preventDefault();
        choose(results[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      setEditing(false);
    }
  }

  const showSelected = !!value && !editing;

  return (
    <div className={`picker ${bare ? 'picker--bare' : ''}`} ref={wrapRef}>
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : 'field__label'}>{label}</label>
      {showSelected ? (
        <div className="picker__selected">
          <button
            id={inputId}
            type="button"
            className="picker__current"
            disabled={disabled}
            onClick={() => {
              setEditing(true);
              setOpen(true);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-label={`${label} : ${selected?.name ?? value}. Changer`}
          >
            {!bare && <ChampionAvatar champion={selected} id={value ?? undefined} size={28} />}
            <span className="picker__current-name">{selected?.name ?? value}</span>
          </button>
          {onClear && (
            <button type="button" className="icon-btn" onClick={onClear} aria-label={`Retirer ${selected?.name ?? value}`} disabled={disabled}>
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="picker__control">
          <input
            ref={inputRef}
            id={inputId}
            className="input"
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
            autoComplete="off"
            placeholder={isLoading ? 'Chargement des champions…' : placeholder}
            value={query}
            disabled={disabled}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />
        </div>
      )}
      {open && !showSelected && (
        <div className="picker__pop" ref={popRef} style={box}>
          {showRoleFilter && (
            <div className="picker__roles" role="group" aria-label="Filtrer par rôle">
              <button type="button" className={`picker__role ${!roleFilter ? 'is-on' : ''}`} onClick={() => setRoleFilter(null)} aria-pressed={!roleFilter}>
                Tous
              </button>
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`picker__role ${roleFilter === r ? 'is-on' : ''}`}
                  onClick={() => setRoleFilter(roleFilter === r ? null : r)}
                  aria-pressed={roleFilter === r}
                  title={ROLE_LABEL[r]}
                >
                  <RoleIcon role={r} size={20} />
                  <span className="sr-only">{ROLE_LABEL[r]}</span>
                </button>
              ))}
            </div>
          )}
          <ul className="picker__list" role="listbox" id={listId} ref={listRef} aria-label={label}>
            {results.length === 0 && <li className="picker__empty">Aucun champion trouvé</li>}
            {results.map((c, i) => (
              <li
                key={c.id}
                id={`${id}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === active}
                className={`picker__opt ${i === active ? 'is-active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(c)}
              >
                <ChampionAvatar champion={c} size={56} />
                <span className="picker__opt-name" aria-hidden="true">{c.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
