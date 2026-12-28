/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, RotateCcw } from "lucide-react";

/** 画面の枠の色（機能ごと） */
export type Accent = "slate" | "indigo" | "emerald" | "amber" | "rose" | "cyan" | "violet";

const accents: Record<Accent, { border: string; title: string; note: string }> = {
  slate: { border: "border-slate-500", title: "text-slate-900", note: "bg-slate-50 text-slate-800" },
  indigo: { border: "border-indigo-500", title: "text-indigo-900", note: "bg-indigo-50 text-indigo-900" },
  emerald: { border: "border-emerald-500", title: "text-emerald-900", note: "bg-emerald-50 text-emerald-900" },
  amber: { border: "border-amber-500", title: "text-amber-900", note: "bg-amber-50 text-amber-900" },
  rose: { border: "border-rose-500", title: "text-rose-900", note: "bg-rose-50 text-rose-900" },
  cyan: { border: "border-cyan-500", title: "text-cyan-900", note: "bg-cyan-50 text-cyan-900" },
  violet: { border: "border-violet-500", title: "text-violet-900", note: "bg-violet-50 text-violet-900" },
};

type ScreenProps = {
  title: string;
  /** ルート（例: /suggest） */
  path?: string;
  image: string;
  accent: Accent;
  /** 画面での主な操作・補足 */
  note?: ReactNode;
  /** 大きく表示する（起点の画面） */
  large?: boolean;
};

/**
 * 画面のキャプチャのコンポーネントです。
 *
 * @param props - 画面名・パス・画像・色・補足・大きく表示するか
 * @returns 描画する要素
 */
export function Screen({ title, path, image, accent, note, large = false }: ScreenProps) {
  const style = accents[accent];
  return (
    <div className={`shrink-0 bg-white border-4 ${style.border} rounded-lg p-3 shadow-lg ${large ? "w-60" : "w-48"}`}>
      <div className="text-center mb-2">
        <div className={`font-bold ${style.title} ${large ? "text-lg" : "text-sm"}`}>{title}</div>
        {path && <div className="text-xs text-gray-500 font-mono">{path}</div>}
      </div>
      <img src={image} alt={`${title}画面`} className="w-full h-auto rounded" loading="lazy" />
      {note && <div className={`mt-2 p-2 rounded text-xs leading-relaxed ${style.note}`}>{note}</div>}
    </div>
  );
}

/**
 * 横向きの遷移のコンポーネントです（label は遷移の契機）。
 *
 * @param props - 遷移の契機・文字色
 * @returns 描画する要素
 */
export function Next({ label, tone = "text-indigo-600" }: { label: string; tone?: string }) {
  return (
    <div className="shrink-0 self-center flex flex-col items-center gap-1 w-24">
      <ArrowRight className={tone} size={32} strokeWidth={3} />
      <div className={`text-xs font-semibold text-center leading-snug ${tone}`}>{label}</div>
    </div>
  );
}

/**
 * 縦向きの遷移のコンポーネントです。
 *
 * @param props - 遷移の契機・文字色
 * @returns 描画する要素
 */
export function Down({ label, tone = "text-indigo-600" }: { label: string; tone?: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <ArrowDown className={tone} size={28} strokeWidth={3} />
      <div className={`text-xs font-semibold text-center ${tone}`}>{label}</div>
    </div>
  );
}

/**
 * 同じ画面に戻る操作（再提案など）のコンポーネントです。
 *
 * @param props - 操作の名前
 * @returns 描画する要素
 */
export function Loop({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-1 text-xs font-semibold text-rose-600">
      <RotateCcw size={16} strokeWidth={2.5} />
      {label}
    </div>
  );
}

/**
 * 起点・終点などの、文字だけの枠のコンポーネントです。
 *
 * @param props - 見出し・説明・色
 * @returns 描画する要素
 */
export function Point({ title, description, accent }: { title: string; description?: string; accent: Accent }) {
  const style = accents[accent];
  return (
    <div className={`shrink-0 self-center bg-white border-2 ${style.border} rounded-lg px-4 py-3 w-40 text-center`}>
      <div className={`font-bold text-sm ${style.title}`}>{title}</div>
      {description && <div className="text-xs text-gray-600 mt-1">{description}</div>}
    </div>
  );
}

type SectionProps = {
  title: string;
  /** 起点（どこから入るか） */
  entry?: string;
  accent: Accent;
  children: ReactNode;
};

/**
 * 機能ごとのまとまりのコンポーネントです。
 * 横に長いフローは、折り返して表示します。
 *
 * @param props - 見出し・入り口・色・中身
 * @returns 描画する要素
 */
export function Section({ title, entry, accent, children }: SectionProps) {
  const style = accents[accent];
  return (
    <section className="w-full">
      <div className="flex items-baseline gap-3 mb-3">
        <h2 className={`text-xl font-bold ${style.title}`}>{title}</h2>
        {entry && <div className="text-sm text-gray-600">{entry}</div>}
      </div>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-6">{children}</div>
    </section>
  );
}

/**
 * 矢印と遷移先をひとまとまりにするコンポーネントです（折り返しても、矢印が遷移先と離れないようにします）。
 *
 * @param props - 矢印と遷移先
 * @returns 描画する要素
 */
export function Step({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-2">{children}</div>;
}
