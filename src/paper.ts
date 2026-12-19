export const patterns = ["纯色", "波点", "简笔画", "格纹"];
const sketches = [
  "M2 12 Q1 7 7 7 L12 7 L15 3 L24 3 L27 7 L33 7 Q38 7 38 12 L38 29 Q38 33 33 33 L6 33 Q2 33 2 29 Z M27 20 A7 7 0 1 1 13 20 A7 7 0 1 1 27 20 M30 12 L33 12",
  "M20 35 C16 29 -4 17 5 7 Q12 1 20 12 Q27 0 35 7 C44 18 23 31 20 35Z",
  "M20 1 Q22 17 38 19 Q22 21 20 38 Q18 22 2 19 Q18 17 20 1 Z M32 1 L32 9 M28 5 L36 5",
  "M2 19 L38 3 L29 36 L16 25 L10 32 L10 22 Z M10 22 L38 3 L16 25",
  "M20 11 C24 -4 38 6 28 16 C45 15 39 32 26 26 C31 43 10 40 14 26 C0 36 -4 15 12 16 C2 4 17 -3 20 11 Z M24 20 A4 4 0 1 1 16 20 A4 4 0 1 1 24 20",
].map((path) => new Path2D(path));
export function decorate(
  ctx: CanvasRenderingContext2D,
  pattern: number,
  width: number,
  height: number,
  ink: string,
) {
  if (!pattern) return;
  ctx.save();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  if (pattern === 1) {
    ctx.globalAlpha = 0.27;
    ctx.beginPath();
    for (let row = 0; row * 36 < height; row++) {
      for (let across = 12 + (row % 2) * 19; across < width; across += 38) {
        ctx.moveTo(across + 7, row * 36 + 14);
        ctx.arc(across, row * 36 + 14, 7, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  } else if (pattern === 2) {
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const columns = Math.floor(width / 77);
    for (let row = 0; row * 74 < height; row++) {
      for (let col = 0; col < columns; col++) {
        ctx.save();
        ctx.translate(20 + (col * (width - 40)) / (columns - 1), 20 + row * 74);
        ctx.rotate((col + row) % 2 ? 0.2 : -0.25);
        ctx.scale(0.84, 0.84);
        ctx.translate(-20, -20);
        ctx.stroke(sketches[(col + row * 3) % sketches.length]);
        ctx.restore();
      }
    }
  } else if (pattern === 3) {
    ctx.globalAlpha = 0.14;
    for (let across = 0; across < width; across += 52)
      ctx.fillRect(across, 0, 26, height);
    for (let down = 0; down < height; down += 52)
      ctx.fillRect(0, down, width, 26);
  }
  ctx.restore();
}
