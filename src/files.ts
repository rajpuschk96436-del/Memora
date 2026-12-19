import { decorate } from "./paper";
import { t } from "./locale";
import JSZip from "jszip";
import type { Board } from "./board";
import {
  boards,
  tracks,
  type Piece,
  blobOf,
  canvas,
  dimensions,
  paint,
  source,
  tone,
  photos,
  works,
  transaction,
} from "./art";
export type Options = {
  style: string;
  uniform: boolean;
  size: number;
  ratio: number;
  format: string;
};
export function download(file: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
export async function draw(
  surface: HTMLCanvasElement,
  item: Piece,
  width: number,
  file?: Blob,
  options?: Options,
  thumbnail = false,
) {
  const bitmap = await source(item.photo, file);
  try {
    const [wide, tall] = dimensions(item.kind);
    surface.width = width;
    surface.height = thumbnail
      ? width
      : Math.round(width * (options ? options.ratio : tall / wide));
    const ctx = surface.getContext("2d")!;
    if (thumbnail) {
      const side = Math.min(bitmap.width, bitmap.height);
      ctx.drawImage(
        bitmap,
        (bitmap.width - side) / 2,
        (bitmap.height - side) / 2,
        side,
        side,
        0,
        0,
        width,
        width,
      );
      return;
    }
    let scale = width / wide;
    if (options) {
      ctx.fillStyle =
        options.style === "奶油风"
          ? tone(item.color, options.uniform)
          : "#faf3e7";
      ctx.fillRect(0, 0, width, surface.height);
      ctx.save();
      ctx.scale(width / 900, width / 900);
      decorate(
        ctx,
        item.pattern ?? 0,
        900,
        900 * options.ratio,
        options.style === "奶油风" ? "#fffaf0" : "#855f47",
      );
      ctx.restore();
      scale = (Math.min(scale, surface.height / tall) * options.size) / 100;
      ctx.translate(
        (width - wide * scale) / 2,
        (surface.height - tall * scale) / 2,
      );
      ctx.shadowBlur = width * 0.024;
      ctx.shadowOffsetY = width * 0.014;
      ctx.shadowColor = "#29150b40";
    }
    ctx.scale(scale, scale);
    paint(ctx, item, bitmap, options?.style, options?.uniform);
  } finally {
    bitmap.close();
  }
}
export async function output(
  items: Piece[],
  mode: string,
  options: Options,
  files: Map<string, Blob>,
  progress: (message: string) => void,
) {
  const grid = mode === "整图" || mode === "切片";
  const archive = new JSZip();
  const full = mode === "整图" ? canvas(3240, 3240 * options.ratio) : null;
  const tile = canvas(1, 1);
  for (const [index, item] of items.entries()) {
    progress(t("正在生成") + " " + (index + 1) + " / " + items.length);
    const raw = mode === "原尺寸";
    await draw(
      tile,
      item,
      grid ? 1080 : raw ? dimensions(item.kind)[0] * 2.4 : 2160,
      files.get(item.photo),
      raw ? undefined : options,
    );
    if (full)
      full
        .getContext("2d")!
        .drawImage(
          tile,
          (index % 3) * 1080,
          Math.floor(index / 3) * tile.height,
        );
    else {
      const file = await blobOf(tile, raw ? "png" : options.format);
      const name =
        "Memora-" +
        String(index + 1).padStart(2, "0") +
        "." +
        (raw ? "png" : options.format);
      if (items.length === 1) return download(file, name);
      archive.file(name, file);
    }
  }
  if (full)
    download(
      await blobOf(full, options.format),
      "Memora-grid." + options.format,
    );
  else download(await archive.generateAsync({ type: "blob" }), "Memora.zip");
}
export async function backup() {
  const archive = new JSZip();
  archive.file("memora.json", JSON.stringify(await works.toArray()));
  archive.file("walls.json", JSON.stringify(await boards.toArray()));
  for (const track of await tracks.toArray())
    archive.file("music/" + track.id, track.blob);
  for (const record of await photos.toArray())
    archive.file(record.id, record.blob);
  download(await archive.generateAsync({ type: "blob" }), "Memora-backup.zip");
}
export async function restore(file: File) {
  const archive = await JSZip.loadAsync(file);
  const items: Piece[] = JSON.parse(
    await archive.file("memora.json")!.async("string"),
  );
  const records: { id: string; blob: Blob }[] = [];
  const walls: Board[] = JSON.parse(
    (await archive.file("walls.json")?.async("string")) ?? "[]",
  );
  const music: { id: string; blob: Blob }[] = [];
  for (const wall of walls) {
    if (
      typeof wall.title !== "string" ||
      typeof wall.id !== "string" ||
      !Array.isArray(wall.pins) ||
      wall.pins.some(
        (pin) =>
          typeof pin.id !== "string" ||
          ![pin.x, pin.y, pin.angle, pin.width].every(Number.isFinite) ||
          pin.width <= 0 ||
          pin.width > 1440 ||
          typeof (pin.note ?? "") !== "string" ||
          typeof (pin.work ?? "") !== "string",
      )
    )
      throw Error("Invalid wall");
    const track = archive.file("music/" + wall.id);
    if (track) music.push({ id: wall.id, blob: await track.async("blob") });
  }
  for (const item of items) {
    if (
      !Number.isInteger(item.kind) ||
      item.kind < 0 ||
      item.kind > 4 ||
      ![
        item.id,
        item.photo,
        item.date,
        item.note,
        item.city,
        item.album,
        item.color,
      ].every((value) => typeof value === "string") ||
      ![item.zoom, item.left, item.top, item.created].every(Number.isFinite)
    )
      throw Error("备份内容无效");
    if (item.photo.startsWith("sample")) continue;
    const blob = await archive.file(item.photo)!.async("blob");
    const test = await createImageBitmap(blob);
    test.close();
    records.push({ id: item.photo, blob });
  }
  await transaction(async () => {
    await photos.bulkPut(records);
    await works.bulkPut(items);
    await boards.bulkPut(walls);
    await tracks.bulkDelete(walls.map((wall) => wall.id));
    await tracks.bulkPut(music);
  });
}
