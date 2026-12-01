const OPEN = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
const CLOSE = `</svg>`;

const CLOUD = `<path d="M44.8 42.5H22.2c-5.2 0-9.2-3.7-9.2-8.5 0-4.2 3-7.6 7.1-8.3C21.6 19.4 27 15 33.4 15c5.6 0 10.3 3.4 12.1 8.2 1.1-.4 2.3-.6 3.5-.6 5.1 0 9.2 3.9 9.2 8.8 0 5.4-3.8 11.1-13.4 11.1z"/>`;

function wrap(body) {
  return `${OPEN}${body}${CLOSE}`;
}

export const ICONS = {
  sun: wrap(`<g class="rays">
      <path d="M32 9.5v6.5M32 48v6.5M9.5 32h6.5M48 32h6.5M15.6 15.6l4.6 4.6M43.8 43.8l4.6 4.6M15.6 48.4l4.6-4.6M43.8 20.2l4.6-4.6"/>
    </g>
    <circle cx="32" cy="32" r="8"/>`),

  partly: wrap(`<g class="rays small-sun">
      <path d="M24 8.5v4.5M24 31v4.5M10 22h4.5M33.5 22H38M13.7 11.7l3.2 3.2M31.1 29.1l3.2 3.2M13.7 32.3l3.2-3.2M31.1 14.9l3.2-3.2"/>
      <circle cx="24" cy="22" r="6"/>
    </g>
    <path class="drift" fill="#fff" d="M46 46H27.2c-4.3 0-7.6-3-7.6-7 0-3.4 2.4-6.2 5.8-6.8C26.6 26.6 31 23 36.2 23c4.6 0 8.4 2.8 9.9 6.7 1-.3 2-.5 3-.5 4.2 0 7.6 3.2 7.6 7.3 0 4.5-3.1 9.5-10.7 9.5z"/>`),

  cloud: wrap(`<g class="drift">${CLOUD}</g>`),

  fog: wrap(`<path class="band b1" d="M12 22h30"/>
    <path class="band b2" d="M18 32h34"/>
    <path class="band b3" d="M12 42h26"/>`),

  drizzle: wrap(`<g class="drift">${CLOUD}</g>
    <path class="drop d1" d="M24 48v3.5"/>
    <path class="drop d2" d="M32 49.5v3.5"/>
    <path class="drop d3" d="M40 48v3.5"/>
    <path class="drop d4" d="M28 52v3"/>`),

  rain: wrap(`<g class="drift">${CLOUD}</g>
    <path class="drop d1" d="M23 47.5v6"/>
    <path class="drop d2" d="M32 49v7"/>
    <path class="drop d3" d="M41 47.5v6"/>`),

  snow: wrap(`<g class="drift">${CLOUD}</g>
    <circle class="flake f1" cx="23.5" cy="48" r="2.15" fill="currentColor" stroke="none"/>
    <circle class="flake f2" cx="33" cy="50.5" r="2.15" fill="currentColor" stroke="none"/>
    <circle class="flake f3" cx="42" cy="47.5" r="1.85" fill="currentColor" stroke="none"/>`),

  storm: wrap(`<g class="drift">${CLOUD}</g>
    <path class="bolt" fill="currentColor" stroke="none" d="M34 44h5.2l-3.4 7.2H40L30.6 62l2.2-8.2h-4.4L34 44z"/>`),
};

export function iconSvg(name) {
  return ICONS[name] ?? "";
}
