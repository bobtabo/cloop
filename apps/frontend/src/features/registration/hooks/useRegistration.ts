/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import {
  apiErrorOf,
  createIdempotencyKey,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  jobErrorMessages,
  networkError,
} from '@cloop/api';
import { useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import {
  type ItemAttributes,
  type ItemForm,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '@/features/closet';

import { toJpeg } from '../lib/jpeg';
import { uploadImage } from '../lib/upload';
import type { DetectedItem, SelectedImage } from '../types';

/** 一度に選べる画像の枚数の上限（解析・登録の API の上限）。 */
export const MAX_IMAGES = 10;

/** ジョブの状態を問い合わせる間隔（ミリ秒）。 */
export const POLL_INTERVAL_MS = 2000;

/** 一度に登録できる件数（登録の API の上限）。 */
export const MAX_REGISTER_ITEMS = 10;

/** ジョブの完了を待つ上限（ミリ秒）。この時間がたっても完了しなければ、失敗として再実行できるようにします。 */
export const POLL_TIMEOUT_MS = 3 * 60 * 1000;

/** 登録の流れの段階（#41。登録方法の選択 → 画像の確認 → 解析中 → 登録対象の選択 → 情報の確認・編集 → 登録完了）。 */
export type RegistrationStep = 'method' | 'confirm' | 'analyzing' | 'select' | 'edit' | 'complete';

/** 解析中の段階。 */
export type AnalysisPhase = 'upload' | 'analyze';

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

/** 何も検出できなかったときの案内。 */
export const NOTHING_DETECTED = '服を検出できませんでした。服がはっきり写った画像を選び直してください。';
const TOO_MANY_IMAGES = `画像は ${MAX_IMAGES} 枚まで選べます。${MAX_IMAGES} 枚を超えた分は追加していません。`;
const IMAGE_UNREADABLE = '画像を読み込めませんでした。別の画像を選んでください。';
const ANALYSIS_TIMEOUT = '解析に時間がかかっています。もう一度お試しください。';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * アイテム登録の流れ（画像の選択 → 縮小・アップロード → AI 画像解析 → 登録対象の選択 → 確認・編集 → 一括登録）の状態を持ちます（#41）。
 *
 * - 画像は長辺を縮めた JPEG にしてから、署名付き URL（POST）で一時領域に送ります（#24）
 * - 解析はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - 登録は冪等キーを付けて送ります。通信が切れて結果が分からないときは、同じキーで送り直します
 *
 * @returns 状態と操作
 */
export function useRegistration(): Registration {
  const api = useApi();
  const [step, setStep] = useState<RegistrationStep>('method');
  const [notice, setNotice] = useState<string | null>(null);
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [phase, setPhase] = useState<AnalysisPhase>('upload');
  const [analysisError, setAnalysisError] = useState<ErrorDescription | null>(null);
  const [nothingDetected, setNothingDetected] = useState(false);
  const [imageKeys, setImageKeys] = useState<string[] | null>(null);
  const [detected, setDetected] = useState<DetectedItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [forms, setForms] = useState<ItemForm[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldError[][]>([]);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<ErrorDescription | null>(null);
  const [registeredCount, setRegisteredCount] = useState(0);
  // 画面を離れたら、解析の問い合わせをやめる
  const active = useRef(true);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの入力欄を作ったときに選んでいたもの（戻って同じものを選んだら、入力欄を作り直さない）
  const formsFor = useRef<string | null>(null);
  // プレビューの URL は、使い終わったら解放する
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    active.current = true;
    return () => {
      active.current = false;
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const addImages = (files: readonly File[]) => {
    const room = MAX_IMAGES - images.length;
    setNotice(files.length > room ? TOO_MANY_IMAGES : null);
    const added = files.slice(0, Math.max(0, room)).map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previews.current.add(previewUrl);
      return { id: createIdempotencyKey(), file, previewUrl };
    });
    setImages([...images, ...added]);
    // 選んだ画像が変わったら、送り直す
    setImageKeys(null);
    if (images.length + added.length > 0) setStep('confirm');
  };

  const removeImage = (id: string) => {
    const removed = images.find((image) => image.id === id);
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
      previews.current.delete(removed.previewUrl);
    }
    const rest = images.filter((image) => image.id !== id);
    setImages(rest);
    setImageKeys(null);
    if (rest.length === 0) setStep('method');
  };

  /** 画像を JPEG にして一時領域に送り、画像のキーを返します。 */
  const upload = async (): Promise<{ ok: true; keys: string[] } | { ok: false; error: ErrorDescription }> => {
    let jpegs: Blob[];
    try {
      // 大きな画像をまとめて展開しないよう、1 枚ずつ変換する（スマートフォンのメモリーのため）
      jpegs = [];
      for (const image of images) jpegs.push(await toJpeg(image.file));
    } catch {
      return { ok: false, error: { message: IMAGE_UNREADABLE, action: 'reselectImage' } };
    }
    const response = await api.POST('/uploads/store', {
      body: { files: jpegs.map(() => ({ content_type: 'image/jpeg' })) },
    });
    if (!response.data) return { ok: false, error: describeApiError(apiErrorOf(response)) };
    const uploads = response.data.data;
    const sent = await Promise.all(uploads.map((target, index) => uploadImage(target, jpegs[index]!)));
    if (sent.some((ok) => !ok)) return { ok: false, error: describeApiError(networkError()) };
    return { ok: true, keys: uploads.map((target) => target.image_key) };
  };

  /** 解析のジョブを登録し、完了するまで待ちます。 */
  const runAnalysis = async (
    keys: string[],
  ): Promise<{ ok: true; items: DetectedItem[] } | { ok: false; error: ErrorDescription }> => {
    const accepted = await api.POST('/item-analyses/store', { body: { image_keys: keys } });
    if (!accepted.data) return { ok: false, error: describeApiError(apiErrorOf(accepted)) };
    const jobId = accepted.data.job_id;
    const deadline = Date.now() + POLL_TIMEOUT_MS;
    while (active.current && Date.now() < deadline) {
      await sleep(POLL_INTERVAL_MS);
      if (!active.current) break;
      let job;
      try {
        job = await api.GET('/jobs/{job_id}', { params: { path: { job_id: jobId } } });
      } catch {
        // 一時的に通信できなくても、問い合わせを続ける
        continue;
      }
      if (!job.data) {
        const error = apiErrorOf(job);
        // 5xx は一時的なものとして問い合わせを続ける
        if (error.status >= 500) continue;
        return { ok: false, error: describeApiError(error) };
      }
      if (job.data.status === 'failed') {
        return { ok: false, error: { message: jobErrorMessages.analysis_failed, action: 'retry' } };
      }
      if (job.data.status === 'completed') {
        const result = job.data.result as { detected_items?: DetectedItem[] } | undefined;
        return { ok: true, items: result?.detected_items ?? [] };
      }
    }
    return { ok: false, error: { message: ANALYSIS_TIMEOUT, action: 'retry' } };
  };

  const analyze = () => {
    setStep('analyzing');
    setAnalysisError(null);
    setNothingDetected(false);
    void (async () => {
      try {
        let keys = imageKeys;
        if (!keys) {
          setPhase('upload');
          const uploaded = await upload();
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
        const analysis = await runAnalysis(keys);
        if (!active.current) return;
        if (!analysis.ok) {
          // 一時領域の画像がない（有効期限切れなど）ときは、送り直す
          if (analysis.error.action === 'reselectImage') setImageKeys(null);
          setAnalysisError(analysis.error);
          return;
        }
        if (analysis.items.length === 0) {
          setNothingDetected(true);
          return;
        }
        setDetected(analysis.items);
        // 解析し直したら、前の解析から作った入力欄は使わない
        formsFor.current = null;
        // 一度に登録できる件数まで、はじめから選んでおく
        setSelected(analysis.items.slice(0, MAX_REGISTER_ITEMS).map((_, index) => index));
        setStep('select');
      } catch {
        if (active.current) setAnalysisError(describeApiError(networkError()));
      }
    })();
  };

  const toggleSelected = (index: number) =>
    setSelected((current) => {
      if (current.includes(index)) return current.filter((value) => value !== index);
      // 一度に登録できる件数を超えては選べない
      if (current.length >= MAX_REGISTER_ITEMS) return current;
      return [...current, index].sort((a, b) => a - b);
    });

  const confirmSelection = () => {
    // 選んだものが同じなら、確認・編集の画面から戻ってきても、直した内容を残す
    if (formsFor.current !== selected.join(',')) {
      setForms(selected.map((index) => toItemForm(detected[index]!)));
      setFieldErrors(selected.map(() => []));
      formsFor.current = selected.join(',');
    }
    setRegisterError(null);
    idempotencyKey.current = null;
    setStep('edit');
  };

  const setForm = (index: number, form: ItemForm) => {
    setForms((current) => current.map((value, position) => (position === index ? form : value)));
    // 内容を変えたら、新しい登録として送る
    idempotencyKey.current = null;
  };

  const register = () => {
    const attributes = forms.map((form) => toItemAttributes(form));
    const errors = attributes.map((value) => validateItemAttributes(value));
    setFieldErrors(errors);
    setRegisterError(null);
    if (errors.some((list) => list.length > 0)) {
      setRegisterError({ message: '入力内容に誤りがあります。各項目を確認してください。', action: 'none' });
      return;
    }
    const items = attributes.map((value, position) => ({
      ...(value as ItemAttributes),
      image_keys: detected[selected[position]!]!.image_keys,
    }));
    const key = (idempotencyKey.current ??= createIdempotencyKey());
    setRegistering(true);
    void (async () => {
      try {
        const response = await api.POST('/items/store', {
          params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
          body: { items },
        });
        if (!active.current) return;
        if (!response.data) {
          const error = apiErrorOf(response);
          if (error.message === 'image_not_found') {
            idempotencyKey.current = null;
            restart(describeApiError(error).message);
            return;
          }
          setFieldErrors(forms.map((_, position) => serverFieldErrors(error.errors, position)));
          setRegisterError(describeApiError(error));
          return;
        }
        // 登録できたら、次は新しい登録として送る。失敗したとき（同じ操作を処理中の 409 を含む）は、
        // 同じ内容のまま送り直しても二重に登録しないよう、同じキーを使い続ける
        idempotencyKey.current = null;
        setRegisteredCount(response.data.data.length);
        setStep('complete');
      } catch {
        // 結果が分からないため、同じキーのまま送り直せるようにする
        if (active.current) setRegisterError(describeApiError(networkError()));
      } finally {
        if (active.current) setRegistering(false);
      }
    })();
  };

  const restart = (message: string | null = null) => {
    for (const image of images) {
      URL.revokeObjectURL(image.previewUrl);
      previews.current.delete(image.previewUrl);
    }
    setImages([]);
    setImageKeys(null);
    setDetected([]);
    setSelected([]);
    setForms([]);
    setFieldErrors([]);
    setAnalysisError(null);
    setNothingDetected(false);
    setRegisterError(null);
    formsFor.current = null;
    setNotice(message);
    setStep('method');
  };

  return {
    step,
    notice,
    images,
    addImages,
    removeImage,
    analyze,
    phase,
    analysisError,
    nothingDetected,
    detected,
    selected,
    toggleSelected,
    confirmSelection,
    forms,
    setForm,
    fieldErrors,
    register,
    registering,
    registerError,
    registeredCount,
    goTo: setStep,
    restart,
  };
}

/**
 * 登録の API の項目のエラー（`items[0].name` など）から、その登録対象のものを取り出します。
 *
 * @param errors - 項目のエラー
 * @param position - 登録対象の位置
 * @returns その登録対象の項目のエラー（field は項目名）
 */
function serverFieldErrors(errors: readonly FieldError[], position: number): FieldError[] {
  const prefix = `items[${position}].`;
  return errors
    .filter((error) => error.field.startsWith(prefix))
    .map((error) => ({ ...error, field: error.field.slice(prefix.length) }));
}
