export const CELL = {desktop: 14, mobile: 8};
export const MOBILE_QUERY = "(max-width: 767.98px)";
export const DENSE = ["x", "=", "*", "#"];
export const LOGO_WIDTH = {desktop: 0.46, mobile: 0.85};
export const LOGO_COLUMNS = 85;
export const LOGO_SEED = 100000;
export const LOGO_SRC = "/textures/dd-logo.png";

export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function buildLogoGrid(logo) {
  const columns = LOGO_COLUMNS;
  if(!logo.complete || !logo.naturalWidth) return {columns, rows: 0, mask: new Float32Array(0)};
  const rows = Math.round(columns * logo.naturalHeight / logo.naturalWidth);
  const off = document.createElement("canvas");
  off.width = columns;
  off.height = rows;
  const ctx = off.getContext("2d");
  ctx.drawImage(logo, 0, 0, columns, rows);
  const data = ctx.getImageData(0, 0, columns, rows).data;
  const mask = new Float32Array(columns * rows);
  for(let i = 0; i < columns * rows; i += 1) mask[i] = data[i * 4 + 3] / 255;
  return {columns, rows, mask};
}

export function placeLogo(grid) {
  const share = window.matchMedia(MOBILE_QUERY).matches ? LOGO_WIDTH.mobile : LOGO_WIDTH.desktop;
  const width = window.innerWidth * share * Math.min(1, (window.innerHeight * 1.4) / window.innerWidth);
  const cell = width / grid.columns;
  return {
    x: (window.innerWidth - width) / 2,
    y: (window.innerHeight - grid.rows * cell) / 2,
    cell,
  };
}
