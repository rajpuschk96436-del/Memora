import { canvas, source, samples } from "./art";
import type { Pin } from "./board";
const urls = import.meta.glob("./room/*.jpg", {
  eager: true,
  import: "default",
}) as Record<string, string>;
export const roomURL = urls["./room/room.jpg"] || "";
export const photos = [
  "落日",
  "暮色钟楼",
  "星夜",
  "海湾小镇",
  "积云",
  "海风与芒草",
  "海边列车",
];
export const labels =
  "远方来信 条纹蝴蝶结 露营徽章 公路旅行车 金杏 留声机 蓝绣球 蕨叶标本 红樱桃 向日葵 干花标本 蓝调剪报 薄荷露营车 星星火漆 黄昏公路 旧皮箱 风帆邮票 山林地图 电影票根 三角彩旗 胶片相机 靛蓝心形 湖景邮票 旅馆霓虹牌 柠檬相机 车站挂钟 随身听 旅馆钥匙牌 粉色秋英 飞行吊牌 旧乐谱 蓝闪蝶 四叶草 复古汽水 橙色帝王蝶 木路标 海盐格纹胶带 森林手记 灯塔邮票 雏菊邮票 牛皮纸胶带 云朵剪影 尤加利叶 红格蝴蝶结 蜂蜜行李箱 花笺 叶笺 旅行纪念".split(
    " ",
  );
export const palette = ["#996f4b", "#6984aa", "#82997b", "#bb6052", "#e2a546"];
export const colors = [
  "#f7edc9",
  "#dcebe1",
  "#ede2f1",
  "#f8ddd8",
  "#d9e7f3",
  "#faf7ed",
];
export const shapes = [0.96, 0.96, 0.96, 0.57, 1.45];
export const stock = new Map<string, HTMLCanvasElement>();
function previousOpening(): Pin[] {
  return [
    [45, 93, 228, 101, -3],
    [4, 196, 104, 104, 0],
    [3, 111, 120, 131, -2],
    [5, 152, 419, 144, 0],
    [6, 84, 375, 110, -3],
    [1, 915, 85, 116, 0],
    [47, 870, 189, 63, 2],
    [0, 959, 194, 103, 5],
    [2, 957, 385, 73, 0],
    [46, 890, 321, 78, 10],
  ].map(([index, x, y, width, angle]) => ({
    id: crypto.randomUUID(),
    asset: index > 6 ? "st" + index : "shot" + index,
    x,
    y,
    width,
    angle,
  }));
}
export function untouched(pins: Pin[]) {
  const previous = previousOpening();
  return (
    pins.length === previous.length &&
    pins.every((pin, index) => {
      const original = previous[index];
      return (
        pin.asset === original.asset &&
        pin.x === original.x &&
        pin.y === original.y &&
        pin.width === original.width &&
        pin.angle === original.angle
      );
    })
  );
}
export function opening(): Pin[] {
  return [
    ...previousOpening(),
    {
      id: crypto.randomUUID(),
      work: "sample0",
      x: 407,
      y: 160,
      width: 225,
      angle: -4,
    },
    {
      id: crypto.randomUUID(),
      work: "sample3",
      x: 655,
      y: 312,
      width: 127,
      angle: 5,
    },
  ];
}
export const aspects = [1.05, 0.82, 1.04, 1.13, 0.75, 0.625, 0.95];
const clip = (
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) => {
  const target = canvas(width, height);
  target
    .getContext("2d")!
    .drawImage(img, x, y, width, height, 0, 0, width, height);
  return target;
};
function transparent(image: HTMLCanvasElement) {
  const ctx = image.getContext("2d")!,
    width = image.width,
    height = image.height;
  const pixels = ctx.getImageData(0, 0, width, height),
    data = pixels.data;
  const queue: number[] = [];
  function visit(pos: number) {
    if (pos < 0 || pos >= width * height || !data[pos * 4 + 3]) return;
    const [red, green, blue] = data.subarray(pos * 4, pos * 4 + 3);
    if (
      red < 210 ||
      green < 212 ||
      blue < 200 ||
      Math.abs(red - green) > 12 ||
      Math.abs(blue - red) > 20
    )
      return;
    data[pos * 4 + 3] = 0;
    queue.push(pos);
  }
  for (let row = 0; row < height; row++) {
    visit(row * width);
    visit((row + 1) * width - 1);
  }
  for (let col = 0; col < width; col++) {
    visit(col);
    visit((height - 1) * width + col);
  }
  for (const pos of queue) {
    visit(pos - 1);
    visit(pos + 1);
    visit(pos - width);
    visit(pos + width);
  }
  ctx.putImageData(pixels, 0, 0);
}
function illustrated(index: number) {
  const image = canvas(210, 210),
    ctx = image.getContext("2d")!;
  const color = palette[index % 5];
  ctx.translate(105, 105);
  ctx.rotate(-0.13);
  ctx.fillStyle = "#f8eacb";
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-80, -86, 160, 172, 12);
  ctx.fill();
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  if (index === 31 || index === 34) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(75, -100, 100, -22, 40, 7);
      ctx.bezierCurveTo(75, 47, 17, 84, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.font = "86px Georgia";
    ctx.fillText(
      [
        "✿",
        "✂",
        "▣",
        "★",
        "☀",
        "◷",
        "▤",
        "⚿",
        "✿",
        "✈",
        "♫",
        "✧",
        "♣",
        "♧",
        "✧",
      ][
        [10, 11, 12, 13, 14, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34].indexOf(
          index,
        )
      ] ?? labels[index].slice(0, 1),
      0,
      24,
    );
  }
  ctx.font = "14px Georgia";
  ctx.fillText("M E M O R A", 0, 64);
  return image;
}
let promise: Promise<void> | undefined;
export function prepareScene() {
  return (promise ??= load());
}
async function load() {
  const sources: Record<string, HTMLImageElement> = {};
  await Promise.all(
    Object.entries(urls).map(async ([path, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      sources[path.split("/").pop()!.split(".")[0]] = image;
    }),
  );
  if (
    ![
      "room",
      "first",
      "second",
      "third",
      "sunset",
      "tower",
      "night",
      "bay",
      "cloud",
      "coast",
      "train",
    ].every((name) => sources[name])
  ) {
    for (const [index, sample] of [4, 2, 7, 5, 6, 3, 8].entries()) {
      const photo = await source(samples[sample].photo);
      const image = canvas(512, 512);
      image.getContext("2d")!.drawImage(photo, 0, 0, 512, 512);
      photo.close();
      stock.set("full" + index, image);
      stock.set("shot" + index, image);
    }
    labels.forEach((_, index) => stock.set("st" + index, illustrated(index)));
    return;
  }
  const { room } = sources;
  stock.set("felt", clip(room, 518, 80, 298, 420));
  const shots = [
    [18, 81, 675, 675],
    [52, 143, 634, 675],
    [34, 117, 676, 676],
    [18, 117, 640, 676],
    [20, 113, 676, 676],
    [14, 139, 675, 676],
    [39, 742, 139, 111],
  ];
  ["sunset", "tower", "night", "bay", "cloud", "coast", "train"].forEach(
    (name, index) => {
      const [left, top, width, height] = shots[index];
      const original = clip(sources[name], left, top, width, height);
      stock.set("full" + index, original);
      const print = canvas(600, Math.round(600 * aspects[index])),
        ctx = print.getContext("2d")!;
      const border = [0, 3, 6].includes(index) ? 36 : 0;
      ctx.fillStyle = "#efefec";
      ctx.fillRect(0, 0, 600, print.height);
      const across = 600 - border * 2,
        down = print.height - border * 3.5;
      const scale = Math.max(across / width, down / height);
      ctx.drawImage(
        original,
        (width - across / scale) / 2,
        (height - down / scale) / 2,
        across / scale,
        down / scale,
        border,
        border,
        across,
        down,
      );
      stock.set("shot" + index, print);
    },
  );
  for (let index = 0; index < labels.length; index++) {
    const col = index % 5;
    let image: HTMLCanvasElement;
    if (index < 10)
      image = clip(
        sources.first,
        39 + col * 213,
        index < 5 ? 315 : 637,
        201,
        index < 5 ? 220 : 205,
      );
    else if (index >= 15 && index < 25)
      image = clip(
        sources.second,
        51 + col * 211,
        index < 20 ? 337 : 639,
        202,
        202,
      );
    else if (index >= 10 && index < 15)
      image = clip(sources.first, 39 + col * 213, 947, 201, 120);
    else if (index >= 25 && index < 30)
      image = clip(sources.second, 51 + col * 211, 952, 202, 154);
    else if (index >= 35) {
      const row = Math.floor((index - 35) / 5);
      image = clip(
        sources.third,
        15 + col * 210,
        [289, 553, 862][row],
        194,
        [162, 195, 193][row],
      );
    } else image = illustrated(index);
    if (index < 30 || (index >= 35 && index < 45)) transparent(image);
    stock.set("st" + index, image);
  }
}
export function paper(
  ctx: CanvasRenderingContext2D,
  pin: Pin,
  width: number,
  height: number,
) {
  ctx.fillStyle = colors[pin.tint ?? 0];
  ctx.fillRect(0, 0, width, height);
  ctx.shadowColor = "transparent";
  const step = width / 10,
    pattern = pin.pattern ?? 0;
  ctx.strokeStyle = "#79694344";
  ctx.fillStyle = "#79694348";
  ctx.lineWidth = width / 380;
  if (pattern === 5) {
    ctx.strokeRect(7, 7, width - 14, height - 14);
    ctx.strokeRect(10, 10, width - 20, height - 20);
  }
  for (let pos = step; pos < Math.max(width, height); pos += step) {
    if (pattern === 4) {
      ctx.fillStyle = "#aa875019";
      if (pos < height) ctx.fillRect(0, pos, width, step * 0.5);
      if (pos < width) ctx.fillRect(pos, 0, step * 0.5, height);
    }
    if (pattern === 2 && pos < height)
      for (let col = step; col < width; col += step) {
        ctx.beginPath();
        ctx.arc(col, pos, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    if (pattern < 2 && pos < height) ctx.strokeRect(0, pos, width, 0.1);
    if (pattern === 1 && pos < width) ctx.strokeRect(pos, 0, 0.1, height);
  }
  const lines = (pin.note || "")
    .split("\n")
    .flatMap((line) => line.match(/.{1,12}/gu) ?? [""]);
  const lineHeight = Math.min(step, (height * 0.8) / lines.length);
  ctx.fillStyle = "#544638";
  ctx.font = lineHeight * 0.8 + 'px "Kaiti SC", Georgia, serif';
  lines.forEach((line, index) =>
    ctx.fillText(
      line,
      width * 0.07,
      height * 0.12 + (index + 0.8) * lineHeight,
      width * 0.86,
    ),
  );
}
