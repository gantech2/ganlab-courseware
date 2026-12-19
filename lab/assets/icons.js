/* 自绘 GX Icons：24×24 viewBox，1.75px 描边，圆角端点。全部为甘的实验室自有图形。 */
const P = {
  'arrow-left': '<path d="M15 5l-7 7 7 7"/><path d="M8 12h11"/>',
  'arrow-right': '<path d="M9 5l7 7-7 7"/><path d="M16 12H5"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'play': '<path d="M8 5.5l10 6.5-10 6.5z"/>',
  'pause': '<path d="M8 5v14M16 5v14"/>',
  'rotate': '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>',
  'expand': '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  'search': '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  'check': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  'close': '<path d="M6 6l12 12M18 6L6 18"/>',
  'book': '<path d="M4 5.5c2.8-.8 5.3-.4 8 1.2 2.7-1.6 5.2-2 8-1.2v12.5c-2.8-.8-5.3-.4-8 1.2-2.7-1.6-5.2-2-8-1.2z"/><path d="M12 6.7v12.5"/>',
  'clock': '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  'ruler': '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
  'note': '<path d="M6 3.5h9l3 3v14H6z"/><path d="M15 3.5v3h3M9 11h6M9 15h6"/>',
  'stamp': '<path d="M9 4.5h6l-1 5h3.5a2 2 0 0 1 2 2.2l-.6 4.3H5.1L4.5 11.7A2 2 0 0 1 6.5 9.5H10z"/><path d="M5.5 19.5h13"/>',
  'info': '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
  'filter': '<path d="M4 6h16M7 12h10M10 18h4"/>',
  'sliders': '<path d="M5 7h7M15 7h4M5 17h3M11 17h8"/><circle cx="13.5" cy="7" r="2"/><circle cx="9.5" cy="17" r="2"/>',
  'eye': '<path d="M3.5 12s3-6 8.5-6 8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6z"/><circle cx="12" cy="12" r="2.6"/>',
  'spark': '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  'send': '<path d="M4 11.5L20 5l-6 14-3.2-5.8z"/><path d="M10.8 13.2L20 5"/>',
  'lock': '<rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  'layers': '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  'beaker': '<path d="M8 4h8M9.5 4v6.2L5 18.2A1.4 1.4 0 0 0 6.2 20h11.6a1.4 1.4 0 0 0 1.2-1.8l-4.5-8V4"/><path d="M7.5 15h9"/>'
};

export function icon(name, size = 20, cls = '') {
  const body = P[name] || P.info;
  return `<svg class="gx-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function brandMark(size = 30) {
  return `<svg class="gx-brand-mark" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="38" height="38" rx="8" fill="#121B24" stroke="currentColor" stroke-opacity=".22"/>
    <path d="M12 8h16M15 8v9.5L8.8 30.2A2.4 2.4 0 0 0 11 33.6h18a2.4 2.4 0 0 0 2.2-3.4L25 17.5V8" stroke="#C6F24E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M11.5 25.5c4.2-4.8 8.4-4.8 12.6 0s8.4 4.8 12 0" stroke="#FFC24B" stroke-width="2" stroke-linecap="round" transform="translate(-3.5 -1.5)"/>
    <circle cx="17" cy="23" r="1.7" fill="#C6F24E"/>
    <circle cx="23" cy="27" r="1.7" fill="#C6F24E"/>
  </svg>`;
}