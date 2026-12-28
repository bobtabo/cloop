/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError, type ErrorDescription, type FieldError, networkError } from '@cloop/api';
import { useState } from 'react';

import { useApi } from '@/features/auth';
import { useActive } from '@/shared/hooks/useActive';
import type { ItemForm } from '@/features/closet';

import { analyzeImages, uploadImages } from '../lib/analysis';
import type { DetectedItem, SelectedImage } from '../types';
import { type AnalysisPhase, MAX_IMAGES, MAX_REGISTER_ITEMS, type RegistrationStep } from '../types/registration-flow';
import { useImageSelection } from './useImageSelection';
import { useItemRegister } from './useItemRegister';

export {
  type AnalysisPhase,
  MAX_IMAGES,
  MAX_REGISTER_ITEMS,
  NOTHING_DETECTED,
  type RegistrationStep,
} from '../types/registration-flow';

/** 登録の流れの状態と操作。 */
export type Registration = {
  step: RegistrationStep;
  /** 登録方法の選択に戻したときなどの案内。 */
  notice: string | null;
  images: readonly SelectedImage[];
  addImages: (files: readonly File[]) => void;
  removeImage: (id: string) => void;
  /** 画像を送り、解析を始めます。 */
  analyze: () => void;
  phase: AnalysisPhase;
  /** 解析の失敗（再実行できる）。 */
  analysisError: ErrorDescription | null;
  /** 何も検出できなかったか。 */
  nothingDetected: boolean;
  detected: readonly DetectedItem[];
  selected: readonly number[];
  toggleSelected: (index: number) => void;
  confirmSelection: () => void;
  forms: readonly ItemForm[];
  setForm: (index: number, form: ItemForm) => void;
  /** 登録対象ごとの項目のエラー（forms と同じ順）。 */
  fieldErrors: readonly (readonly FieldError[])[];
  register: () => void;
  registering: boolean;
  registerError: ErrorDescription | null;
  registeredCount: number;
  /** 段階を戻ります（登録方法の選択から選び直すなど）。 */
  goTo: (step: RegistrationStep) => void;
  /** はじめからやり直します（続けて登録する）。 */
  restart: (notice?: string | null) => void;
};

const TOO_MANY_IMAGES = `画像は ${MAX_IMAGES} 枚まで選べます。${MAX_IMAGES} 枚を超えた分は追加していません。`;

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
 * アイテム登録の流れ（画像の選択 → 縮小・アップロード → AI 画像解析 → 登録対象の選択 → 確認・編集 → 一括登録）の状態を持ちます（#41）。
 * 画像の選択・登録対象の入力と登録は、それぞれのフックが持ち、ここでは段階と解析をまとめます。
 * - 画像は長辺を縮めた JPEG にしてから、署名付き URL（POST）で一時領域に送ります（#24）
 * - 解析はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - 登録は冪等キーを付けて送ります。
 *   通信が切れて結果が分からないときは、同じキーで送り直します
 *
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useRegistration(): Registration {
  const api = useApi();
  const [step, setStep] = useState<RegistrationStep>('method');
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<AnalysisPhase>('upload');
  const [analysisError, setAnalysisError] = useState<ErrorDescription | null>(null);
  const [nothingDetected, setNothingDetected] = useState(false);
  const [imageKeys, setImageKeys] = useState<string[] | null>(null);
  const [detected, setDetected] = useState<DetectedItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  // 画面を離れたら、解析の問い合わせをやめる
  const active = useActive();

  const selection = useImageSelection();
  const items = useItemRegister(api, active, {
    /** 登録できたら、完了の画面に進みます。 */
    onRegistered: () => setStep('complete'),
    /**
     * 一時領域の画像がなくなっていたら、案内を出して、はじめからやり直します。
     *
     * @param message - 出す案内
     */
    onImageGone: (message) => restart(message),
  });

  /**
   * 画像を送り（送っていなければ）、解析して、登録対象の選択に進みます。
   *
   * @param images - 選んだ画像
   */
  const analyzeAll = async (images: readonly SelectedImage[]) => {
    let keys = imageKeys;
    if (!keys) {
      setPhase('upload');
      const uploaded = await uploadImages(api, images);
      if (!uploaded.ok) {
        if (active.current) setAnalysisError(uploaded.error);
        return;
      }
      keys = uploaded.keys;
      setImageKeys(keys);
    }
    // 送っているあいだに画面を離れたら、解析を始めない
    if (!active.current) return;
    setPhase('analyze');
    const analysis = await analyzeImages(api, keys, () => active.current);
    // 画面を離れたら、何もしない
    if (!active.current || (!analysis.ok && !analysis.error)) return;
    if (!analysis.ok) {
      // 一時領域の画像がない（有効期限切れなど）ときは、送り直す
      if (analysis.error?.action === 'reselectImage') setImageKeys(null);
      setAnalysisError(analysis.error);
      return;
    }
    if (analysis.items.length === 0) return setNothingDetected(true);
    setDetected(analysis.items);
    // 解析し直したら、前の解析から作った入力欄は使わない
    items.forget();
    // 一度に登録できる件数まで、はじめから選んでおく
    setSelected(analysis.items.slice(0, MAX_REGISTER_ITEMS).map((_, index) => index));
    setStep('select');
  };

  /**
   * 選んだ画像・解析の結果・入力を消し、はじめからやり直します。
   *
   * @param message - 出す案内
   */
  const restart = (message: string | null = null) => {
    selection.clear();
    setImageKeys(null);
    setDetected([]);
    setSelected([]);
    items.reset();
    setAnalysisError(null);
    setNothingDetected(false);
    setNotice(message);
    setStep('method');
  };

  return {
    step,
    notice,
    images: selection.images,
    /**
     * 画像を追加し、画像の確認に進みます（上限を超えた分は追加せず、案内を出します）。
     *
     * @param files - 選んだファイル
     */
    addImages: (files: readonly File[]) => {
      const added = selection.add(files);
      setNotice(added.overflow ? TOO_MANY_IMAGES : null);
      // 選んだ画像が変わったら、送り直す
      setImageKeys(null);
      if (added.count > 0) setStep('confirm');
    },
    /**
     * 画像を外します（すべて外したら、登録方法の選択に戻ります）。
     *
     * @param id - 外す画像の ID
     */
    removeImage: (id: string) => {
      setImageKeys(null);
      if (selection.remove(id) === 0) setStep('method');
    },
    /** 選んだ画像を解析します。 */
    analyze: () => {
      setStep('analyzing');
      setAnalysisError(null);
      setNothingDetected(false);
      void analyzeAll(selection.images).catch(() => {
        if (active.current) setAnalysisError(describeApiError(networkError()));
      });
    },
    phase,
    analysisError,
    nothingDetected,
    detected,
    selected,
    /**
     * 登録の対象を、選ぶ・外すを切り替えます。
     *
     * @param index - 検出アイテムの位置
     */
    toggleSelected: (index: number) => setSelected((current) => toggleIndex(current, index)),
    /** 選んだ検出アイテムで入力欄を作り、入力の確認に進みます。 */
    confirmSelection: () => {
      items.prepare(detected, selected);
      setStep('edit');
    },
    forms: items.forms,
    setForm: items.setForm,
    fieldErrors: items.fieldErrors,
    /** 選んだアイテムを登録します。 */
    register: () => items.register(detected, selected),
    registering: items.registering,
    registerError: items.registerError,
    registeredCount: items.registeredCount,
    goTo: setStep,
    restart,
  };
}
