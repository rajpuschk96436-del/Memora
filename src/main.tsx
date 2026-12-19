import { patterns } from "./paper";
import { language, languages, t } from "./locale";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "motion/react";
import {
  DndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  Sun,
  Moon,
  Plus,
  Settings2,
  Dices,
  MapPin,
  Ticket,
  Images,
  Camera,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  X,
  ImagePlus,
  Download,
  Trash2,
  SlidersHorizontal,
  Check,
  Layers,
  Shuffle,
  Heart,
  Film,
  BookOpen,
} from "lucide-react";
import {
  type Piece,
  samples,
  works,
  photos,
  types,
  importPhoto,
  transaction,
  dimensions,
} from "./art";
import { type Options, draw, output, backup, restore } from "./files";
import "./style.css";
import Wall from "./Wall";

const files = new Map<string, Blob>();
const defaults: Options = {
  style: "奶油风",
  size: 84,
  format: "png",
  uniform: false,
  ratio: 4 / 3,
};
function Art({
  item,
  options,
  thumb = false,
}: {
  item: Piece;
  options?: Options;
  thumb?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let stopped = false;
    const target = ref.current!;
    const temp = document.createElement("canvas");
    draw(
      temp,
      item,
      thumb ? 400 : options ? 480 : 960,
      files.get(item.photo),
      options,
      thumb,
    )
      .then(() => {
        if (stopped) return;
        target.width = temp.width;
        target.height = temp.height;
        target.getContext("2d")!.drawImage(temp, 0, 0);
        setFailed(false);
      })
      .catch(() => {
        if (!stopped) setFailed(true);
      });
    return () => {
      stopped = true;
    };
  }, [item, options, thumb]);
  return (
    <>
      {failed && <small>{t("图片加载失败")}</small>}
      <canvas
        ref={ref}
        aria-label={item.city || item.note || t(types[item.kind])}
        style={{
          aspectRatio: thumb
            ? 1
            : options
              ? 1 / options.ratio
              : dimensions(item.kind).join("/"),
        }}
      />
    </>
  );
}
function Stack({
  items,
  fan,
  open,
  add,
}: {
  items: Piece[];
  fan: boolean;
  open: (item: Piece) => void;
  add: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const advance = (amount: number) =>
    setOffset((current) => (current + amount + items.length) % items.length);
  const list = items
    .slice(offset % items.length)
    .concat(items.slice(0, offset % items.length))
    .slice(0, fan ? 3 : 4);
  const dragged = useRef(false);
  return (
    <section className="stack">
      <div className={fan ? "scene fan" : "scene tickets"}>
        {!list.length && (
          <button className="placeholder" onClick={add}>
            <ImagePlus />
            {t("制作")} {t(fan ? "拍立得" : "票根")}
          </button>
        )}
        {list.map((item, index) => {
          const side = index === 0 ? 0 : index === 1 ? -1 : 1;
          return (
            <motion.button
              key={item.id}
              className="paper"
              style={{ zIndex: 5 - index, touchAction: "pan-y" }}
              initial={false}
              animate={{
                x: fan ? side * 79 + "%" : "0%",
                y: fan ? (side ? 8 : -1) + "%" : index * 9 + "%",
                rotate: fan ? (side ? side * 13 : 2) : [-4, 1, 5, 8][index],
                scale: fan && side ? 0.94 : 1 - index * 0.009,
              }}
              whileHover={{ scale: 1.04 }}
              transition={{ type: "spring", stiffness: 220, damping: 23 }}
              drag={items.length > 1 ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.5}
              onDragStart={() => (dragged.current = true)}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 35)
                  advance(info.offset.x > 0 ? -1 : 1);
                setTimeout(() => (dragged.current = false), 100);
              }}
              onClick={() => {
                if (!dragged.current) open(item);
              }}
            >
              <Art item={item} />
            </motion.button>
          );
        })}
      </div>
      <div className="row justify-center caption">
        <button
          aria-label={t("上一张")}
          disabled={items.length < 2}
          onClick={() => advance(-1)}
        >
          <ChevronLeft />
        </button>
        {fan ? <Camera /> : <Ticket />}
        {t(fan ? "拍立得" : "旅行票根")}
        <small>{items.length}</small>
        <button
          aria-label={t("下一张")}
          disabled={items.length < 2}
          onClick={() => advance(1)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
function BackgroundPicker({
  value,
  change,
}: {
  value: number;
  change: (value: number) => void;
}) {
  return (
    <fieldset className="paper-picker">
      <legend>{t("背景图案")}</legend>
      <div>
        {patterns.map((label, pos) => (
          <button
            key={label}
            aria-pressed={pos === value}
            onClick={() => change(pos)}
          >
            <span className={"swatch swatch-" + pos}>
              {pos === 2 ? "♡ ✧" : ""}
            </span>
            {t(label)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
type GridStyle = { kind?: number; pattern?: number };
function Cell({
  selected,
  select,
  item,
  index,
  options,
}: {
  selected: boolean;
  select: () => void;
  item?: Piece;
  index: number;
  options: Options;
}) {
  const drag = useDraggable({ id: index, disabled: !item });
  const drop = useDroppable({ id: index });
  return (
    <div
      ref={drop.setNodeRef}
      style={{
        aspectRatio: 1 / options.ratio,
        background: "#8882",
        outline: drop.isOver ? "2px solid coral" : "",
      }}
    >
      {item && (
        <div
          ref={drag.setNodeRef}
          {...drag.listeners}
          {...drag.attributes}
          aria-label={t("第 {n} 格", index + 1)}
          aria-pressed={selected}
          onClick={select}
          onKeyDown={(event) => {
            if (["Enter", " "].includes(event.key)) {
              event.preventDefault();
              select();
            }
          }}
          className="slot"
          style={{
            position: "relative",
            touchAction: "none",
            cursor: "grab",
            zIndex: drag.isDragging ? 5 : 0,
            transform: drag.transform
              ? "translate(" +
                drag.transform.x +
                "px," +
                drag.transform.y +
                "px)"
              : "",
          }}
        >
          <Art item={item} options={options} />
          {selected && <b>{index + 1}</b>}
        </div>
      )}
    </div>
  );
}
function Choices({
  values,
  current,
  change,
}: {
  values: string[];
  current: string;
  change: (value: string) => void;
}) {
  return (
    <div className="choices">
      {values.map((value) => (
        <button
          key={value}
          className={value === current ? "active" : ""}
          onClick={() => change(value)}
        >
          {t(value)}
        </button>
      ))}
    </div>
  );
}
function App() {
  const [wall, setWall] = useState<Piece[] | null>(
    location.hash === "#wall" ? [] : null,
  );
  useEffect(() => {
    function route() {
      setWall((previous) =>
        location.hash === "#wall" ? (previous ?? []) : null,
      );
    }
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function display(pieces: Piece[]) {
    close();
    setWall(pieces);
    location.hash = "wall";
  }
  const [light, setLight] = useState(localStorage.theme === "light");
  const [saved, setSaved] = useState<Piece[]>([]);
  const [demo, setDemo] = useState(localStorage.demo !== "off");
  const [modal, setModal] = useState("");
  const [draft, setDraft] = useState<Piece[]>([]);
  const [index, setIndex] = useState(0);
  const [kind, setKind] = useState(Number(localStorage.kind) || 0);
  const [batch, setBatch] = useState(true);
  const [options, setOptions] = useState<Options>(defaults);
  const [tab, setTab] = useState("全部");
  const [filters, setFilters] = useState(false);
  const [filter, setFilter] = useState(["", "", ""]);
  const [busy, setBusy] = useState("");
  const [status, setStatus] = useState("");
  const [pattern, setPattern] = useState(0);
  const [overrides, setOverrides] = useState<Record<string, GridStyle>>({});
  const [slot, setSlot] = useState(-1);
  const [grid, setGrid] = useState(false);
  const [fresh, setFresh] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  const refresh = async () =>
    setSaved(
      (await works.toArray()).sort(
        (first, second) => second.created - first.created,
      ),
    );
  useEffect(() => {
    refresh().catch(() => setStatus(t("无法读取本地存储，请检查浏览器权限")));
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
    dialog.current?.scrollTo(0, 0);
  }, [modal]);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 4300);
    return () => clearTimeout(timer);
  }, [status]);
  async function run(action: () => Promise<void>) {
    setBusy(t("处理中…"));
    try {
      await action();
    } catch (error) {
      setStatus(
        error instanceof Error && error.name === "QuotaExceededError"
          ? t("本地空间不足，请先备份并清理")
          : t("操作失败，请检查文件和存储空间后重试"),
      );
    } finally {
      setBusy("");
    }
  }
  const items = saved.length || !demo ? saved : samples;
  const current = draft[index];
  const composed = React.useMemo(
    () =>
      draft.map((item) => {
        const override = overrides[item.id];
        return override
          ? {
              ...item,
              kind: override.kind ?? item.kind,
              pattern: override.pattern ?? 0,
            }
          : item;
      }),
    [draft, overrides],
  );
  function openGrid() {
    setSlot(-1);
    setModal("九宫格");
  }
  function layoutPicker(field: keyof GridStyle, labels: string[]) {
    const targets = slot < 0 ? draft : [draft[slot]];
    const values = new Set(
      targets.map((item) => overrides[item.id]?.[field] ?? -1),
    );
    return (
      <label>
        {t(field === "kind" ? "模板" : "背景图案")}
        <select
          value={values.size === 1 ? [...values][0] : -2}
          onChange={(event) => {
            const value = Number(event.target.value);
            const next = { ...overrides };
            for (const item of targets)
              next[item.id] = {
                ...next[item.id],
                [field]: value < 0 ? undefined : value,
              };
            setOverrides(next);
          }}
        >
          {values.size > 1 && (
            <option value={-2} disabled>
              —
            </option>
          )}
          <option value={-1}>
            {t(field === "kind" ? "原模板" : "原风格")}
          </option>
          {labels.map((label, pos) => (
            <option value={pos} key={label}>
              {t(label)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const group = (item: Piece) => [item.album, item.city, item.date.slice(0, 7)];
  const visible = items.filter(
    (item) =>
      (tab === "全部" || (item.kind < 3 ? "票根" : "拍立得") === tab) &&
      filter.every((value, pos) => !value || group(item)[pos] === value),
  );
  function close() {
    files.clear();
    setOverrides({});
    setSlot(-1);
    setGrid(false);
    setDraft([]);
    setModal("");
    setIndex(0);
  }
  function create(template = kind) {
    setKind(template);
    setModal("制作");
  }
  function view(item: Piece) {
    setDraft(items);
    setIndex(items.indexOf(item));
    setModal("回忆");
  }
  function edit(list: Piece[], isNew: boolean) {
    setDraft(list);
    setFresh(isNew);
    setIndex(0);
    setBatch(isNew);
    setModal("编辑");
  }
  function patch(fields: Partial<Piece>, all = false) {
    setDraft(
      draft.map((item, pos) =>
        pos === index || all ? { ...item, ...fields } : item,
      ),
    );
  }
  function change(fields: Partial<Options>) {
    setOptions({ ...options, ...fields });
  }
  async function load(input: HTMLInputElement) {
    const list = Array.from(input.files ?? []);
    input.value = "";
    const result: Piece[] = [];
    for (const [pos, file] of list.entries()) {
      setBusy(t("读取照片") + " " + (pos + 1) + " / " + list.length);
      try {
        const item = await importPhoto(file, kind);
        result.push(item);
        files.set(item.photo, file);
      } catch {}
    }
    if (result.length) edit(result, true);
    if (result.length < list.length)
      setStatus(
        t(
          "{n} 张无法读取，请转换为 JPEG 或 PNG 后重试",
          list.length - result.length,
        ),
      );
  }
  async function save() {
    const records = draft.map((item) =>
      item.id.startsWith("sample")
        ? { ...item, id: crypto.randomUUID(), created: Date.now() }
        : item,
    );
    await transaction(async () => {
      for (const [id, blob] of files) await photos.put({ id, blob });
      await works.bulkPut(records);
    });
    await refresh();
    close();
    setTab("全部");
    setFilter(["", "", ""]);
    setStatus(t("已保存到本机纪念册"));
  }
  async function remove() {
    if (!confirm(t("确定删除选中的 {n} 件作品？", draft.length))) return;
    await transaction(async () => {
      await works.bulkDelete(draft.map((item) => item.id));
      const remaining = new Set(
        (await works.toArray()).map((item) => item.photo),
      );
      await photos.bulkDelete(
        draft
          .filter((item) => !remaining.has(item.photo))
          .map((item) => item.photo),
      );
    });
    await refresh();
    close();
  }
  function choose(isGrid: boolean) {
    setGrid(isGrid);
    setDraft([]);
    setIndex(0);
    setFresh(false);
    setModal("选择");
  }
  const cycle = (step: number) =>
    setIndex((index + step + draft.length) % draft.length);
  const theme = () => {
    localStorage.theme = light ? "dark" : "light";
    setLight(!light);
  };
  const exportFiles = (mode: string) =>
    run(() =>
      output(
        modal === "九宫格"
          ? composed
          : draft.map((item) => ({ ...item, pattern })),
        mode,
        options,
        files,
        setBusy,
      ),
    );
  const styleButtons = (
    <Choices
      values={["奶油风", "彩色风"]}
      current={options.style}
      change={(style) => change({ style })}
    />
  );
  const templates = (selected: number, select: (value: number) => void) => (
    <div className="templates">
      {types.map((type, pos) => (
        <button
          key={t(type)}
          className={pos === selected ? "active" : ""}
          onClick={() => select(pos)}
        >
          {pos < 3 ? <Ticket /> : <Camera />}
          {t(type)}
        </button>
      ))}
    </div>
  );
  const slider = (
    name: string,
    value: number,
    min: number,
    max: number,
    update: (value: number) => void,
  ) => (
    <label>
      {t(name)}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => update(+event.target.value)}
      />
    </label>
  );
  const browse = (
    <div className="row justify-center">
      <button aria-label={t("上一件")} onClick={() => cycle(-1)}>
        <ChevronLeft />
      </button>
      {index + 1} / {draft.length}
      <button aria-label={t("下一件")} onClick={() => cycle(1)}>
        <ChevronRight />
      </button>
    </div>
  );
  return (
    <div
      className={light ? "app light" : "app"}
      style={{ "--wash": items[0]?.color || "#986647" } as React.CSSProperties}
    >
      {wall && (
        <Wall
          initial={wall}
          saved={saved}
          exit={() => {
            setWall(null);
            location.hash = "album";
          }}
        />
      )}
      <header hidden={!!wall}>
        <div className="wrap row">
          <div className="brand">
            <Images />
            Memora
          </div>
          <div className="row ml-auto">
            <select
              className="language"
              aria-label={t("语言")}
              value={language}
              onChange={(event) => {
                localStorage.language = event.target.value;
                location.reload();
              }}
            >
              {Object.entries(languages).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            <button title={t("切换主题")} onClick={theme}>
              {light ? <Moon /> : <Sun />}
            </button>
            <button title={t("本地设置")} onClick={() => setModal("设置")}>
              <Settings2 />
            </button>
            <button className="primary" onClick={() => create()}>
              <Plus />
              {t("制作")}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" hidden={!!wall}>
        <div className="row intro">
          <div>
            <nav className="chapters">
              <h1>{t("我的纪念册")}</h1>
              <button className="wall-entry" onClick={() => display([])}>
                {t("拾光墙")}
              </button>
            </nav>
            <div className="row stats">
              <MapPin />
              {
                new Set(items.map((item) => item.city).filter(Boolean)).size
              }{" "}
              {t("个地点")}
              <i />
              <Ticket />
              {items.filter((item) => item.kind < 3).length} {t("张票根")}
              <i />
              <Camera />
              {items.filter((item) => item.kind >= 3).length} {t("张拍立得")}
            </div>
          </div>
          <button
            className="ml-auto outline"
            disabled={!items.length}
            onClick={() =>
              view(items[Math.floor(Math.random() * items.length)])
            }
          >
            <Dices />
            {t("随机回忆")}
          </button>
        </div>
        <div className="showcase">
          <Stack
            items={items.filter((item) => item.kind < 3)}
            fan={false}
            open={view}
            add={() => create(0)}
          />
          <Stack
            items={items.filter((item) => item.kind >= 3)}
            fan
            open={view}
            add={() => create(3)}
          />
        </div>

        <div className="row toolbar">
          <h2>{t("时光相册")}</h2>
          {!saved.length && demo && <small>{t("示例")}</small>}
          <div className="ml-auto row">
            <button className="outline" onClick={() => choose(true)}>
              <Grid3X3 />
              {t("九宫格")}
            </button>
            <button
              className="outline"
              onClick={() => choose(false)}
              disabled={!visible.length}
            >
              <Layers />
              {t("批量")}
            </button>
          </div>
        </div>
        <div className="row tabs">
          <Choices
            values={["全部", "票根", "拍立得"]}
            current={tab}
            change={setTab}
          />
          <button className="ml-auto" onClick={() => setFilters(!filters)}>
            <SlidersHorizontal />
            {t("筛选")}
            {filter.some(Boolean) ? " •" : ""}
          </button>
        </div>
        {filters && (
          <div className="row flex-wrap mb-5">
            {["相册", "地点", "月份"].map((title, pos) => (
              <select
                aria-label={t(title)}
                key={title}
                value={filter[pos]}
                onChange={(event) =>
                  setFilter(
                    filter.map((value, num) =>
                      pos === num ? event.target.value : value,
                    ),
                  )
                }
              >
                <option value="">{t("全部" + title)}</option>
                {[
                  ...new Set(
                    items.map((item) => group(item)[pos]).filter(Boolean),
                  ),
                ]
                  .sort()
                  .map((value) => (
                    <option key={value}>{value}</option>
                  ))}
              </select>
            ))}
            <button onClick={() => setFilter(["", "", ""])}>{t("重置")}</button>
          </div>
        )}
        <div className="gallery">
          {visible.map((item) => (
            <button
              key={item.id}
              onClick={() => view(item)}
              className={item.kind === 0 || item.kind === 2 ? "wide" : ""}
            >
              <Art item={item} />
            </button>
          ))}
        </div>
        {!visible.length && (
          <p className="text-center py-10">
            {t("暂无作品，试试制作一张或调整筛选条件")}
          </p>
        )}
      </main>
      <input
        hidden
        multiple
        type="file"
        accept="image/*"
        ref={upload}
        onChange={(event) => {
          const target = event.target;
          run(() => load(target));
        }}
      />
      <dialog
        ref={dialog}
        className={["编辑", "导出", "九宫格"].includes(modal) ? "large" : ""}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) close();
        }}
        onClick={(event) => {
          if (event.target === dialog.current && !busy) close();
        }}
      >
        <div className="content">
          <div className="row mb-5">
            <h2>
              {modal === "选择"
                ? grid
                  ? t("选择九件作品")
                  : t("批量选择")
                : modal === "制作"
                  ? t("制作作品")
                  : modal === "回忆"
                    ? current?.city || t("回忆")
                    : t(modal)}
            </h2>
            <button
              aria-label={t("关闭")}
              className="ml-auto"
              disabled={!!busy}
              onClick={close}
            >
              <X />
            </button>
          </div>
          {modal === "制作" && (
            <>
              <div className="preview">
                <Art item={{ ...samples[kind === 1 ? 2 : kind], kind }} />
              </div>
              {templates(kind, setKind)}

              <button
                className="primary w-full"
                onClick={() => upload.current?.click()}
              >
                <ImagePlus />
                {t("选择照片 · 支持多选")}
              </button>
              <p>{t("照片只在本机处理，不会上传。")}</p>
            </>
          )}
          {modal === "回忆" && current && (
            <>
              <motion.div
                key={current.id}
                className="preview"
                drag="x"
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 50)
                    cycle(info.offset.x > 0 ? -1 : 1);
                }}
              >
                <Art item={current} />
              </motion.div>
              {browse}
              <p>
                {current.album} · {current.date}　{current.note}
              </p>
              <div className="row justify-center">
                <button
                  className="outline"
                  onClick={() => edit([current], false)}
                >
                  {t("编辑")}
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    edit([current], false);
                    setModal("导出");
                  }}
                >
                  <Download />
                  {t("导出")}
                </button>
                {saved.length > 0 && (
                  <button
                    title={t("删除")}
                    onClick={() =>
                      run(async () => {
                        if (confirm(t("删除这件作品？"))) {
                          await transaction(async () => {
                            await works.delete(current.id);
                            if (
                              !saved.some(
                                (item) =>
                                  item.photo === current.photo &&
                                  item.id !== current.id,
                              )
                            )
                              await photos.delete(current.photo);
                          });
                          await refresh();
                          close();
                        }
                      })
                    }
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            </>
          )}
          {modal === "编辑" && current && (
            <div className="split">
              <div>
                <div className="preview">
                  <Art item={current} />
                </div>
                {draft.length > 1 && browse}
                {slider("缩放", current.zoom * 100, 100, 300, (value) =>
                  patch({ zoom: value / 100 }),
                )}
                {slider("水平", current.left, 0, 100, (left) =>
                  patch({ left }),
                )}
                {slider("垂直", current.top, 0, 100, (top) => patch({ top }))}
              </div>
              <div>
                {draft.length > 1 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={batch}
                      onChange={() => setBatch(!batch)}
                    />
                    {t("同步修改全部（裁剪、取色除外）")}
                  </label>
                )}
                {templates(current.kind, (kind) => patch({ kind }, batch))}

                <label>
                  {t("地点")}
                  <input
                    maxLength={30}
                    value={current.city}
                    placeholder={t("城市或地点")}
                    onChange={(event) =>
                      patch({ city: event.target.value }, batch)
                    }
                  />
                </label>
                <label>
                  {t("日期")}
                  <input
                    type="date"
                    value={current.date}
                    onChange={(event) =>
                      patch({ date: event.target.value }, batch)
                    }
                  />
                </label>
                <label>
                  {t("心情")}
                  <input
                    maxLength={40}
                    value={current.note}
                    placeholder={t("写下一句话")}
                    onChange={(event) =>
                      patch({ note: event.target.value }, batch)
                    }
                  />
                </label>
                <label>
                  {t("相册")}
                  <input
                    list="albums"
                    value={current.album}
                    placeholder={t("旅行 / 人生 / 自定义")}
                    onChange={(event) =>
                      patch({ album: event.target.value }, batch)
                    }
                  />
                </label>
                <datalist id="albums">
                  {[
                    ...new Set([
                      t("旅行"),
                      t("人生"),
                      t("日常"),
                      ...saved.map((item) => item.album),
                    ]),
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </datalist>
                <div className="row">
                  <label>
                    {t("取色")}
                    <input
                      type="color"
                      value={current.color}
                      onChange={(event) => patch({ color: event.target.value })}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={current.film}
                      onChange={() => patch({ film: !current.film }, batch)}
                    />
                    <Film />
                    {t("暖调胶片")}
                  </label>
                </div>
                <div className="row flex-wrap mt-4">
                  <button className="primary" onClick={() => run(save)}>
                    <Check />
                    {t(draft.length > 1 ? "保存全部" : "保存")}
                  </button>
                  <button className="outline" onClick={() => setModal("导出")}>
                    {t("导出")}
                  </button>
                  {draft.length === 9 && (
                    <button onClick={openGrid}>{t("九宫格")}</button>
                  )}
                </div>
              </div>
            </div>
          )}
          {modal === "选择" && (
            <>
              <div className="row mb-4">
                <button
                  className="outline"
                  onClick={() => setDraft(grid ? visible.slice(0, 9) : visible)}
                >
                  {t(grid ? "选择前九张" : "全选")}
                </button>
                <button onClick={() => setDraft([])}>{t("清空")}</button>
                <small>
                  {t("已选")} {draft.length}
                </small>
              </div>
              <div className="picker">
                {visible.map((item) => (
                  <button
                    key={item.id}
                    onClick={() =>
                      setDraft(
                        draft.includes(item)
                          ? draft.filter((entry) => entry !== item)
                          : grid && draft.length === 9
                            ? draft
                            : [...draft, item],
                      )
                    }
                  >
                    <Art item={item} thumb />
                    {draft.includes(item) && <b>{draft.indexOf(item) + 1}</b>}
                  </button>
                ))}
              </div>
              <div className="row flex-wrap mt-5">
                {grid ? (
                  <button
                    className="primary"
                    disabled={!draft.length}
                    onClick={openGrid}
                  >
                    {t("预览九宫格")}
                  </button>
                ) : (
                  <>
                    <button
                      className="primary"
                      disabled={!draft.length}
                      onClick={() => display(draft)}
                    >
                      <Images />
                      {t("展示到拾光墙")}
                    </button>
                    <button
                      disabled={!draft.length}
                      className="primary"
                      onClick={() => edit(draft, false)}
                    >
                      {t("编辑")}
                    </button>
                    <button
                      className="outline"
                      disabled={!draft.length}
                      onClick={() => setModal("导出")}
                    >
                      {t("导出")}
                    </button>
                    {!!saved.length && (
                      <button
                        disabled={!draft.length}
                        onClick={() => run(remove)}
                      >
                        <Trash2 />
                        {t("删除")}
                      </button>
                    )}
                  </>
                )}
              </div>
              <p>{t("使用当前筛选结果，点击图片调整选择顺序。")}</p>
            </>
          )}
          {(modal === "导出" || modal === "九宫格") && current && (
            <div className="split">
              <div>
                {modal === "九宫格" ? (
                  <>
                    <DndContext
                      sensors={sensors}
                      onDragEnd={({ active, over }) => {
                        if (!over || +over.id >= draft.length) return;
                        const next = [...draft];
                        next[+active.id] = draft[+over.id];
                        next[+over.id] = draft[+active.id];
                        setDraft(next);
                        setSlot(+over.id);
                      }}
                    >
                      <div className="grid grid-cols-3">
                        {Array.from({ length: 9 }, (_, pos) => (
                          <Cell
                            key={pos}
                            index={pos}
                            item={composed[pos]}
                            selected={slot === pos}
                            select={() => setSlot(pos)}
                            options={options}
                          />
                        ))}
                      </div>
                    </DndContext>
                    <p>
                      {t("点击选格，拖动交换位置")} · {draft.length} / 9
                    </p>
                  </>
                ) : (
                  <>
                    <div className="preview">
                      <Art item={{ ...current, pattern }} options={options} />
                    </div>
                    {draft.length > 1 && browse}
                  </>
                )}
              </div>
              <div className="space-y-4">
                {modal === "九宫格" && (
                  <div className="layout-tools">
                    <div className="row">
                      <button
                        aria-pressed={slot === -1}
                        className={slot === -1 ? "active" : "outline"}
                        onClick={() => setSlot(-1)}
                      >
                        {t("全部格子")}
                      </button>
                      {slot >= 0 && <strong>{t("第 {n} 格", slot + 1)}</strong>}
                      <button
                        className="ml-auto"
                        onClick={() => {
                          setOverrides({});
                          setSlot(-1);
                        }}
                      >
                        {t("重置")}
                      </button>
                    </div>
                    {layoutPicker("kind", types)}
                    {layoutPicker("pattern", patterns)}
                    <small>{t("仅更改拼图，不影响原作")}</small>
                  </div>
                )}
                {styleButtons}
                {modal === "导出" && (
                  <BackgroundPicker value={pattern} change={setPattern} />
                )}
                <Choices
                  values={["3:4", "1:1"]}
                  current={options.ratio === 1 ? "1:1" : "3:4"}
                  change={(value) =>
                    change({ ratio: value === "1:1" ? 1 : 4 / 3 })
                  }
                />
                <Choices
                  values={["PNG", "JPG"]}
                  current={options.format.toUpperCase()}
                  change={(value) => change({ format: value.toLowerCase() })}
                />
                {slider("作品大小", options.size, 40, 98, (size) =>
                  change({ size }),
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={options.uniform}
                    onChange={() => change({ uniform: !options.uniform })}
                  />
                  {t("统一色调")}
                </label>
                {modal === "九宫格" ? (
                  <div className="row flex-wrap">
                    <button
                      className="primary"
                      disabled={draft.length !== 9}
                      onClick={() => exportFiles("整图")}
                    >
                      {t("下载整图")}
                    </button>
                    <button
                      className="outline"
                      disabled={draft.length !== 9}
                      onClick={() => exportFiles("切片")}
                    >
                      {t("九张切片 ZIP")}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      className="primary"
                      onClick={() => exportFiles("图片")}
                    >
                      <Download />
                      {t(draft.length > 1 ? "下载全部 ZIP" : "下载图片")}
                    </button>
                    <button onClick={() => exportFiles("原尺寸")}>
                      {t("原样透明底 PNG")}
                    </button>
                  </>
                )}
                <button
                  onClick={() =>
                    setModal(
                      modal === "九宫格" && grid && !fresh ? "选择" : "编辑",
                    )
                  }
                >
                  {t(
                    modal === "九宫格" && grid && !fresh
                      ? "返回选择"
                      : "返回编辑",
                  )}
                </button>
              </div>
            </div>
          )}
          {modal === "设置" && (
            <>
              <p>
                {t(
                  "本机已有 {n} 件作品。更换浏览器或清理网站数据前，请先备份。",
                  saved.length,
                )}
              </p>
              <button className="outline" onClick={theme}>
                {t(light ? "切换到深色主题" : "切换到彩色主题")}
              </button>
              <label>
                {t("默认模板")}
                <select
                  value={kind}
                  onChange={(event) => {
                    localStorage.kind = event.target.value;
                    setKind(+event.target.value);
                  }}
                >
                  {types.map((type, pos) => (
                    <option value={pos} key={t(type)}>
                      {t(type)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={demo}
                  onChange={() => {
                    localStorage.demo = demo ? "off" : "on";
                    setDemo(!demo);
                  }}
                />
                {t("空相册时显示示例作品")}
              </label>
              <button className="primary" onClick={() => run(backup)}>
                {t("备份纪念册")}
              </button>
              <label>
                {t("恢复备份（同编号覆盖）")}
                <input
                  type="file"
                  accept=".zip"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file && confirm(t("合并备份并覆盖同编号作品？")))
                      run(async () => {
                        await restore(file);
                        await refresh();
                        close();
                        setStatus(t("已恢复"));
                      });
                  }}
                />
              </label>
            </>
          )}
          {busy && <div className="busy">{busy}</div>}
          {status && <div className="toast">{status}</div>}
        </div>
      </dialog>
      {!modal && status && <div className="toast">{status}</div>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
