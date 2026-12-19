/**
 * The Curled Scribe: the navigation guide, stacked from its SVG layers
 * (public/curled-scribe). The art is on a 400 × 500 canvas, facing right.
 *
 * The head, both antennae and the eyes turn together around the neck.
 * Each antenna also sways around its own root, and the eyes blink.
 * The pivots are set in CSS from coordinates.json.
 */
const ART = `${import.meta.env.BASE_URL}curled-scribe/`;

const layer = (name, cls) => (
  <img className={`jf-scribe__layer ${cls}`} src={`${ART}${name}.svg`} alt="" draggable="false" decoding="async" />
);

export default function Scribe({ className = '' }) {
  return (
    <span className={`jf-scribe ${className}`} aria-hidden="true">
      {layer('body', 'jf-scribe__body')}
      <span className="jf-scribe__head">
        {layer('hair-left', 'jf-scribe__hair jf-scribe__hair--l')}
        {layer('hair-right', 'jf-scribe__hair jf-scribe__hair--r')}
        {layer('head', 'jf-scribe__face')}
        {layer('eyes', 'jf-scribe__eyes')}
      </span>
    </span>
  );
}
