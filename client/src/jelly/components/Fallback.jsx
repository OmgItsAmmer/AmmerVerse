import { ROLES, ZONE_THEMES } from '../data/roles.js';

/** CSS-only gel blob shown inside an anchor when WebGL is unavailable. */
export default function Fallback({ role }) {
  const theme = ROLES[role]?.theme ?? ZONE_THEMES[role] ?? ZONE_THEMES.neutral;
  return (
    <span
      className="jf-fallback"
      aria-hidden="true"
      style={{ '--blob': theme.resin, '--blob-deep': theme.accent }}
    />
  );
}
