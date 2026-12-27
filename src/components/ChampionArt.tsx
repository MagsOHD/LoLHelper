import { useEffect, useState } from 'react';
import { championArtUrl } from '../api/ddragon';
import type { ChampionInfo } from '../api/types';
import { hueOf, initials } from '../lib/format';

/**
 * Tall champion illustration (loading-screen art). Decorative: the champion's name is always
 * written next to it. Falls back to initials when the image cannot be loaded.
 */
export function ChampionArt({ champion, id, className = '', dimmed }: {
  champion?: ChampionInfo;
  id: string | null | undefined;
  className?: string;
  dimmed?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id]);
  const cls = `art ${dimmed ? 'art--dimmed' : ''} ${className}`;
  if (!id) return <span className={`${cls} art--empty`} aria-hidden="true" />;
  if (!failed) {
    return (
      <span className={cls} aria-hidden="true">
        <img src={championArtUrl(id)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      </span>
    );
  }
  const name = champion?.name ?? id;
  return (
    <span className={`${cls} art--initials`} style={{ ['--hue' as string]: hueOf(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
