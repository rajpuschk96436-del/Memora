import { untouched } from "./scene";
import { prepareScene, roomURL, opening, photos, stock } from "./scene";
import { Notes, Stickers, Player } from "./Stationery";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Plus,
  Sun,
  Moon,
  Pencil,
  Trash2,
  StickyNote,
  Flower,
  Music,
  LayoutGrid,
  Undo2,
  Redo2,
  Download,
  Maximize,
  X,
  Layers,
  ZoomIn,
  Lightbulb,
  Images,
  Check,
} from "lucide-react";
import { boards, tracks, canvas, blobOf, samples, type Piece } from "./art";
import { draw, download } from "./files";
import {
  background,
  arrange,
  fit,
  ratio,
  render,
  size,
  stickers,
  type Board,
  type Pin,
} from "./board";
import { t } from "./locale";
import "./wall.css";
const uid = () => crypto.randomUUID();
const pinFor = (work: string): Pin => ({
  id: uid(),
  work,
  x: 0,
  y: 0,
  width: 230,
  angle: 0,
});
function fresh(title: string, photos: Piece[]) {
  if (!photos.length)
    return {
      id: uid(),
      title,
      night: false,
      light: true,
      portrait: false,
      room: true,
      pins: opening(),
    };
  return arrange(
    {
      id: uid(),
      title,
      room: true,
      portrait: false,
      night: false,
      light: true,
      pins: photos.map((item) => pinFor(item.id)),
    },
    photos,
  );
}
type Props = { initial: Piece[]; saved: Piece[]; exit: () => void };
export default function Wall({ initial, saved, exit }: Props) {
  const [list, setList] = useState<Board[]>([]);
  const [active, setActive] = useState("");
  const [error, setError] = useState(false);
  const items = useMemo(() => [...saved, ...samples], [saved]);
  const fail = () => setError(true);
  useEffect(() => {
    let cancelled = false;
    prepareScene()
      .then(() => boards.toArray())
      .then((records) => {
        if (cancelled) return;
        const current =
          records.length &&
          !records.some((record) => record.room) &&
          !initial.length
            ? undefined
            : (records.find((record) => record.id === localStorage.wall) ??
              records[0]);
        const start = current ?? fresh(t("拾光墙"), initial);
        const available: Board[] = records.map((board) => ({
          ...board,
          room: true,
          pins: (untouched(board.pins) ? opening() : board.pins)
            .map((pin) =>
              board.room
                ? pin
                : {
                    ...pin,
                    x: (pin.x * 1038) / (board.portrait ? 900 : 1440),
                    y: (pin.y * 496) / (board.portrait ? 1280 : 900),
                    width: pin.width * (board.portrait ? 0.38 : 0.55),
                  },
            )
            .filter(
              (pin) => !pin.work || items.some((item) => item.id === pin.work),
            ),
        }));
        if (!current) {
          pending.current = [];
          available.push(start);
          localStorage.wall = start.id;
          boards.bulkPut(available).catch(fail);
        }
        setList(available);
        setActive(start.id);
      })
      .catch(fail);
    return () => {
      cancelled = true;
    };
  }, []);
  const board = list.find((entry) => entry.id === active);
  function save(next: Board) {
    setList((previous) =>
      previous.map((record) => (record.id === next.id ? next : record)),
    );
    boards.put(next).catch(fail);
  }
  function select(id: string) {
    localStorage.wall = id;
    setActive(id);
  }
  function create() {
    const title = prompt(
      t("新建墙面"),
      t("拾光墙") + " " + String(list.length + 1).padStart(2, "0"),
    )?.trim();
    if (!title) return;
    const next = fresh(title, []);
    setList([...list, next]);
    select(next.id);
    boards.put(next).catch(fail);
  }
  async function remove() {
    if (!board || !confirm(t("删除墙面？相册作品将保留。"))) return;
    await boards.delete(active);
    await tracks.delete(active);
    const rest = list.filter((entry) => entry.id !== active);
    if (!rest.length) return exit();
    setList(rest);
    select(rest[0].id);
  }
  const pending = useRef(initial);
  return createPortal(
    <div className={"studio " + (board?.night ? "night" : "")}>
      {error && (
        <button className="wall-error" onClick={exit}>
          {t("操作失败，请检查文件和存储空间后重试")} ×
        </button>
      )}
      {board && (
        <Editor
          key={board.id}
          {...{ board, save, exit, items, fail }}
          initial={pending.current}
          clear={() => (pending.current = [])}
          menu={
            <>
              <button title={t("返回相册")} onClick={exit}>
                <ArrowLeft />
                {t("我的纪念册")}
              </button>
              <select
                aria-label={t("拾光墙")}
                value={active}
                onChange={(event) => select(event.target.value)}
              >
                {list.map((record) => (
                  <option value={record.id} key={record.id}>
                    {record.title}
                  </option>
                ))}
              </select>
              <button title={t("新建墙面")} onClick={create}>
                <Plus />
              </button>
              <button title={t("删除")} onClick={() => remove().catch(fail)}>
                <Trash2 />
              </button>
            </>
          }
        />
      )}
    </div>,
    document.body,
  );
}
function Editor({
  board,
  save,
  menu,
  items,
  initial,
  clear,
  fail,
  exit,
}: {
  board: Board;
  save: (value: Board) => void;
  menu: React.ReactNode;
  items: Piece[];
  initial: Piece[];
  clear: () => void;
  fail: () => void;
  exit: () => void;
}) {
  const [wide, tall] = size(board);
  const surface = useRef<HTMLCanvasElement>(null);
  const base = useMemo(
    () => background(board),
    [board.night, board.light, board.portrait],
  );
  const images = useRef(new Map<string, HTMLCanvasElement>());
  const [loaded, setLoaded] = useState(0);
  const [selected, setSelected] = useState("");
  const [panel, setPanel] = useState(initial.length ? "添加作品" : "");
  const [picks, setPicks] = useState(initial.map((item) => item.id));
  const [show, setShow] = useState(false);
  useEffect(() => {
    function changed() {
      if (!document.fullscreenElement) setShow(false);
    }
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  const [noteTarget, setNoteTarget] = useState<Pin>();
  const [audio, setAudio] = useState("");
  const [zoom, setZoom] = useState("");
  const [editing, setEditing] = useState<Board | null>(null);
  const current = editing ?? board;
  const focus = current.pins.find((pin) => pin.id === selected);
  const undo = useRef<Board[]>([]),
    redo = useRef<Board[]>([]);
  const key = board.pins
    .map((pin) => pin.work)
    .filter(Boolean)
    .sort()
    .join(",");
  useEffect(() => {
    let live = true;
    async function prepare() {
      for (const pin of board.pins) {
        if (!live) return;
        if (!pin.work || images.current.has(pin.work)) continue;
        const item = items.find((entry) => entry.id === pin.work);
        if (!item) continue;
        const photo = canvas(1, 1);
        await draw(
          photo,
          item.id === "sample3" ? { ...item, kind: 3 } : item,
          1100,
        );
        images.current.set(pin.work, photo);
        if (live) setLoaded((count) => count + 1);
      }
    }
    prepare().catch(fail);
    return () => {
      live = false;
    };
  }, [key]);
  useEffect(() => {
    render(
      surface.current!,
      base,
      current,
      items,
      images.current,
      show ? "" : selected,
    );
  }, [current, base, loaded, selected, show]);
  useEffect(() => {
    let url = "",
      live = true;
    tracks
      .get(board.id)
      .then((track) => {
        if (live && track) {
          url = URL.createObjectURL(track.blob);
          setAudio(url);
        }
      })
      .catch(fail);
    return () => {
      live = false;
      URL.revokeObjectURL(url);
    };
  }, [board.music]);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (zoom) setZoom("");
      else if (show) setShow(false);
      else if (panel) setPanel("");
      else if (selected) setSelected("");
      else exit();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [zoom, show, panel, selected]);
  function commit(next: Board) {
    undo.current = [...undo.current.slice(-29), board];
    redo.current = [];
    setEditing(null);
    save(next);
  }
  function history(back: boolean) {
    const next = (back ? undo : redo).current.pop();
    if (next) {
      (back ? redo : undo).current.push(board);
      save({ ...next, music: board.music });
      setSelected("");
    }
  }
  function patch(pin: Pin, changes: Partial<Pin>) {
    return {
      ...board,
      pins: board.pins.map((entry) =>
        entry.id === pin.id ? fit({ ...pin, ...changes }, board, items) : entry,
      ),
    };
  }
  function add(pin: Pin) {
    commit({ ...board, pins: [...board.pins, pin] });
    setPanel("");
    setSelected(pin.id);
  }
  function note(pin?: Pin) {
    setNoteTarget(pin);
    setPanel("便签");
    setSelected("");
  }
  function attach() {
    const missing = picks.filter(
      (id) => !board.pins.some((pin) => pin.work === id),
    );
    const next = { ...board, pins: [...board.pins, ...missing.map(pinFor)] };
    if (board.room && missing.length) {
      const display = arrange({ ...board, pins: missing.map(pinFor) }, items);
      commit({
        ...board,
        pins: [
          ...board.pins,
          ...display.pins.map((pin) => ({
            ...pin,
            x: wide / 2 + (pin.x - wide / 2) * 0.57,
            width: Math.min(
              pin.width * 0.64,
              ratio(pin, items) < 1 ? 225 : 127,
            ),
          })),
        ],
      });
    } else if (!board.pins.length) commit(arrange(next, items));
    else if (missing.length) {
      const placed = arrange({ ...board, pins: missing.map(pinFor) }, items);
      commit({ ...board, pins: [...board.pins, ...placed.pins] });
    }
    setPanel("");
    setPicks([]);
    clear();
  }
  const pointers = useRef(new Map<number, number[]>());
  const gesture = useRef<{
    pin: Pin;
    origin: number[];
    distance: number;
    angle: number;
  } | null>(null);
  function point(event: React.PointerEvent) {
    const rect = surface.current!.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) * wide) / rect.width,
      ((event.clientY - rect.top) * tall) / rect.height,
    ];
  }
  function delta() {
    const [first, second = first] = [...pointers.current.values()];
    return [
      Math.hypot(second[0] - first[0], second[1] - first[1]),
      Math.atan2(second[1] - first[1], second[0] - first[0]),
    ];
  }
  const pan = useRef<{ start: number; left: number; area: HTMLElement } | null>(
    null,
  );
  function down(event: React.PointerEvent<HTMLCanvasElement>) {
    const position = point(event);
    const target =
      gesture.current?.pin ??
      [...board.pins].reverse().find((pin) => {
        const angle = (pin.angle * Math.PI) / 180,
          dx = position[0] - pin.x,
          dy = position[1] - pin.y;
        return (
          Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)) <=
            pin.width / 2 &&
          Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) <=
            (pin.width * ratio(pin, items)) / 2
        );
      });
    setPanel("");
    if (!target) {
      const area = event.currentTarget.closest<HTMLElement>(".room");
      if (area) {
        pan.current = { start: event.clientX, left: area.scrollLeft, area };
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      setSelected("");
      return;
    }
    if (show) {
      setZoom(target.work || target.asset || "");
      return;
    }
    setSelected(target.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, position);
    const [distance, angle] = delta();
    gesture.current = {
      pin: current.pins.find((pin) => pin.id === target.id)!,
      origin: position,
      distance,
      angle,
    };
  }
  function move(event: React.PointerEvent) {
    if (pan.current) {
      const { area, left, start } = pan.current;
      area.scrollLeft = left + start - event.clientX;
      return;
    }
    const start = gesture.current;
    if (!start || !pointers.current.has(event.pointerId)) return;
    const position = point(event);
    pointers.current.set(event.pointerId, position);
    const [distance, angle] = delta();
    const pin = start.pin;
    if (
      !editing &&
      !start.distance &&
      Math.hypot(position[0] - start.origin[0], position[1] - start.origin[1]) <
        5
    )
      return;
    setEditing(
      patch(
        pin,
        start.distance
          ? {
              width: Math.max(65, (pin.width * distance) / start.distance),
              angle: pin.angle + ((angle - start.angle) * 180) / Math.PI,
            }
          : {
              x: pin.x + position[0] - start.origin[0],
              y: pin.y + position[1] - start.origin[1],
            },
      ),
    );
  }
  function up() {
    pan.current = null;
    if (editing) commit(editing);
    else if (gesture.current) {
      const pin = gesture.current.pin;
      if (pin.asset || pin.work) setZoom(pin.asset || pin.work || "");
    }
    gesture.current = null;
    pointers.current.clear();
  }
  async function exportWall() {
    const output = canvas(1, 1);
    render(output, base, board, items, images.current, "", 2);
    download(await blobOf(output), "Memora-" + board.title + ".png");
  }
  const tool = (
    label: string,
    icon: React.ReactNode,
    action: () => void,
    disabled = false,
  ) => (
    <button
      title={t(label)}
      aria-label={t(label)}
      disabled={disabled}
      onClick={action}
    >
      {icon}
    </button>
  );
  const toggle = (name: string) => {
    setPanel(panel === name ? "" : name);
    setSelected("");
  };
  const audioInput = useRef<HTMLInputElement>(null);
  const busy = board.pins.some(
    (pin) => pin.work && !images.current.has(pin.work),
  );
  return (
    <>
      <div className="wall-top" hidden={show}>
        {menu}
        {tool("编辑", <Pencil />, () => {
          const title = prompt(t("编辑"), board.title)?.trim();
          if (title) commit({ ...board, title });
        })}
        {tool("切换主题", board.night ? <Sun /> : <Moon />, () =>
          commit({ ...board, night: !board.night }),
        )}
        {tool("光影", <Lightbulb />, () =>
          commit({ ...board, light: !board.light }),
        )}
        {tool("沉浸展示", <Maximize />, () => {
          setShow(true);
          setPanel("");
          setSelected("");
          document
            .querySelector(".studio")
            ?.requestFullscreen?.()
            .catch(() => {});
        })}
      </div>
      {show && (
        <button
          className="leave"
          title={t("退出展示")}
          onClick={() => {
            setShow(false);
            if (document.fullscreenElement) document.exitFullscreen();
          }}
        >
          <X />
        </button>
      )}
      <div className={"wall-space " + (board.room ? "room" : "")}>
        <div
          className={"stage " + (board.sage ? "sage" : "")}
          style={
            board.room
              ? {
                  backgroundImage: roomURL
                    ? "url(" + roomURL + ")"
                    : "linear-gradient(#efeee9 80%,#bd9e7d)",
                }
              : { display: "contents" }
          }
        >
          <canvas
            aria-label={board.title}
            ref={surface}
            style={{ aspectRatio: wide + "/" + tall }}
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          {board.room && (
            <>
              {board.light && <div className="leaf-glow" />}
              <div
                className={roomURL ? "desk-hit" : "desk-hit fallback"}
                hidden={show}
              >
                <button title={t("便签")} onClick={() => note()} />
                <button title={t("装饰")} onClick={() => toggle("装饰")} />
                <button title={t("音乐")} onClick={() => toggle("音乐")} />
                <button
                  title={t("添加作品")}
                  onClick={() => toggle("添加作品")}
                />
                <button title={t("排版")} onClick={() => toggle("排版")} />
                <button
                  title={t("撤销")}
                  onClick={() => history(true)}
                  disabled={!undo.current.length}
                />
                <button
                  title={t("重做")}
                  onClick={() => history(false)}
                  disabled={!redo.current.length}
                />
                <button
                  title={t("下载图片")}
                  onClick={() => exportWall().catch(fail)}
                  disabled={busy}
                />
              </div>
              <button
                className="sage-switch"
                aria-label={t("切换主题")}
                onClick={() => commit({ ...board, sage: !board.sage })}
              />
              <div className="side-light">
                <button
                  title={t("沉浸展示")}
                  onClick={() => {
                    setShow(true);
                    setSelected("");
                    setPanel("");
                  }}
                />
                <button
                  title={t("光影")}
                  onClick={() => commit({ ...board, light: !board.light })}
                />
              </div>
            </>
          )}
        </div>
      </div>
      <div className="music-sheet" hidden={panel !== "音乐" || show}>
        <div className="row">
          <strong>{t("音乐")}</strong>
          <button className="ml-auto" onClick={() => setPanel("")}>
            <X />
          </button>
        </div>
        <Player
          local={audio}
          open={panel === "音乐"}
          choose={() => audioInput.current?.click()}
        />
      </div>
      <input
        hidden
        type="file"
        accept="audio/*"
        ref={audioInput}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            await tracks.put({ id: board.id, blob: file });
            save({ ...board, music: file.name + "-" + uid() });
          } catch {
            fail();
          }
        }}
      />
      {!show && (
        <div className="wall-controls">
          {focus && (
            <div className="adjust">
              <label>
                {t("缩放")}
                <input
                  type="range"
                  min={55}
                  max={wide * 0.9}
                  value={focus.width}
                  onChange={(event) =>
                    commit(patch(focus, { width: +event.target.value }))
                  }
                />
              </label>
              <label>
                {t("旋转")}
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={focus.angle}
                  onChange={(event) =>
                    commit(patch(focus, { angle: +event.target.value }))
                  }
                />
              </label>
              {focus.work &&
                tool("查看", <ZoomIn />, () => setZoom(focus.work!))}
              {focus.note && tool("编辑", <Pencil />, () => note(focus))}
              {tool("置顶", <Layers />, () =>
                commit({
                  ...board,
                  pins: [...board.pins.filter((pin) => pin !== focus), focus],
                }),
              )}
              {tool("取下", <Trash2 />, () => {
                commit({
                  ...board,
                  pins: board.pins.filter((pin) => pin !== focus),
                });
                setSelected("");
              })}
              {tool("关闭", <X />, () => setSelected(""))}
            </div>
          )}
          {panel && panel !== "音乐" && (
            <div className="wall-panel">
              <div className="row">
                <strong>
                  {t(
                    panel === "便签"
                      ? "写便签"
                      : panel === "装饰"
                        ? "挑选装饰"
                        : panel,
                  )}
                </strong>
                <button
                  className="ml-auto"
                  onClick={() => {
                    setPanel("");
                    clear();
                  }}
                >
                  <X />
                </button>
              </div>
              {panel === "添加作品" && (
                <>
                  <div className="wall-strip">
                    {items
                      .filter(
                        (item) =>
                          !item.id.startsWith("sample") ||
                          !items.some(
                            (record) => !record.id.startsWith("sample"),
                          ),
                      )
                      .map((item) => (
                        <Thumb
                          key={item.id}
                          item={item}
                          selected={picks.includes(item.id)}
                          pinned={board.pins.some(
                            (pin) => pin.work === item.id,
                          )}
                          toggle={() =>
                            setPicks(
                              picks.includes(item.id)
                                ? picks.filter((id) => id !== item.id)
                                : [...picks, item.id],
                            )
                          }
                        />
                      ))}
                  </div>
                  <button
                    className="primary"
                    disabled={!picks.length}
                    onClick={attach}
                  >
                    <Check />
                    {t("展示到拾光墙")} · {picks.length}
                  </button>
                </>
              )}
              {panel === "便签" && (
                <Notes
                  original={noteTarget}
                  submit={(changes) => {
                    if (noteTarget) {
                      commit(patch(noteTarget, changes));
                      setPanel("");
                    } else
                      add({
                        id: uid(),
                        x: wide / 2,
                        y: tall / 2,
                        width: 212,
                        angle: -3,
                        ...changes,
                      });
                  }}
                />
              )}
              {panel === "装饰" && (
                <Stickers
                  add={(asset) =>
                    add({
                      id: uid(),
                      asset,
                      width: 122,
                      x: wide / 2,
                      y: tall / 2,
                      angle: -4,
                    })
                  }
                />
              )}
              {panel === "排版" && (
                <div className="row flex-wrap">
                  {["随性散落", "整齐陈列", "时间轨迹", "中心聚焦"].map(
                    (label, index) => (
                      <button
                        key={label}
                        onClick={() => {
                          commit(arrange(board, items, index));
                          setPanel("");
                        }}
                      >
                        {t(label)}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {zoom && (
        <div className="overlay" onClick={() => setZoom("")}>
          <section onClick={(event) => event.stopPropagation()}>
            <div className="row">
              <strong>
                {t(
                  photos[Number(zoom.slice(4))] ||
                    items.find((item) => item.id === zoom)?.city ||
                    "查看",
                )}
              </strong>
              <button className="ml-auto" onClick={() => setZoom("")}>
                <X />
              </button>
            </div>
            <img
              alt={t("查看")}
              src={(
                stock.get(zoom.replace("shot", "full")) ||
                stock.get(zoom) ||
                images.current.get(zoom)
              )?.toDataURL()}
            />
            {!show && focus && (
              <div className="row justify-between">
                <button
                  onClick={() => {
                    commit({
                      ...board,
                      pins: board.pins.filter((pin) => pin.id !== selected),
                    });
                    setZoom("");
                    setSelected("");
                  }}
                >
                  {t("从板上取下")}
                </button>
                <button onClick={() => setZoom("")}>{t("调整")}</button>
                <button
                  className="primary"
                  onClick={() => {
                    commit({
                      ...board,
                      pins: [
                        ...board.pins.filter((pin) => pin.id !== selected),
                        focus,
                      ],
                    });
                    setZoom("");
                  }}
                >
                  {t("移到最上层")}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
function Thumb({
  item,
  selected,
  pinned,
  toggle,
}: {
  item: Piece;
  selected: boolean;
  pinned: boolean;
  toggle: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    draw(ref.current!, item, 160, undefined, undefined, true).catch(() => {});
  }, [item]);
  return (
    <button
      disabled={pinned}
      aria-label={item.city || item.date}
      aria-pressed={selected}
      onClick={toggle}
    >
      <canvas ref={ref} />
      {(selected || pinned) && <Check />}
    </button>
  );
}
