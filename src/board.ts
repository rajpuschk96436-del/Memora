import { stock, paper, shapes, aspects } from "./scene";
import { canvas, dimensions, type Piece } from "./art";
export type Pin = {
  id: string;
  work?: string;
  asset?: string;
  shape?: number;
  pattern?: number;
  tint?: number;
  note?: string;
  icon?: number;
  x: number;
  y: number;
  width: number;
  angle: number;
};
export type Board = {
  id: string;
  title: string;
  night: boolean;
  portrait: boolean;
  room?: boolean;
  sage?: boolean;
  pins: Pin[];
  music?: string;
  light: boolean;
};
export const size = (wall: Board) =>
  wall.room ? [1038, 496] : wall.portrait ? [900, 1280] : [1440, 900];
export const stickers = ["✿", "✦", "♡", "☾", "✈", "♫", "❄", "☀"];
export function ratio(pin: Pin, items: Piece[]) {
  if (pin.note) return shapes[pin.shape ?? 1] ?? 0.96;
  if (pin.asset?.startsWith("shot"))
    return aspects[Number(pin.asset.slice(4))] ?? 1;
  const sprite = stock.get(pin.asset || "");
  if (sprite) return sprite.height / sprite.width;
  const item = items.find((item) => item.id === pin.work);
  if (!item) return pin.note ? 0.83 : 1;
  const [wide, tall] = dimensions(item.kind);
  return tall / wide;
}
export function fit(pin: Pin, wall: Board, items: Piece[]) {
  const [wide, tall] = size(wall);
  const radians = (pin.angle * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians)),
    cos = Math.abs(Math.cos(radians)),
    aspect = ratio(pin, items);
  const horizontal = cos + aspect * sin,
    vertical = sin + aspect * cos;
  const width = Math.min(
    pin.width,
    (wide - 82) / horizontal,
    (tall - 82) / vertical,
  );
  const marginX = 38 + (width * horizontal) / 2,
    marginY = 38 + (width * vertical) / 2;
  return {
    ...pin,
    width,
    x: Math.max(marginX, Math.min(wide - marginX, pin.x)),
    y: Math.max(marginY, Math.min(tall - marginY, pin.y)),
  };
}
export function arrange(wall: Board, items: Piece[], mode = 0) {
  const [wide, tall] = size(wall);
  const photos = wall.pins.filter((pin) => pin.work);
  const date = (pin: Pin) =>
    items.find((item) => item.id === pin.work)?.date || "";
  if (mode === 2)
    photos.sort((first, last) => date(first).localeCompare(date(last)));
  const count = photos.length;
  const cols = Math.max(
    1,
    Math.min(count, Math.round(Math.sqrt((count * wide) / tall))),
  );
  const rows = Math.ceil(count / cols);
  const cellWidth = (wide - 105) / cols,
    cellHeight = (tall - 115) / rows;
  const sorted = photos.map((pin, index) => {
    const aspect = ratio(pin, items),
      row = Math.floor(index / cols);
    const cells = Math.min(cols, count - row * cols);
    const twist = [-7, 4, -3, 7, -5, 3, 6, -4];
    let x = wide / 2 + ((index % cols) - (cells - 1) / 2) * cellWidth;
    let y = 57 + (row + 0.5) * cellHeight;
    let width = Math.min(
      cellWidth * 0.91,
      (cellHeight * 0.91) / aspect,
      aspect < 1 ? 590 : 365,
    );
    if (mode === 0) {
      y += cellHeight * 0.06 * Math.sin(index * 5);
      width *= 1.02;
    }
    if (mode === 3) {
      const angle = ((index - 1) * Math.PI * 2) / Math.max(1, count - 1);
      x = wide / 2 + (index ? wide * 0.34 * Math.cos(angle) : 0);
      y = tall / 2 + (index ? tall * 0.34 * Math.sin(angle) : 0);
      width = index
        ? Math.min(width * 0.82, wide * 0.24, (tall * 0.27) / aspect)
        : Math.min(wide * 0.42, (tall * 0.51) / aspect);
    }
    return fit(
      {
        ...pin,
        x,
        y,
        width,
        angle: mode === 0 || mode === 3 ? twist[index % 8] : 0,
      },
      wall,
      items,
    );
  });
  if (mode === 3 && sorted.length) sorted.push(sorted.shift()!);
  return {
    ...wall,
    pins: [...sorted, ...wall.pins.filter((pin) => !pin.work)],
  };
}
export function background(wall: Board) {
  const [wide, tall] = size(wall);
  const surface = canvas(wide * 2, tall * 2);
  const ctx = surface.getContext("2d")!;
  ctx.scale(2, 2);
  let seed = 813;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  if (wall.room && stock.has("felt")) {
    ctx.fillStyle = "#604a3d";
    ctx.fillRect(0, 0, wide, tall);
    const tile = stock.get("felt")!;
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 4; col++) {
        ctx.save();
        ctx.translate((col + (col % 2)) * 298, (row + (row % 2)) * 420);
        ctx.scale(col % 2 ? -1 : 1, row % 2 ? -1 : 1);
        ctx.drawImage(tile, 0, 0);
        ctx.restore();
      }
    const shade = ctx.createLinearGradient(0, 0, wide, 200);
    shade.addColorStop(0, "#26130651");
    shade.addColorStop(0.4, "#502c1412");
    shade.addColorStop(1, "#28160c39");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, wide, tall);
    ctx.strokeStyle = "#21140890";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#1e130b";
    ctx.shadowBlur = 23;
    ctx.strokeRect(15, 14, wide - 30, tall - 28);
    return surface;
  }
  const frame = ctx.createLinearGradient(0, 0, wide, tall);
  frame.addColorStop(0, wall.night ? "#875b3a" : "#e7bb87");
  frame.addColorStop(0.53, wall.night ? "#513525" : "#b47e4c");
  frame.addColorStop(1, wall.night ? "#392118" : "#956239");
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, wide, tall);
  for (let step = 0; step < 450; step++) {
    const horizontal = step % 2;
    ctx.save();
    if (horizontal) {
      ctx.translate(wide, 0);
      ctx.rotate(Math.PI / 2);
    }
    const offset =
      random() * 27 + (random() > 0.5 ? 0 : (horizontal ? wide : tall) - 27);
    const length = horizontal ? tall : wide;
    ctx.strokeStyle = random() > 0.4 ? "#5a2f132a" : "#ffddad40";
    ctx.lineWidth = random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, offset);
    ctx.bezierCurveTo(
      length * 0.3,
      offset + random() * 6,
      length * 0.72,
      offset - 3,
      length,
      offset,
    );
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = wall.night ? "#423d39" : "#bdab90";
  ctx.fillRect(25, 25, wide - 50, tall - 50);
  const tile = canvas(640, 640),
    fibers = tile.getContext("2d")!;
  for (let index = 0; index < 115000; index++) {
    const x = random() * 640,
      y = random() * 640;
    fibers.strokeStyle = random() > 0.5 ? "#fff7df38" : "#20160e30";
    fibers.lineWidth = 0.5 + random() * 1.6;
    fibers.beginPath();
    fibers.moveTo(x, y);
    fibers.quadraticCurveTo(
      x + random() * 6 - 3,
      y + random() * 6 - 3,
      x + random() * 13 - 6,
      y + random() * 13 - 6,
    );
    fibers.stroke();
  }
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.fillRect(50, 50, wide * 2 - 100, tall * 2 - 100);
  ctx.scale(2, 2);
  ctx.save();
  ctx.shadowColor = "#1d0f09ac";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
  ctx.strokeStyle = "#603d24";
  ctx.lineWidth = 3;
  ctx.strokeRect(25, 25, wide - 50, tall - 50);
  ctx.restore();
  ctx.strokeStyle = "#fff8de60";
  ctx.strokeRect(2, 2, wide - 4, tall - 4);
  if (wall.light) {
    const light = ctx.createRadialGradient(
      wide * 0.19,
      0,
      0,
      wide * 0.19,
      0,
      wide * 0.92,
    );
    light.addColorStop(0, wall.night ? "#ffc16b66" : "#fff2cc66");
    light.addColorStop(1, wall.night ? "#080f2280" : "#42200b29");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, wide, tall);
    ctx.filter = "blur(16px)";
    ctx.fillStyle = "#21150818";
    ctx.transform(1, 0, -0.44, 1, 0, 0);
    for (let pos = 0; pos < wide * 2; pos += wide * 0.32)
      ctx.fillRect(pos, -50, 44, tall + 100);
  }
  return surface;
}
export function render(
  surface: HTMLCanvasElement,
  base: HTMLCanvasElement,
  board: Board,
  items: Piece[],
  images: Map<string, HTMLCanvasElement>,
  selected = "",
  scale = 1,
) {
  const [wide, tall] = size(board);
  if (surface.width !== wide * scale || surface.height !== tall * scale) {
    surface.width = wide * scale;
    surface.height = tall * scale;
  }
  const ctx = surface.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.drawImage(base, 0, 0, wide, tall);
  for (const pin of board.pins) {
    const width = pin.width,
      height = width * ratio(pin, items);
    ctx.save();
    ctx.translate(pin.x, pin.y);
    ctx.rotate((pin.angle * Math.PI) / 180);
    ctx.translate(-width / 2, -height / 2);
    ctx.shadowColor = board.night ? "#100b09c9" : "#1f110a75";
    ctx.shadowBlur = 11 * scale;
    ctx.shadowOffsetX = (board.night ? -5 : 3) * scale;
    ctx.shadowOffsetY = 7 * scale;
    const photo = pin.asset ? stock.get(pin.asset) : images.get(pin.work || "");
    if (photo) ctx.drawImage(photo, 0, 0, width, height);
    else if (pin.note) paper(ctx, pin, width, height);
    else if (pin.icon !== undefined) {
      ctx.font = "bold " + width * 0.8 + "px Georgia,serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#fffae6";
      ctx.lineWidth = width * 0.07;
      ctx.lineJoin = "round";
      ctx.strokeText(stickers[pin.icon], width / 2, height / 2);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = ["#d67858", "#dc9433", "#ae4b42", "#537499", "#467c76"][
        pin.icon % 5
      ];
      ctx.fillText(stickers[pin.icon], width / 2, height / 2);
    } else {
      ctx.fillStyle = pin.note ? "#ffe59f" : "#efe4d2";
      ctx.fillRect(0, 0, width, height);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#49372a";
      ctx.font = width * 0.085 + 'px "Kaiti SC", Georgia,serif';
      const chars = Array.from(pin.note || "…");
      for (let row = 0; row < 6 && chars.length; row++)
        ctx.fillText(
          chars.splice(0, 10).join(""),
          width * 0.09,
          width * (0.2 + row * 0.106),
          width * 0.82,
        );
    }
    ctx.shadowColor = "transparent";
    if (
      pin.icon === undefined &&
      !pin.asset?.startsWith("st") &&
      pin.asset !== "shot1"
    ) {
      const radius = board.room
        ? Math.min(10, width * 0.115)
        : Math.min(13, width * 0.046);
      ctx.translate(width / 2, radius * 0.12);
      const cap = ctx.createRadialGradient(
        -radius * 0.35,
        -radius * 0.38,
        1,
        0,
        0,
        radius,
      );
      const mint = pin.asset && pin.asset !== "shot0";
      cap.addColorStop(0, mint ? "#e2ebe4" : "#fff0c2");
      cap.addColorStop(0.6, mint ? "#adbdb4" : "#dbc597");
      cap.addColorStop(1, mint ? "#819087" : "#a88b5c");
      ctx.fillStyle = cap;
      ctx.shadowColor = "#23120799";
      ctx.shadowBlur = radius * 0.55 * scale;
      ctx.shadowOffsetY = radius * 0.45 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(-width / 2, -radius * 0.12);
    }
    if (pin.asset === "shot1" || pin.asset === "st47") {
      ctx.fillStyle = "#cfd8caa8";
      ctx.fillRect(width * 0.32, -9, width * 0.36, 19);
    }
    if (selected === pin.id) {
      ctx.strokeStyle = "white";
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 6]);
      ctx.strokeRect(-6, -6, width + 12, height + 12);
    }
    ctx.restore();
  }
  if (board.room && board.night) {
    ctx.save();
    const lamp = ctx.createRadialGradient(
      wide * 0.97,
      tall * 0.38,
      12,
      wide * 0.97,
      tall * 0.38,
      wide * 0.95,
    );
    lamp.addColorStop(0, "#ffda96");
    lamp.addColorStop(0.34, "#ce9d6c");
    lamp.addColorStop(0.72, "#786257");
    lamp.addColorStop(1, "#605965");
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = board.light ? lamp : "#736465";
    ctx.fillRect(0, 0, wide, tall);
    ctx.restore();
  }
}
