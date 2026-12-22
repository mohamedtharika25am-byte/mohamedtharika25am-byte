import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const rootDir = path.resolve(import.meta.dirname, '..');
const configPath = path.join(rootDir, 'profile', 'config.json');
const dataPath = path.join(rootDir, 'profile', 'data', 'github.json');
const cardsDir = path.join(rootDir, 'profile', 'cards');
const fontPath = path.join(
  rootDir,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const hasRealData = fs.existsSync(dataPath);
const ghData = hasRealData
  ? JSON.parse(fs.readFileSync(dataPath, 'utf8'))
  : {
      stats: { commits: 142, prs: 14, issues: 8, stars: 6, repos: 13, followers: 2 },
      languages: [
        { name: 'TypeScript', percent: 42 },
        { name: 'Python', percent: 34 },
        { name: 'Kotlin', percent: 14 },
        { name: 'CSS', percent: 10 },
      ],
      streak: {
        total: 320,
        current: 5,
        longest: 18,
        longestStart: '2026-02-01',
        longestEnd: '2026-02-18',
        weeks: Array.from({ length: 52 }, (_, w) => ({
          contributionDays: Array.from({ length: 7 }, (_, d) => {
            const idx = w * 7 + d;
            const inStreak = idx >= 210 && idx < 228;
            const count = inStreak ? 6 : (idx * 7 + w) % 5 === 0 ? 3 : (idx + w) % 3 === 0 ? 1 : 0;
            return {
              date: '2026-01-01',
              contributionCount: count,
              contributionLevel:
                count >= 5 ? 'FOURTH_QUARTILE' : count >= 3 ? 'THIRD_QUARTILE' : count >= 1 ? 'FIRST_QUARTILE' : 'NONE',
            };
          }),
        })),
      },
    };

const rawFont = fs.readFileSync(fontPath);

// Alternating Green & Orange Palettes (Light & Dark)
const PALETTES = {
  green: {
    light: {
      bg: '#F4FAF5',
      surface: '#EAF5EC',
      border: '#CBE5D0',
      text: '#0D1F12',
      muted: '#4B6852',
      accent: '#1A7F37',
      accentSoft: '#2DA44E',
      squares: ['#E3F1E6', '#ACEEBB', '#4AC26B', '#2DA44E', '#116329'],
      faceShades: ['#F4FAF5', '#D6EEDB', '#A6DFB3', '#6CC983', '#3BA85A', '#207C3C', '#0E4A21'],
    },
    dark: {
      bg: '#0B140E',
      surface: '#111F16',
      border: '#1B3121',
      text: '#EDF7EF',
      muted: '#88A990',
      accent: '#39D353',
      accentSoft: '#26A641',
      squares: ['#162219', '#0E4429', '#006D32', '#26A641', '#39D353'],
      faceShades: ['#0B140E', '#12291A', '#194328', '#226639', '#2E8D4D', '#3BB863', '#66E38B'],
    },
  },
  orange: {
    light: {
      bg: '#FBF6F1',
      surface: '#F6EDE4',
      border: '#EAD8C7',
      text: '#21130A',
      muted: '#7A5E4B',
      accent: '#EA580C',
      accentSoft: '#F97316',
      squares: ['#F2E5D9', '#FED7AA', '#FB923C', '#EA580C', '#9A3412'],
      faceShades: ['#FBF6F1', '#FCE3CE', '#FAC79E', '#F7A364', '#EE7B2D', '#C24D0E', '#7C2D12'],
    },
    dark: {
      bg: '#140E09',
      surface: '#1D140D',
      border: '#2E2016',
      text: '#FBF5EE',
      muted: '#A9907E',
      accent: '#FB923C',
      accentSoft: '#EA580C',
      squares: ['#231810', '#5C260B', '#9A3412', '#EA580C', '#FB923C'],
      faceShades: ['#140E09', '#2B170B', '#4A240E', '#723310', '#A44512', '#D9641E', '#FB923C'],
    },
  },
};

const LANG_COLORS = {
  TypeScript: '#3178C6',
  Python: '#2DA44E',
  Kotlin: '#EA580C',
  JavaScript: '#EAB308',
  CSS: '#7C3AED',
  HTML: '#E34F26',
  Java: '#B07219',
  'C++': '#F34B7D',
};

// 5x7 Pixel Font for Header Name
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSimpleIconPath(slug) {
  if (slug === 'linkedin') {
    return 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z';
  }
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  const icon = simpleIcons[key];
  if (icon && icon.path) return icon.path;
  // Fallback simple square-grid icon
  return 'M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z';
}

async function fontFaceCss(textUsed) {
  const uniqueChars = [...new Set((textUsed + '0123456789Sample data·->').split(''))].join('');
  const sub = await subsetFont(rawFont, uniqueChars, { targetFormat: 'woff2' });
  const b64 = Buffer.from(sub).toString('base64');
  return `@font-face{font-family:'JB';src:url(data:font/woff2;base64,${b64}) format('woff2');font-weight:400;font-style:normal;}`;
}

function sampleBadge(p, width) {
  if (hasRealData) return '';
  return `<g transform="translate(${width - 116}, 16)">
    <rect width="98" height="22" rx="6" fill="${p.surface}" stroke="${p.border}" />
    <text x="49" y="15" text-anchor="middle" font-size="10" fill="${p.muted}">Sample data</text>
  </g>`;
}

function svgWrap({ width, height, title, palette, fontCss, extraCss, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    text { font-family: 'JB', ui-monospace, monospace; }
    .card-bg { fill: ${palette.bg}; stroke: ${palette.border}; stroke-width: 1.5; }
    @keyframes sqPop {
      0%, 2% { opacity: 0.35; transform: scale(0.84); }
      10%, 90% { opacity: 1; transform: scale(1); }
      96%, 100% { opacity: 0.35; transform: scale(0.84); }
    }
    @keyframes rowSlide {
      0%, 2% { opacity: 0.35; transform: translateY(4px); }
      10%, 90% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0.35; transform: translateY(4px); }
    }
    @keyframes tileFlip {
      0%, 2% { opacity: 0.35; transform: scaleY(0.7); }
      10%, 90% { opacity: 1; transform: scaleY(1); }
      96%, 100% { opacity: 0.35; transform: scaleY(0.7); }
    }
    .sq { transform-box: fill-box; transform-origin: center; animation: sqPop 8s ease-in-out infinite; }
    .rw { animation: rowSlide 8s ease-in-out infinite; }
    .tl { transform-box: fill-box; transform-origin: center; animation: tileFlip 8s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .sq, .rw, .tl { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${extraCss || ''}
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" />
  ${body}
</svg>`;
}

async function getAvatarGrid() {
  const imgPath = path.join(rootDir, config.avatar.path);
  const meta = await sharp(imgPath).metadata();
  const crop = config.avatar.crop;
  const extractLeft = Math.round(meta.width * crop.left);
  const extractTop = Math.round(meta.height * crop.top);
  const extractW = Math.round(meta.width * crop.width);
  const extractH = Math.round(meta.height * crop.height);

  const { data } = await sharp(imgPath)
    .extract({ left: extractLeft, top: extractTop, width: extractW, height: extractH })
    .resize(40, 40, { fit: 'cover' })
    .grayscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return data; // 1600 bytes (40x40)
}

async function renderHeader(mode, avatarBytes) {
  const p = PALETTES.green[mode];
  const W = 1280;
  const H = 420;
  const lines = [config.headerName.toUpperCase(), config.headerSubName.toUpperCase()];
  const textUsed = lines.join('') + config.role + config.location;
  const fontCss = await fontFaceCss(textUsed);

  // Left: 40x40 face grid (each cell 8px, pitch 9px -> 360x360)
  let faceRects = '';
  const fx = 34;
  const fy = 30;
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const lum = avatarBytes[y * 40 + x]; // 0 (dark) .. 255 (bright)
      // Soft radial edge fade so background palm leaves fade into card bg
      const dx = (x - 19.5) / 20;
      const dy = (y - 19.5) / 20;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 1.08) continue;

      let shadeIdx;
      if (mode === 'light') {
        // Dark hair/eyes -> darkest green (6), bright skin -> mid/light (1..3)
        shadeIdx = Math.min(6, Math.max(0, Math.floor(((255 - lum) / 255) * 6.99)));
      } else {
        // Dark mode: flip so face highlights glow bright green (5..6) and shadows stay deep (0..2)
        shadeIdx = Math.min(6, Math.max(0, Math.floor((lum / 255) * 6.99)));
      }
      if (shadeIdx === 0 && dist > 0.85) continue;
      const delay = ((x + y) * 0.018).toFixed(2);
      faceRects += `<rect class="sq" style="animation-delay:${delay}s" x="${fx + x * 9}" y="${fy + y * 9}" width="7.5" height="7.5" rx="1.8" fill="${p.faceShades[shadeIdx]}" />`;
    }
  }

  // Right: 5x7 pixel font for MOHAMED / THARIK A
  let nameRects = '';
  const startX = 440;
  const startY = 46;
  const cell = 11;
  const pitch = 13;
  lines.forEach((line, lineIdx) => {
    const lineY = startY + lineIdx * (7 * pitch + 24);
    let cursorX = startX;
    for (let ci = 0; ci < line.length; ci += 1) {
      const ch = line[ci];
      const glyph = FONT_5X7[ch] || FONT_5X7[' '];
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          const active = glyph[r][c] === '1';
          const px = cursorX + c * pitch;
          const py = lineY + r * pitch;
          if (active) {
            const delay = (ci * 0.09 + r * 0.03).toFixed(2);
            nameRects += `<rect class="sq" style="animation-delay:${delay}s" x="${px}" y="${py}" width="${cell}" height="${cell}" rx="2.5" fill="${p.accent}" />`;
          } else if (ch !== ' ' && (ci + r + c) % 3 === 0) {
            nameRects += `<rect x="${px}" y="${py}" width="${cell}" height="${cell}" rx="2.5" fill="${p.squares[0]}" opacity="0.55" />`;
          }
        }
      }
      cursorX += 6 * pitch;
    }
  });

  const body = `
    <rect x="24" y="20" width="380" height="380" rx="14" fill="${p.surface}" stroke="${p.border}" />
    ${faceRects}
    ${nameRects}
    <text x="440" y="316" font-size="20" fill="${p.text}">${esc(config.role)}</text>
    <text x="440" y="352" font-size="16" fill="${p.muted}">${esc(config.location)} · @${esc(config.username)}</text>
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - Header`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderAbout(mode) {
  const p = PALETTES.orange[mode];
  const W = 1280;
  const H = 285;
  const textUsed = 'ABOUT // git log --graph(HEAD -> main)' + config.about.map((a) => a.date + a.message).join('');
  const fontCss = await fontFaceCss(textUsed);

  let rows = '';
  config.about.forEach((item, idx) => {
    const y = 84 + idx * 46;
    const hash = crypto.createHash('sha1').update(item.message).digest('hex').slice(0, 7);
    const delay = (idx * 0.25).toFixed(2);
    const headTag = idx === 0 ? `<text x="180" y="${y}" font-size="14" fill="${p.accent}">(HEAD -&gt; main)</text>` : '';
    const msgX = idx === 0 ? 324 : 180;
    rows += `<g class="rw" style="animation-delay:${delay}s">
      <circle cx="56" cy="${y - 5}" r="6" fill="${idx === 0 ? p.accent : p.accentSoft}" />
      <text x="82" y="${y}" font-size="14" fill="${p.accent}">${hash}</text>
      ${headTag}
      <text x="${msgX}" y="${y}" font-size="15" fill="${p.text}">${esc(item.message)}</text>
      <text x="${W - 36}" y="${y}" text-anchor="end" font-size="13" fill="${p.muted}">${esc(item.date)}</text>
    </g>`;
  });

  const body = `
    <text x="34" y="42" font-size="14" fill="${p.accent}">ABOUT // git log --graph --oneline</text>
    <line x1="56" y1="84" x2="56" y2="222" stroke="${p.border}" stroke-width="2.5" />
    ${rows}
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - About`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderStack(mode) {
  const p = PALETTES.orange[mode];
  const W = 1280;
  const H = 270;
  const textUsed = 'TECH STACK // 16 TOOLS' + config.stack.map((s) => s.name).join('');
  const fontCss = await fontFaceCss(textUsed);

  let tiles = '';
  config.stack.slice(0, 16).forEach((tool, idx) => {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = 34 + col * 153;
    const y = 66 + row * 94;
    const delay = (idx * 0.05).toFixed(2);
    const iconPath = getSimpleIconPath(tool.slug);
    tiles += `<g transform="translate(${x}, ${y})">
      <g class="tl" style="animation-delay:${delay}s">
        <rect width="138" height="80" rx="12" fill="${p.surface}" stroke="${p.border}" />
        <g transform="translate(57, 14)">
          <path d="${iconPath}" fill="${idx % 2 === 0 ? p.accent : PALETTES.green[mode].accent}" />
        </g>
        <text x="69" y="64" text-anchor="middle" font-size="13" fill="${p.text}">${esc(tool.name)}</text>
      </g>
    </g>`;
  });

  const body = `
    <text x="34" y="42" font-size="14" fill="${p.accent}">TECH STACK // 16 TOOLS</text>
    ${tiles}
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - Tech Stack`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderStats(mode) {
  const p = PALETTES.green[mode];
  const W = 630;
  const H = 310;
  const items = [
    { label: 'Commits', value: ghData.stats.commits },
    { label: 'PRs', value: ghData.stats.prs },
    { label: 'Issues', value: ghData.stats.issues },
    { label: 'Stars', value: ghData.stats.stars },
    { label: 'Repos', value: ghData.stats.repos },
  ];
  const textUsed = 'GITHUB STATS' + items.map((i) => i.label + i.value).join('');
  const fontCss = await fontFaceCss(textUsed);

  let bars = '';
  const maxLog = Math.max(...items.map((i) => Math.log10(i.value + 1)), 1);
  items.forEach((item, idx) => {
    const cx = 78 + idx * 116;
    const blocks = Math.max(1, Math.min(8, Math.round((Math.log10(item.value + 1) / maxLog) * 8)));
    for (let b = 0; b < 8; b += 1) {
      const by = 224 - b * 20;
      const filled = b < blocks;
      const color = filled ? p.squares[Math.min(4, 1 + Math.floor((b / 7) * 3.9))] : p.squares[0];
      const delay = (idx * 0.14 + b * 0.06).toFixed(2);
      bars += `<rect class="sq" style="animation-delay:${delay}s" x="${cx - 24}" y="${by}" width="48" height="15" rx="3.5" fill="${color}" />`;
    }
    const valY = 224 - blocks * 20 - 8;
    bars += `<text x="${cx}" y="${valY}" text-anchor="middle" font-size="14" fill="${p.text}">${item.value}</text>`;
    bars += `<text x="${cx}" y="268" text-anchor="middle" font-size="13" fill="${p.muted}">${item.label}</text>`;
  });

  const body = `
    <text x="30" y="40" font-size="14" fill="${p.accent}">GITHUB STATS</text>
    ${sampleBadge(p, W)}
    ${bars}
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - GitHub Stats`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderLanguages(mode) {
  const p = PALETTES.orange[mode];
  const W = 630;
  const H = 310;
  const langs = ghData.languages.slice(0, 5);
  const textUsed = 'TOP LANGUAGES' + langs.map((l) => l.name + l.percent + '%').join('');
  const fontCss = await fontFaceCss(textUsed);

  // Build 100 cells
  const cells = [];
  langs.forEach((l, li) => {
    const color = LANG_COLORS[l.name] || (li % 2 === 0 ? p.accent : PALETTES.green[mode].accent);
    for (let i = 0; i < l.percent && cells.length < 100; i += 1) {
      cells.push(color);
    }
  });
  while (cells.length < 100) cells.push(p.squares[0]);

  let grid = '';
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = 32 + c * 22;
    const y = 66 + r * 22;
    const delay = (i * 0.015).toFixed(2);
    grid += `<rect class="sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="17" height="17" rx="3.5" fill="${cells[i]}" />`;
  }

  let legend = '';
  langs.forEach((l, idx) => {
    const y = 92 + idx * 36;
    const color = LANG_COLORS[l.name] || p.accent;
    legend += `<rect x="284" y="${y - 12}" width="14" height="14" rx="3.5" fill="${color}" />
      <text x="308" y="${y}" font-size="14" fill="${p.text}">${esc(l.name)}</text>
      <text x="596" y="${y}" text-anchor="end" font-size="14" fill="${p.muted}">${l.percent}%</text>`;
  });

  const body = `
    <text x="30" y="40" font-size="14" fill="${p.accent}">TOP LANGUAGES</text>
    ${sampleBadge(p, W)}
    ${grid}
    ${legend}
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - Top Languages`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderStreak(mode) {
  const p = PALETTES.green[mode];
  const W = 1280;
  const H = 260;
  const s = ghData.streak;
  const textUsed = `CONTRIBUTION STREAKTotalCurrentLongest${s.total}${s.current}${s.longest}${s.longestStart}${s.longestEnd}days`;
  const fontCss = await fontFaceCss(textUsed);

  let graph = '';
  const weeks = (s.weeks || []).slice(-52);
  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  weeks.forEach((w, wi) => {
    (w.contributionDays || []).forEach((d, di) => {
      const x = 34 + wi * 17;
      const y = 74 + di * 17;
      const lvl = levelMap[d.contributionLevel] ?? 0;
      const inLongest =
        s.longestStart && s.longestEnd && d.date >= s.longestStart && d.date <= s.longestEnd && d.contributionCount > 0;
      const fill = inLongest ? PALETTES.orange[mode].accent : p.squares[lvl];
      const delay = (wi * 0.025 + di * 0.02).toFixed(2);
      graph += `<rect class="sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="13" height="13" rx="2.5" fill="${fill}" />`;
    });
  });

  const body = `
    <text x="34" y="42" font-size="14" fill="${p.accent}">CONTRIBUTION STREAK // 52 WEEKS</text>
    ${sampleBadge(p, W)}
    ${graph}
    <g transform="translate(946, 68)">
      <rect width="300" height="156" rx="12" fill="${p.surface}" stroke="${p.border}" />
      <text x="20" y="34" font-size="13" fill="${p.muted}">Total Contributions</text>
      <text x="280" y="34" text-anchor="end" font-size="16" fill="${p.text}">${s.total}</text>
      <text x="20" y="76" font-size="13" fill="${p.muted}">Current Streak</text>
      <text x="280" y="76" text-anchor="end" font-size="16" fill="${p.accent}">${s.current} days</text>
      <text x="20" y="118" font-size="13" fill="${p.muted}">Longest Streak</text>
      <text x="280" y="118" text-anchor="end" font-size="16" fill="${PALETTES.orange[mode].accent}">${s.longest} days</text>
      <text x="20" y="142" font-size="11" fill="${p.muted}">${esc(s.longestStart || '')} -> ${esc(s.longestEnd || '')}</text>
    </g>
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${config.displayName} - Contribution Streak`,
    palette: p,
    fontCss,
    body,
  });
}

async function renderProjectsHeading(mode) {
  const p = PALETTES.orange[mode];
  const W = 1280;
  const H = 64;
  const fontCss = await fontFaceCss('FEATURED PROJECTS // 4 BUILDS');
  return svgWrap({
    width: W,
    height: H,
    title: 'Featured Projects',
    palette: p,
    fontCss,
    body: `<text x="34" y="38" font-size="15" fill="${p.accent}">FEATURED PROJECTS // 4 BUILDS</text>`,
  });
}

async function renderProjectCard(project, idx, mode) {
  const theme = idx % 2 === 0 ? PALETTES.green[mode] : PALETTES.orange[mode];
  const W = 630;
  const H = 188;
  const textUsed = project.name + project.description + project.language + project.tags.join('');
  const fontCss = await fontFaceCss(textUsed);

  // Wrap description at ~58 chars
  const words = project.description.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 56) {
      lines.push(cur.trim());
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);

  let tagsSvg = '';
  let tx = 28;
  project.tags.slice(0, 3).forEach((tag) => {
    const tw = tag.length * 8 + 20;
    tagsSvg += `<rect x="${tx}" y="138" width="${tw}" height="24" rx="6" fill="${theme.surface}" stroke="${theme.border}" />
      <text x="${tx + tw / 2}" y="154" text-anchor="middle" font-size="11" fill="${theme.muted}">${esc(tag)}</text>`;
    tx += tw + 8;
  });

  const langColor = LANG_COLORS[project.language] || theme.accent;
  const body = `
    <g class="rw" style="animation-delay:${(idx * 0.15).toFixed(2)}s">
      <text x="28" y="44" font-size="20" fill="${theme.text}">${esc(project.name)}</text>
      <circle cx="520" cy="38" r="5" fill="${langColor}" />
      <text x="532" y="43" font-size="13" fill="${theme.muted}">${esc(project.language)}</text>
      <text x="28" y="82" font-size="14" fill="${theme.muted}">${esc(lines[0] || '')}</text>
      <text x="28" y="104" font-size="14" fill="${theme.muted}">${esc(lines[1] || '')}</text>
      ${tagsSvg}
    </g>
  `;

  return svgWrap({
    width: W,
    height: H,
    title: `${project.name} - ${project.language}`,
    palette: theme,
    fontCss,
    body,
  });
}

async function renderLinkCard(link, idx, mode) {
  const theme = idx % 2 === 0 ? PALETTES.green[mode] : PALETTES.orange[mode];
  const W = 295;
  const H = 82;
  const fontCss = await fontFaceCss(link.label);
  const iconPath = getSimpleIconPath(link.slug);

  const body = `
    <g class="tl" style="animation-delay:${(idx * 0.12).toFixed(2)}s">
      <g transform="translate(26, 29)">
        <path d="${iconPath}" fill="${theme.accent}" />
      </g>
      <text x="66" y="47" font-size="16" fill="${theme.text}">${esc(link.label)}</text>
    </g>
  `;

  return svgWrap({
    width: W,
    height: H,
    title: link.label,
    palette: theme,
    fontCss,
    body,
  });
}

async function renderFooter(mode) {
  const p = PALETTES.green[mode];
  const W = 1280;
  const H = 104;
  const fontCss = await fontFaceCss('git push origin main Everything up-to-date');

  let bar = '';
  for (let i = 0; i < 24; i += 1) {
    const delay = (i * 0.08).toFixed(2);
    const fill = i % 3 === 0 ? PALETTES.orange[mode].accent : p.accent;
    bar += `<rect class="sq" style="animation-delay:${delay}s" x="${340 + i * 24}" y="42" width="18" height="18" rx="3.5" fill="${fill}" />`;
  }

  const body = `
    <text x="34" y="57" font-size="15" fill="${p.text}">$ git push origin main</text>
    ${bar}
    <text x="${W - 34}" y="57" text-anchor="end" font-size="14" fill="${p.accent}">Everything up-to-date</text>
  `;

  return svgWrap({
    width: W,
    height: H,
    title: 'git push origin main - Everything up-to-date',
    palette: p,
    fontCss,
    body,
  });
}

function pic(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="./profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

async function main() {
  fs.mkdirSync(cardsDir, { recursive: true });
  const avatarBytes = await getAvatarGrid();

  const tasks = [
    ['header', renderHeader],
    ['about', renderAbout],
    ['stack', renderStack],
    ['stats', renderStats],
    ['languages', renderLanguages],
    ['streak', renderStreak],
    ['projects-heading', renderProjectsHeading],
    ['footer', renderFooter],
  ];

  for (const [name, fn] of tasks) {
    for (const mode of ['light', 'dark']) {
      const svg = name === 'header' ? await fn(mode, avatarBytes) : await fn(mode);
      fs.writeFileSync(path.join(cardsDir, `${name}-${mode}.svg`), svg);
    }
  }

  for (let i = 0; i < config.projects.length; i += 1) {
    for (const mode of ['light', 'dark']) {
      const svg = await renderProjectCard(config.projects[i], i, mode);
      fs.writeFileSync(path.join(cardsDir, `project-${i + 1}-${mode}.svg`), svg);
    }
  }

  for (let i = 0; i < config.links.length; i += 1) {
    for (const mode of ['light', 'dark']) {
      const svg = await renderLinkCard(config.links[i], i, mode);
      fs.writeFileSync(path.join(cardsDir, `link-${i + 1}-${mode}.svg`), svg);
    }
  }

  const readme = `<div align="center">

${pic('header', `${config.displayName} - Header`, '100%')}

${pic('about', `${config.displayName} - About`, '100%')}

${pic('stack', `${config.displayName} - Tech Stack`, '100%')}

${pic('stats', `${config.displayName} - GitHub Stats`, '49%')} ${pic('languages', `${config.displayName} - Top Languages`, '49%')}

${pic('streak', `${config.displayName} - Contribution Streak`, '100%')}

${pic('projects-heading', 'Featured Projects', '100%')}

<a href="${config.projects[0].url}">${pic('project-1', config.projects[0].name, '49%')}</a> <a href="${config.projects[1].url}">${pic('project-2', config.projects[1].name, '49%')}</a>

<a href="${config.projects[2].url}">${pic('project-3', config.projects[2].name, '49%')}</a> <a href="${config.projects[3].url}">${pic('project-4', config.projects[3].name, '49%')}</a>

<a href="${config.links[0].url}">${pic('link-1', config.links[0].label, '23%')}</a> <a href="${config.links[1].url}">${pic('link-2', config.links[1].label, '23%')}</a> <a href="${config.links[2].url}">${pic('link-3', config.links[2].label, '23%')}</a> <a href="${config.links[3].url}">${pic('link-4', config.links[3].label, '23%')}</a>

${pic('footer', 'git push origin main - Everything up-to-date', '100%')}

</div>
`;

  fs.writeFileSync(path.join(rootDir, 'README.md'), readme);

  // Local preview page for light & dark at GitHub README width (896px)
  const previewBlock = (mode) => `
    <div style="background:${mode === 'dark' ? '#0d1117' : '#ffffff'};padding:24px;border-radius:12px;margin-bottom:24px;">
      <h2 style="color:${mode === 'dark' ? '#fff' : '#111'};font-family:sans-serif;margin-top:0;">${mode.toUpperCase()} MODE</h2>
      <div style="max-width:896px;margin:auto;display:flex;flex-direction:column;gap:12px;">
        <img src="./cards/header-${mode}.svg" style="width:100%" />
        <img src="./cards/about-${mode}.svg" style="width:100%" />
        <img src="./cards/stack-${mode}.svg" style="width:100%" />
        <div style="display:flex;gap:12px;">
          <img src="./cards/stats-${mode}.svg" style="width:49.2%" />
          <img src="./cards/languages-${mode}.svg" style="width:49.2%" />
        </div>
        <img src="./cards/streak-${mode}.svg" style="width:100%" />
        <img src="./cards/projects-heading-${mode}.svg" style="width:100%" />
        <div style="display:flex;gap:12px;">
          <img src="./cards/project-1-${mode}.svg" style="width:49.2%" />
          <img src="./cards/project-2-${mode}.svg" style="width:49.2%" />
        </div>
        <div style="display:flex;gap:12px;">
          <img src="./cards/project-3-${mode}.svg" style="width:49.2%" />
          <img src="./cards/project-4-${mode}.svg" style="width:49.2%" />
        </div>
        <div style="display:flex;gap:12px;">
          <img src="./cards/link-1-${mode}.svg" style="width:24%" />
          <img src="./cards/link-2-${mode}.svg" style="width:24%" />
          <img src="./cards/link-3-${mode}.svg" style="width:24%" />
          <img src="./cards/link-4-${mode}.svg" style="width:24%" />
        </div>
        <img src="./cards/footer-${mode}.svg" style="width:100%" />
      </div>
    </div>`;

  fs.writeFileSync(
    path.join(rootDir, 'profile', 'preview.html'),
    `<!doctype html><html><body style="margin:24px;background:#1f2328;">${previewBlock('dark')}${previewBlock('light')}</body></html>`
  );

  console.log('Rendered all light & dark SVG cards, README.md, and profile/preview.html!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
