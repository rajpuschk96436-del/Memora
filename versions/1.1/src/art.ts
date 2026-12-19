import { t } from "./locale";

import Dexie from "dexie";
import exifr from "exifr";
import sample from "../samples.jpg";
import fuji from "../fuji.jpg";
import kyoto from "../kyoto.jpg";
export const types = [
  "横版票根",
  "竖版票根",
  "复古票根",
  "经典拍立得",
  "彩色拍立得",
];
export type Piece = {
  id: string;
  photo: string;
  date: string;
  city: string;
  note: string;
  album: string;
  color: string;
  kind: number;
  pattern?: number;
  film: boolean;
  zoom: number;
  left: number;
  top: number;
  created: number;
};
const database = new Dexie("Memora");
database.version(1).stores({ photos: "id", works: "id" });
database.version(2).stores({ boards: "id", tracks: "id" });
export const boards = database.table<import("./board").Board>("boards");
export const tracks = database.table<{ id: string; blob: Blob }>("tracks");
export const photos = database.table<{ id: string; blob: Blob }>("photos");
export const works = database.table<Piece>("works");
export const transaction = (action: () => Promise<void>) =>
  database.transaction("rw", photos, works, boards, tracks, action);
export function canvas(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface;
}
export function blobOf(surface: HTMLCanvasElement, type = "png") {
  return new Promise<Blob>((resolve, reject) =>
    surface.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error("图片生成失败，请降低尺寸")),
      type === "png" ? "image/png" : "image/jpeg",
      0.96,
    ),
  );
}
const sheet = new Image();
sheet.src = sample;
export const samples = [
  "FUJI",
  "KYOTO",
  "SHANGHAI",
  "Zermatt",
  "Sunset",
  "Kamakura",
  "Daisies",
  "California",
  "Sunday",
].map((city, index) => ({
  city,
  id: "sample" + index,
  photo: ["sample-fuji", "sample-kyoto"][index] ?? "sample" + index,
  album: t(index > 5 ? "日常" : "旅行"),
  date: [
    "2025-03-20",
    "2025-11-25",
    "2026-03-28",
    "2025-08-21",
    "2025-08-12",
    "2025-07-05",
    "2025-05-02",
    "2025-04-16",
    "2025-02-12",
  ][index],
  color: [
    "#446d97",
    "#923d27",
    "#718896",
    "#d6dbac",
    "#edb796",
    "#7faead",
    "#cbdaef",
    "#d59a74",
    "#ecd2ab",
  ][index],
  note: t(
    [
      "富士山的晨曦",
      "清水寺的秋夜",
      "外滩夜色",
      "Mountain air",
      "Golden hour",
      "海边的列车",
      "In bloom",
      "On the road",
      "Lazy Sunday",
    ][index],
  ),
  kind: [0, 2, 0, 4, 3, 4, 3, 4, 3][index],
  film: false,
  zoom: 1,
  left: 50,
  top: [16, 12][index] ?? 50,
  created: 0,
}));
export async function source(id: string, local?: Blob) {
  if (id === "sample-fuji" || id === "sample-kyoto") {
    const photo = new Image();
    photo.src = id === "sample-fuji" ? fuji : kyoto;
    await photo.decode();
    return createImageBitmap(photo);
  }
  if (id.startsWith("sample")) {
    await sheet.decode();
    const index = Number(id.slice(6));
    return createImageBitmap(
      sheet,
      (index % 3) * 418 + 3,
      Math.floor(index / 3) * 418 + 3,
      411,
      411,
    );
  }
  const file = local ?? (await photos.get(id))?.blob;
  if (!file) throw Error("找不到原图");
  return createImageBitmap(file);
}
function dominant(bitmap: ImageBitmap) {
  const ctx = canvas(48, 48).getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, 48, 48);
  const pixels = ctx.getImageData(0, 0, 48, 48).data;
  const groups = new Map<number, number[]>();
  for (let pos = 0; pos < pixels.length; pos += 4) {
    const [red, green, blue, alpha] = pixels.slice(pos, pos + 4);
    const max = Math.max(red, green, blue),
      min = Math.min(red, green, blue);
    if (alpha < 120 || max + min < 80 || max + min > 450) continue;
    const key = (red >> 5) * 64 + (green >> 5) * 8 + (blue >> 5);
    const group = groups.get(key) ?? [0, 0, 0, 0, 0];
    group[0] += 1 + (max - min) / 50;
    group[1] += red;
    group[2] += green;
    group[3] += blue;
    group[4]++;
    groups.set(key, group);
  }
  const best = [...groups.values()].sort(
    (first, second) => second[0] - first[0],
  )[0];
  return best
    ? "#" +
        best
          .slice(1, 4)
          .map((channel) =>
            Math.round(32 + (0.74 * channel) / best[4]).toString(16),
          )
          .join("")
    : "#ab9584";
}
export async function importPhoto(file: File, kind: number): Promise<Piece> {
  const meta = await exifr.parse(file, ["DateTimeOriginal"]).catch(() => null);
  const date =
    meta?.DateTimeOriginal instanceof Date
      ? meta.DateTimeOriginal
      : new Date(file.lastModified);
  const bitmap = await createImageBitmap(file);
  const color = dominant(bitmap);
  bitmap.close();
  const id = crypto.randomUUID();
  return {
    id,
    photo: id,
    city: "",
    note: "",
    album: t("旅行"),
    kind,
    color,
    date: date.toLocaleDateString("sv-SE"),
    left: 50,
    top: 50,
    zoom: 1,
    film: false,
    created: Date.now(),
  };
}
export function dimensions(kind: number) {
  return kind === 1 ? [750, 1000] : kind >= 3 ? [750, 900] : [1000, 400];
}
function ink(color: string) {
  const [red, green, blue] = [1, 3, 5].map(
    (index) => (parseInt(color.slice(index, index + 2), 16) / 255) ** 2.2,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.18
    ? "#2f251f"
    : "#fffaee";
}
export function tone(color: string, uniform: boolean) {
  if (!uniform) return color;
  const [red, green, blue] = [1, 3, 5].map((index) =>
    parseInt(color.slice(index, index + 2), 16),
  );
  return (
    "hsl(" +
    (Math.atan2(Math.sqrt(3) * (green - blue), 2 * red - green - blue) * 180) /
      Math.PI +
    " 38% 54%)"
  );
}
const texture = canvas(160, 160);
const grain = texture.getContext("2d")!;
let seed = 123;
for (let index = 0; index < 9000; index++) {
  seed = (seed * 16807) % 2147483647;
  grain.fillStyle = index % 2 ? "#ffffff24" : "#311a1124";
  grain.fillRect(seed % 160, Math.floor(seed / 160) % 160, 1, 1);
}
export function paint(
  ctx: CanvasRenderingContext2D,
  item: Piece,
  image: ImageBitmap,
  style = "原样",
  uniform = false,
) {
  const { kind, city, note, film, zoom, left, top, color } = item;
  const [width, height] = dimensions(kind);
  const horizontal = width > height,
    polaroid = kind >= 3;
  const cream =
    style === "奶油风" || (style === "原样" && [2, 3].includes(kind));
  const paper = cream ? "#fff4dd" : tone(color, uniform);
  const text = cream ? "#382c21" : uniform ? "#241b13" : ink(color);
  const date = item.date.replaceAll("-", " . ");
  const number = String(
    [...item.id].reduce(
      (sum, char) => (sum * 31 + char.charCodeAt(0)) % 900000,
      0,
    ) + 100000,
  );
  ctx.save();
  const outline = new Path2D();
  outline.roundRect(0, 0, width, height, polaroid ? 7 : 26);
  if (horizontal) {
    for (const edge of [0, height]) {
      outline.moveTo(720, edge);
      outline.arc(700, edge, 20, 0, Math.PI * 2);
    }
    if (kind === 2)
      for (const edge of [0, width])
        for (let line = 35; line < 389; line += 30) {
          outline.moveTo(edge + 8, line);
          outline.arc(edge, line, 8, 0, Math.PI * 2);
        }
  }
  ctx.clip(new Path2D("M0 0H" + width + "V" + height + "H0Z"));
  ctx.fillStyle = paper;
  ctx.fill(outline, "evenodd");
  ctx.shadowColor = "transparent";
  ctx.clip(outline, "evenodd");
  const pad = polaroid ? 39 : kind === 2 ? 26 : 0;
  const frameWidth = (horizontal ? 700 : width) - pad * 2,
    frameHeight = polaroid ? 672 : horizontal ? 400 - 2 * pad : 730 - pad;
  const scale =
    Math.max(frameWidth / image.width, frameHeight / image.height) * zoom;
  const wide = scale * image.width,
    tall = scale * image.height;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, frameWidth, frameHeight, pad ? 8 : 0);
  ctx.clip();
  ctx.drawImage(
    image,
    pad + ((frameWidth - wide) * left) / 100,
    pad + ((frameHeight - tall) * top) / 100,
    wide,
    tall,
  );
  if (film) {
    ctx.fillStyle = "#ffad4c30";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#ac8c7922";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
  function label(
    value: string,
    xPos: number,
    yPos: number,
    size: number,
    limit: number,
    font = "monospace",
    weight = "normal",
  ) {
    ctx.font = weight + " " + size + "px " + font;
    if (ctx.measureText(value).width > limit)
      ctx.font =
        weight +
        " " +
        Math.max(size * 0.55, (size * limit) / ctx.measureText(value).width) +
        "px " +
        font;
    ctx.fillText(value, xPos, yPos, limit);
  }
  ctx.fillStyle = text;
  if (polaroid) {
    ctx.textAlign = "center";
    label(
      note || city || "Memora",
      375,
      799,
      54,
      660,
      '"Bradley Hand","Kaiti SC",cursive',
    );
    label(
      [city && note ? city : "", date].filter(Boolean).join("   /   "),
      375,
      855,
      25,
      660,
    );
  } else {
    if (horizontal) {
      ctx.strokeStyle = text;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.moveTo(700, 22);
      ctx.lineTo(700, 378);
      ctx.stroke();
      ctx.globalAlpha = 1;
      label("TRAVEL  MEMORY", 732, 52, 19, 234);
      label(city.toUpperCase() || "MEMORA", 730, 130, 59, 238, "Arial", "bold");
      label(date, 732, 178, 25, 236);
      label("NO. " + number, 732, 354, 24, 230);
      for (let index = 0; index < 57; index++) {
        ctx.fillRect(
          733 + index * 4,
          252,
          1 + ((index * 17 + Number(number[index % 6])) % 3),
          60,
        );
      }
      if (note) {
        ctx.font = "23px sans-serif";
        const size = Math.min(550, ctx.measureText(note).width + 42);
        ctx.fillStyle = "#191411a8";
        ctx.beginPath();
        ctx.roundRect(44, 308, size, 52, 26);
        ctx.fill();
        ctx.fillStyle = "white";
        label(note, 65, 343, 23, size - 42, "sans-serif");
      }
    } else {
      label("TRAVEL MEMORY     /     NO. " + number, 39, 792, 23, 670);
      label(city || "MEMORA", 37, 885, 70, 665, "Arial", "bold");
      label(date + "    " + note, 40, 951, 30, 671);
    }
  }
  ctx.fillStyle = ctx.createPattern(texture, "repeat")!;
  ctx.globalAlpha = film ? 0.85 : 0.22;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
