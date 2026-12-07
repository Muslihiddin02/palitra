// Палитра — генератор цветовых палитр

const COUNT = 5;

const paletteEl = document.getElementById('palette');
const template = document.getElementById('swatch-template');
const toastEl = document.getElementById('toast');

// Состояние приложения: пять цветов, каждый можно закрепить
let colors = [];

// ---------- Работа с цветом ----------

const random = (min, max) => Math.random() * (max - min) + min;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// HSL (оттенок, насыщенность, яркость) → HEX, например "#e63946"
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, '0');
  };
  return '#' + channel(0) + channel(8) + channel(4);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Какой текст лучше читается на этом фоне: тёмный или белый?
function textColorFor(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.179 ? '#1d1d1f' : '#ffffff';
}

// Схемы гармонии: на сколько градусов сдвинуть оттенок каждого цвета
const SCHEMES = [
  [0, 25, 50, -25, -50], // соседние оттенки
  [0, 0, 180, 180, 15], // противоположные
  [0, 120, 240, 0, 120], // треугольник
  [0, 150, 210, 0, 30], // расщеплённая
  [0, 0, 0, 0, 0], // один оттенок
];

function generatePalette() {
  const scheme = SCHEMES[Math.floor(Math.random() * SCHEMES.length)];
  const baseHue = random(0, 360);
  const baseSaturation = random(45, 85);

  return scheme.map((shift, i) => {
    const h = (baseHue + shift + random(-8, 8) + 360) % 360;
    const s = clamp(baseSaturation + random(-20, 15), 20, 95);
    const l = clamp(18 + i * 16 + random(-6, 6), 10, 92); // от тёмного к светлому
    return hslToHex(h, s, l);
  });
}

// ---------- Ссылка на палитру ----------
// Цвета хранятся в адресе: palitra.netlify.app/#264653-2a9d8f-e9c46a-f4a261-e76f51

function readHash() {
  const parts = location.hash.slice(1).split('-');
  const valid = parts.length === COUNT && parts.every((p) => /^[0-9a-f]{6}$/i.test(p));
  return valid ? parts.map((p) => '#' + p.toLowerCase()) : null;
}

function writeHash() {
  const hash = colors.map((c) => c.hex.slice(1)).join('-');
  history.replaceState(null, '', '#' + hash);
}

// ---------- Интерфейс ----------

const swatches = Array.from({ length: COUNT }, (_, i) => {
  const el = template.content.firstElementChild.cloneNode(true);
  el.querySelector('.hex').addEventListener('click', () => copy(colors[i].hex));
  el.querySelector('.lock').addEventListener('click', () => toggleLock(i));
  paletteEl.append(el);
  return el;
});

function render() {
  colors.forEach((color, i) => {
    const el = swatches[i];
    const [r, g, b] = hexToRgb(color.hex);

    el.style.setProperty('--color', color.hex);
    el.style.setProperty('--text', textColorFor(color.hex));

    const hexButton = el.querySelector('.hex');
    hexButton.textContent = color.hex.slice(1);
    hexButton.setAttribute('aria-label', `Скопировать цвет ${color.hex}`);

    el.querySelector('.rgb').textContent = `rgb(${r}, ${g}, ${b})`;

    const lock = el.querySelector('.lock');
    lock.setAttribute('aria-pressed', color.locked);
    lock.title = color.locked ? 'Открепить цвет' : 'Закрепить цвет';
  });
  writeHash();
}

function generate() {
  const fresh = generatePalette();
  colors = colors.map((color, i) => (color.locked ? color : { hex: fresh[i], locked: false }));
  render();
}

function toggleLock(i) {
  colors[i].locked = !colors[i].locked;
  render();
}

let toastTimer;
function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
}

async function copy(text, message = `Скопировано: ${text}`) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast('Не получилось скопировать');
  }
}

// ---------- События ----------

document.getElementById('generate').addEventListener('click', generate);
document.getElementById('share').addEventListener('click', () => {
  copy(location.href, 'Ссылка на палитру скопирована');
});

document.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault(); // чтобы страница не прокручивалась
    generate();
  }
});

window.addEventListener('hashchange', () => {
  const fromHash = readHash();
  if (fromHash) {
    colors = fromHash.map((hex) => ({ hex, locked: false }));
    render();
  }
});

// ---------- Старт ----------

colors = (readHash() ?? generatePalette()).map((hex) => ({ hex, locked: false }));
render();
