/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorDescription, FieldError } from '@cloop/api';
import { createContext, type ReactNode, useContext, useState } from 'react';

import { useApi } from '@/features/auth';
import type { ItemDetail, ItemForm } from '@/features/closet';
import { useMounted } from '@/shared/hooks/useMounted';

import { type DetectedItem, MAX_PHOTOS, MAX_REGISTER_ITEMS, type PhotoSource, type RegistrationPhoto } from '../types';
import { type AnalysisState, useRegistrationAnalysis } from './useRegistrationAnalysis';
import { type RegisterResult, useRegistrationItems } from './useRegistrationItems';

export type { AnalysisState } from './useRegistrationAnalysis';
export type { RegisterResult } from './useRegistrationItems';

/** 何も検出できなかったときの案内。 */
export const NOTHING_DETECTED = '服を検出できませんでした。服がはっきり写った画像を選び直してください。';
/** 選べる枚数を超えたときの案内。 */
export const TOO_MANY_PHOTOS = `画像は ${MAX_PHOTOS} 枚まで選べます。${MAX_PHOTOS} 枚を超えた分は追加していません。`;

type Registration = {
  source: PhotoSource | null;
  photos: RegistrationPhoto[];
  /** 登録方法の選択に戻したときなどの案内 */
  notice: string | null;
  /** 画像を選び直す（source から登録を始め直す） */
  setPhotos: (source: PhotoSource, photos: RegistrationPhoto[]) => void;
  /** 画像を追加する（上限を超えた分は追加せず、案内を出す） */
  addPhotos: (photos: RegistrationPhoto[]) => void;
  removePhoto: (id: string) => void;
  analysis: AnalysisState;
  /** 画像を JPEG にして送り、解析のジョブを待ちます（送った画像が変わっていなければ、送り直さない） */
  analyze: () => void;
  /** 解析を待つのをやめる（解析中の画面を離れたとき） */
  cancelAnalysis: () => void;
  detected: DetectedItem[];
  /** 検出アイテムの画像（送った画像の端末の URI、無ければ、解析が返した URL） */
  imageOf: (item: DetectedItem) => string | undefined;
  /** 登録対象として選んだ検出アイテムの位置（検出順） */
  selected: number[];
  toggleSelected: (index: number) => void;
  /** 選んだもので、確認・編集の入力欄を作る（選んだものが同じなら、直した内容を残す） */
  confirmSelection: () => void;
  forms: ItemForm[];
  setField: (index: number, key: keyof ItemForm, value: string) => void;
  /** 登録対象ごとの項目のエラー（forms と同じ順） */
  fieldErrors: FieldError[][];
  register: () => Promise<RegisterResult>;
  registering: boolean;
  registerError: ErrorDescription | null;
  /** 登録したアイテム（完了画面に出す） */
  registered: ItemDetail[];
  /** はじめからやり直す（続けて登録する・画像の期限が切れたとき） */
  reset: (notice?: string | null) => void;
};

const RegistrationContext = createContext<Registration | null>(null);

/**
 * 登録対象の位置を、選ぶ・外すを切り替えます。
 * 一度に登録できる件数を超えては選べません。
 *
 * @param current - 選んでいる位置
 * @param index - 切り替える位置
 * @returns 切り替えた後の位置（昇順）
 */
const toggleIndex = (current: number[], index: number) => {
  if (current.includes(index)) return current.filter((value) => value !== index);
  if (current.length >= MAX_REGISTER_ITEMS) return current;
  return [...current, index].sort((a, b) => a - b);
};

/**
 * アイテム登録の流れ（撮影・画像の選択 → 縮小・アップロード → AI 画像解析 → 登録対象の選択 → 確認・編集 → 一括登録）の状態を、
 * 登録の画面のあいだで持つコンポーネントです（#41）。
 * 解析・登録対象の入力と登録は、それぞれのフックが持ち、ここでは画像と登録対象の選択をまとめます。
 * - 画像は長辺を縮めた JPEG にしてから、署名付き URL（POST）で一時領域に送ります（#24）
 * - 解析はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - 登録は冪等キーを付けて送ります。
 *   通信が切れて結果が分からないときは、同じキーで送り直します
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function RegistrationProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const isMounted = useMounted();
  const [source, setSource] = useState<PhotoSource | null>(null);
  const [photos, setPhotoList] = useState<RegistrationPhoto[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [detected, setDetected] = useState<DetectedItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const items = useRegistrationItems(api, isMounted);
  const analysis = useRegistrationAnalysis(api, isMounted, (found) => {
    items.clear();
    setDetected(found);
    // 一度に登録できる件数まで、はじめから選んでおく
    setSelected(found.slice(0, MAX_REGISTER_ITEMS).map((_, index) => index));
  });

  /**
   * 画像を変え、解析の結果と送った画像を使わないようにします。
   *
   * @param next - 新しい画像
   */
  const changePhotos = (next: RegistrationPhoto[]) => {
    analysis.reset();
    setPhotoList(next);
  };

  /**
   * 画像・解析の結果・入力を消し、はじめからやり直します。
   *
   * @param message - 出す案内
   */
  const reset = (message: string | null = null) => {
    analysis.reset();
    setSource(null);
    setPhotoList([]);
    setDetected([]);
    setSelected([]);
    items.clear();
    items.clearRegistered();
    setNotice(message);
  };

  const value: Registration = {
    source,
    photos,
    notice,
    /**
     * 画像を選び直し、登録を始め直します（上限を超えた分は除き、案内を出します）。
     *
     * @param next - 画像の取り方
     * @param list - 画像
     */
    setPhotos: (next, list) => {
      reset();
      setSource(next);
      const kept = list.slice(0, MAX_PHOTOS);
      setNotice(list.length > kept.length ? TOO_MANY_PHOTOS : null);
      changePhotos(kept);
    },
    /**
     * 画像を追加します（同じ画像は足さず、上限を超えた分は除いて案内を出します）。
     *
     * @param list - 画像
     */
    addPhotos: (list) => {
      // 同じ画像（同じ URI）は、二度は足さない
      const seen = new Set(photos.map((photo) => photo.uri));
      const fresh = list.filter((photo) => !seen.has(photo.uri) && (seen.add(photo.uri), true));
      const room = MAX_PHOTOS - photos.length;
      setNotice(fresh.length > room ? TOO_MANY_PHOTOS : null);
      if (room > 0 && fresh.length > 0) changePhotos([...photos, ...fresh.slice(0, room)]);
    },
    /**
     * 画像を外します。
     *
     * @param id - 外す画像の ID
     */
    removePhoto: (id) => {
      changePhotos(photos.filter((photo) => photo.id !== id));
      // 減らしたら、上限を超えた旨の案内は消す
      setNotice(null);
    },
    analysis: analysis.analysis,
    /** 選んだ画像を解析します。 */
    analyze: () => analysis.analyze(photos),
    cancelAnalysis: analysis.cancel,
    detected,
    /**
     * 検出アイテムの画像を返します（送った画像の端末の URI、無ければ、解析が返した URL）。
     *
     * @param item - 検出アイテム
     * @returns 画像の URI
     */
    imageOf: (item) => {
      const { uploaded } = analysis;
      const key = item.image_keys[0];
      const index = key && uploaded ? uploaded.keys.indexOf(key) : -1;
      const photoId = index >= 0 ? uploaded?.photoIds[index] : undefined;
      return photos.find((photo) => photo.id === photoId)?.uri ?? item.image_urls?.[0];
    },
    selected,
    /**
     * 登録の対象を、選ぶ・外すを切り替えます。
     *
     * @param index - 検出アイテムの位置
     */
    toggleSelected: (index) => setSelected((current) => toggleIndex(current, index)),
    /** 選んだ検出アイテムで、確認・編集の入力欄を作ります。 */
    confirmSelection: () => items.prepare(detected, selected),
    forms: items.forms,
    setField: items.setField,
    fieldErrors: items.fieldErrors,
    /**
     * 選んだアイテムを登録します（画像がなくなっていたら、はじめからやり直します）。
     *
     * @returns 登録の結果
     */
    register: async () => {
      const result = await items.register(detected, selected);
      if (!('gone' in result)) return result;
      reset(result.gone);
      return { ok: false, errorIndex: null };
    },
    registering: items.registering,
    registerError: items.registerError,
    registered: items.registered,
    reset,
  };

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

/**
 * 登録の流れの状態と操作を返します（RegistrationProvider の中で使います）。
 *
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useRegistration(): Registration {
  const registration = useContext(RegistrationContext);
  if (!registration) throw new Error('useRegistration は RegistrationProvider の中で使う');
  return registration;
}
