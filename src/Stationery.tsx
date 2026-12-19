import React, { useState, useEffect, useRef } from "react";
import { Play, Pause } from "lucide-react";
import { colors, labels, palette, shapes, stock } from "./scene";
import { t, language } from "./locale";
import type { Pin } from "./board";
export function Notes({
  original,
  submit,
}: {
  original?: Pin;
  submit: (pin: Partial<Pin>) => void;
}) {
  const [text, setText] = useState(original?.note ?? "");
  const [shape, setShape] = useState(original?.shape ?? 1);
  const [pattern, setPattern] = useState(original?.pattern ?? 0);
  const [tint, setTint] = useState(original?.tint ?? 0);
  const width = [170, 226, 295, 315, 180][shape];
  return (
    <>
      <div className="letter">
        <div className="wood">
          <textarea
            autoFocus
            maxLength={100}
            placeholder={t("记下这一刻…")}
            className={"sheet texture" + pattern}
            value={text}
            style={{
              backgroundColor: colors[tint],
              width: ["53%", "72%", "89%", "92%", "59%"][shape],
              aspectRatio: 1 / shapes[shape],
            }}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <div>
          <h3>{t("纸型")}</h3>
          <div className="sizes">
            {["小号", "标准", "大号", "横宽", "竖长"].map((label, pos) => (
              <button
                key={pos}
                aria-pressed={pos === shape}
                onClick={() => setShape(pos)}
              >
                <i
                  style={{
                    width: [15, 19, 24, 29, 15][pos],
                    aspectRatio: 1 / shapes[pos],
                  }}
                />
                {t(label)}
              </button>
            ))}
          </div>
          <h3>{t("底纹")}</h3>
          <div className="patterns">
            {["横线", "方格", "点阵", "素纸", "格纹", "信笺"].map(
              (label, pos) => (
                <button
                  key={pos}
                  aria-pressed={pos === pattern}
                  onClick={() => setPattern(pos)}
                >
                  <i className={"texture" + pos} />
                  {t(label)}
                </button>
              ),
            )}
          </div>
          <h3>{t("纸色")}</h3>
          <div className="tints">
            {colors.map((color, pos) => (
              <button
                key={pos}
                aria-label={color}
                style={{ background: color }}
                aria-pressed={pos === tint}
                onClick={() => setTint(pos)}
              />
            ))}
          </div>
        </div>
      </div>
      <button
        className="primary mt-4 ml-auto"
        disabled={!text.trim()}
        onClick={() => submit({ note: text, tint, pattern, shape, width })}
      >
        {t("贴到板上")}
      </button>
    </>
  );
}
export function Stickers({ add }: { add: (asset: string) => void }) {
  const [group, setGroup] = useState(-1);
  return (
    <>
      <div className="palette">
        {["全部", "旧纸棕", "海盐蓝", "鼠尾草绿", "砖红", "蜂蜜黄"].map(
          (name, index) => (
            <button
              key={name}
              aria-pressed={index === group + 1}
              onClick={() => setGroup(index - 1)}
            >
              {index > 0 && <i style={{ background: palette[index - 1] }} />}
              {t(name)}
            </button>
          ),
        )}
      </div>
      <div className="sticker-grid">
        {labels.map((label, index) =>
          group < 0 || index % 5 === group ? (
            <button key={label} onClick={() => add("st" + index)}>
              <img src={stock.get("st" + index)?.toDataURL()} />
              {language === "zh" ? label : index + 1}
            </button>
          ) : null,
        )}
      </div>
    </>
  );
}
function song(track: number) {
  const rate = 16000,
    length = rate * (track ? 115 : 121);
  const data = new ArrayBuffer(44 + length * 2),
    header = new DataView(data);
  function tag(offset: number, text: string) {
    Array.from(text).forEach((char, index) =>
      header.setUint8(offset + index, char.charCodeAt(0)),
    );
  }
  tag(0, "RIFF");
  tag(8, "WAVEfmt ");
  tag(36, "data");
  for (const [offset, value] of [
    [4, data.byteLength - 8],
    [16, 16],
    [20, 65537],
    [24, rate],
    [28, rate * 2],
    [32, 1048578],
    [40, length * 2],
  ])
    header.setUint32(offset, value, true);
  const pcm = new Int16Array(data, 44);
  const step = track ? 0.6 : 0.75;
  for (let beat = 0; beat * step < length / rate - 3; beat++) {
    const root = (track ? [50, 47, 43, 45] : [48, 43, 45, 41])[
      Math.floor(beat / 8) % 4
    ];
    const key =
      root +
      [0, 7, 12, 16, 19, 14, 12, 7][beat % 8] +
      (track ? 7 : 0) +
      (beat % 16 === 4 ? 5 : 0);
    const frequency = 2 * Math.PI * 440 * 2 ** ((key - 69) / 12);
    for (let pos = 0; pos < rate * 3; pos++) {
      const time = pos / rate,
        phase = time * frequency;
      const tone =
        Math.sin(phase) +
        0.24 * Math.sin(phase * 2.002) +
        0.12 * Math.sin(phase * (track ? 3.97 : 3));
      pcm[beat * step * rate + pos] +=
        tone *
        5500 *
        Math.min(1, time * 65) *
        Math.exp(-time * (track ? 3.1 : 2)) *
        (1 - time / 3);
    }
  }
  return URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
}
export function Player({
  local,
  choose,
  open,
}: {
  local: string;
  choose: () => void;
  open: boolean;
}) {
  const [track, setTrack] = useState(0),
    [playing, setPlaying] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const urls = useRef<string[]>([]);
  const [src, setSrc] = useState("");
  function play(index: number) {
    const next = index === 2 ? local : (urls.current[index] ??= song(index));
    const audio = player.current!;
    if (audio.src !== next) {
      audio.src = next;
      setSrc(next);
      setTrack(index);
    } else if (!audio.paused) {
      audio.pause();
      return;
    }
    audio.play().catch(() => setPlaying(false));
  }
  useEffect(() => {
    if (local) play(2);
  }, [local]);
  useEffect(
    () => () => urls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );
  return (
    <div hidden={!open} className="songs">
      {[
        t("窗边微光"),
        t("潮声慢慢"),
        ...(local ? [t("选择本地音乐")] : []),
      ].map((name, index) => (
        <button
          key={index}
          aria-pressed={index === track}
          onClick={() => play(index)}
        >
          <img
            src={stock.get(index ? "full5" : "full0")?.toDataURL("image/jpeg")}
          />
          {name}
          <span className="ml-auto">{["2:01", "1:55", ""][index]}</span>
          {playing && track === index ? <Pause /> : <Play />}
        </button>
      ))}
      <audio
        controls
        ref={player}
        data-track={src}
        onEnded={() => play(track === 0 ? 1 : 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button className="primary" onClick={choose}>
        {t("选择本地音乐")}
      </button>
    </div>
  );
}
