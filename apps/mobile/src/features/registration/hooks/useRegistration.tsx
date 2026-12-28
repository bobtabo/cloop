/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  apiErrorOf,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  jobErrorMessages,
  networkError,
} from '@cloop/api';
import { randomUUID } from 'expo-crypto';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import {
  type ItemAttributes,
  type ItemDetail,
  type ItemForm,
  toItemAttributes,
  toItemForm,
  validateItemAttributes,
} from '@/features/closet';
import { waitForJob } from '@/shared/api/waitForJob';

import { toJpeg } from '../lib/jpeg';
import { uploadImage } from '../lib/upload';
import {
  type AnalysisPhase,
  type DetectedItem,
  MAX_PHOTOS,
  MAX_REGISTER_ITEMS,
  type PhotoSource,
  type RegistrationPhoto,
} from '../types';

/** 解析の状態。 */
export type AnalysisState =
  | { type: 'idle' }
  | { type: 'running'; phase: AnalysisPhase }
  | { type: 'failed'; error: ErrorDescription }
  /** 何も検出できなかった */
  | { type: 'empty' }
  | { type: 'done' };

/** 登録の結果。 */
export type RegisterResult = { ok: true } | { ok: false; errorIndex: number | null };

/**
 * 最初にエラーのある登録対象の位置を返します。
 *
 * @param errors - 登録対象ごとの項目のエラー
 * @returns 位置（無ければ null）
 */
const firstErrorIndex = (errors: readonly (readonly FieldError[])[]): number | null => {
  const index = errors.findIndex((list) => list.length > 0);
  return index >= 0 ? index : null;
};

/** 何も検出できなかったときの案内。 */
export const NOTHING_DETECTED = '服を検出できませんでした。服がはっきり写った画像を選び直してください。';
/** 選べる枚数を超えたときの案内。 */
export const TOO_MANY_PHOTOS = `画像は ${MAX_PHOTOS} 枚まで選べます。${MAX_PHOTOS} 枚を超えた分は追加していません。`;
const IMAGE_UNREADABLE = '画像を読み込めませんでした。別の画像を選んでください。';
const INVALID_INPUT = '入力内容に誤りがあります。各項目を確認してください。';

/** 送った画像のキー（撮影・選択した画像と同じ順）。 */
type Uploaded = { photoIds: string[]; keys: string[] };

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
 * アイテム登録の流れ（撮影・画像の選択 → 縮小・アップロード → AI 画像解析 → 登録対象の選択 → 確認・編集 → 一括登録）の状態を、
 * 登録の画面のあいだで持つコンポーネントです（#41）。
 * - 画像は長辺を縮めた JPEG にしてから、署名付き URL（POST）で一時領域に送ります（#24）
 * - 解析はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - 登録は冪等キーを付けて送ります。
 *   通信が切れて結果が分からないときは、同じキーで送り直します
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function RegistrationProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [source, setSource] = useState<PhotoSource | null>(null);
  const [photos, setPhotoList] = useState<RegistrationPhoto[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<Uploaded | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisState>({ type: 'idle' });
  const [detected, setDetected] = useState<DetectedItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [forms, setForms] = useState<ItemForm[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldError[][]>([]);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<ErrorDescription | null>(null);
  const [registered, setRegistered] = useState<ItemDetail[]>([]);
  // 解析を始めるたびに増やし、やめた・始め直した解析の結果は使わない
  const run = useRef({ current: 0 });
  // 登録の流れを閉じたら、解析の問い合わせや登録の結果を使わない
  const mounted = useRef({ current: true });
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの入力欄を作ったときに選んでいたもの（戻って同じものを選んだら、入力欄を作り直さない）
  const formsFor = useRef<string | null>(null);

  useEffect(() => {
    const state = mounted.current;
    const runs = run.current;
    state.current = true;
    return () => {
      state.current = false;
      runs.current++;
    };
  }, []);

  /** 画像が変わったら、解析の結果と送った画像を使わない */
  const changePhotos = (next: RegistrationPhoto[]) => {
    run.current.current++;
    setPhotoList(next);
    setUploaded(null);
    setAnalysis({ type: 'idle' });
  };

  const clearResults = () => {
    setDetected([]);
    setSelected([]);
    setForms([]);
    setFieldErrors([]);
    setRegisterError(null);
    formsFor.current = null;
    idempotencyKey.current = null;
  };

  /** 画像を JPEG にして一時領域に送り、画像のキーを返します。 */
  const upload = async (
    current: number,
    targets: RegistrationPhoto[],
  ): Promise<{ ok: true; uploaded: Uploaded } | { ok: false; error: ErrorDescription }> => {
    const jpegs: string[] = [];
    try {
      // 大きな画像をまとめて展開しないよう、1 枚ずつ変換する（端末のメモリーのため）
      for (const photo of targets) jpegs.push(await toJpeg(photo));
    } catch {
      return { ok: false, error: { message: IMAGE_UNREADABLE, action: 'reselectImage' } };
    }
    if (current === run.current.current) setAnalysis({ type: 'running', phase: 'upload' });
    const response = await api.POST('/uploads/store', {
      body: { files: jpegs.map(() => ({ content_type: 'image/jpeg' })) },
    });
    if (!response.data) return { ok: false, error: describeApiError(apiErrorOf(response)) };
    const targetsOf = response.data.data;
    const sent = await Promise.all(targetsOf.map((target, index) => uploadImage(target, jpegs[index]!)));
    if (sent.some((ok) => !ok)) return { ok: false, error: describeApiError(networkError()) };
    return {
      ok: true,
      uploaded: { photoIds: targets.map((photo) => photo.id), keys: targetsOf.map((target) => target.image_key) },
    };
  };

  const analyze = () => {
    const current = ++run.current.current;
    const isCurrent = () => mounted.current.current && current === run.current.current;
    const targets = photos;
    setAnalysis({ type: 'running', phase: uploaded ? 'analyze' : 'prepare' });
    void (async () => {
      try {
        let sent = uploaded;
        if (!sent) {
          const result = await upload(current, targets);
          if (!isCurrent()) return;
          if (!result.ok) {
            setAnalysis({ type: 'failed', error: result.error });
            return;
          }
          sent = result.uploaded;
          setUploaded(sent);
        }
        setAnalysis({ type: 'running', phase: 'analyze' });
        const accepted = await api.POST('/item-analyses/store', { body: { image_keys: sent.keys } });
        if (!isCurrent()) return;
        if (!accepted.data) {
          const error = apiErrorOf(accepted);
          // 一時領域の画像がない（有効期限切れなど）ときは、次は送り直す
          if (error.message === 'image_not_found') setUploaded(null);
          setAnalysis({ type: 'failed', error: describeApiError(error) });
          return;
        }
        const outcome = await waitForJob(api, accepted.data.job_id, isCurrent, jobErrorMessages.analysis_failed);
        if (!isCurrent()) return;
        if (!outcome.ok) {
          if (outcome.cancelled) return;
          // ジョブの失敗は理由が分からない（一時領域の画像の期限切れを含む）ため、次は送り直す
          setUploaded(null);
          setAnalysis({ type: 'failed', error: outcome.error });
          return;
        }
        const items = (outcome.result as { detected_items?: DetectedItem[] } | undefined)?.detected_items ?? [];
        clearResults();
        if (items.length === 0) {
          setAnalysis({ type: 'empty' });
          return;
        }
        setDetected(items);
        // 一度に登録できる件数まで、はじめから選んでおく
        setSelected(items.slice(0, MAX_REGISTER_ITEMS).map((_, index) => index));
        setAnalysis({ type: 'done' });
      } catch {
        if (isCurrent()) setAnalysis({ type: 'failed', error: describeApiError(networkError()) });
      }
    })();
  };

  const register = async (): Promise<RegisterResult> => {
    const attributes = forms.map((form) => toItemAttributes(form));
    const errors = attributes.map((value) => validateItemAttributes(value));
    setFieldErrors(errors);
    setRegisterError(null);
    if (errors.some((list) => list.length > 0)) {
      setRegisterError({ message: INVALID_INPUT, action: 'none' });
      return { ok: false, errorIndex: firstErrorIndex(errors) };
    }
    const items = attributes.map((value, position) => ({
      ...(value as ItemAttributes),
      image_keys: detected[selected[position]!]!.image_keys,
    }));
    const key = (idempotencyKey.current ??= randomUUID());
    setRegistering(true);
    try {
      const response = await api.POST('/items/store', {
        params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
        body: { items },
      });
      if (!mounted.current.current) return { ok: false, errorIndex: null };
      if (!response.data) {
        const error = apiErrorOf(response);
        if (error.message === 'image_not_found') {
          // 一時領域の画像の期限が切れたら、はじめから選び直す
          reset(describeApiError(error).message);
          return { ok: false, errorIndex: null };
        }
        const serverErrors = forms.map((_, position) => serverFieldErrors(error.errors, position));
        setFieldErrors(serverErrors);
        setRegisterError(describeApiError(error));
        return { ok: false, errorIndex: firstErrorIndex(serverErrors) };
      }
      // 登録できたら、次は新しい登録として送る、失敗したとき（同じ操作を処理中の 409 を含む）は、
      // 同じ内容のまま送り直しても二重に登録しないよう、同じキーを使い続ける
      idempotencyKey.current = null;
      setRegistered(response.data.data);
      return { ok: true };
    } catch {
      // 結果が分からないため、同じキーのまま送り直せるようにする
      if (mounted.current.current) setRegisterError(describeApiError(networkError()));
      return { ok: false, errorIndex: null };
    } finally {
      if (mounted.current.current) setRegistering(false);
    }
  };

  const reset = (message: string | null = null) => {
    run.current.current++;
    setSource(null);
    setPhotoList([]);
    setUploaded(null);
    setAnalysis({ type: 'idle' });
    clearResults();
    setRegistered([]);
    setNotice(message);
  };

  const imageOf = (item: DetectedItem) => {
    const key = item.image_keys[0];
    const index = key && uploaded ? uploaded.keys.indexOf(key) : -1;
    const photoId = index >= 0 ? uploaded?.photoIds[index] : undefined;
    return photos.find((photo) => photo.id === photoId)?.uri ?? item.image_urls?.[0];
  };

  const value: Registration = {
    source,
    photos,
    notice,
    setPhotos: (next, list) => {
      reset();
      setSource(next);
      const kept = list.slice(0, MAX_PHOTOS);
      setNotice(list.length > kept.length ? TOO_MANY_PHOTOS : null);
      changePhotos(kept);
    },
    addPhotos: (list) => {
      // 同じ画像（同じ URI）は、二度は足さない
      const seen = new Set(photos.map((photo) => photo.uri));
      const fresh = list.filter((photo) => !seen.has(photo.uri) && (seen.add(photo.uri), true));
      const room = MAX_PHOTOS - photos.length;
      setNotice(fresh.length > room ? TOO_MANY_PHOTOS : null);
      if (room > 0 && fresh.length > 0) changePhotos([...photos, ...fresh.slice(0, room)]);
    },
    removePhoto: (id) => {
      changePhotos(photos.filter((photo) => photo.id !== id));
      // 減らしたら、上限を超えた旨の案内は消す
      setNotice(null);
    },
    analysis,
    analyze,
    cancelAnalysis: () => {
      run.current.current++;
      // 送り終えていれば、次に解析するときは送り直さない
      setAnalysis({ type: 'idle' });
    },
    detected,
    imageOf,
    selected,
    toggleSelected: (index) =>
      setSelected((current) => {
        if (current.includes(index)) return current.filter((value) => value !== index);
        // 一度に登録できる件数を超えては選べない
        if (current.length >= MAX_REGISTER_ITEMS) return current;
        return [...current, index].sort((a, b) => a - b);
      }),
    confirmSelection: () => {
      // 選んだものが同じなら、確認・編集の画面から戻ってきても、直した内容を残す
      if (formsFor.current !== selected.join(',')) {
        setForms(selected.map((index) => toItemForm(detected[index]!)));
        setFieldErrors(selected.map(() => []));
        formsFor.current = selected.join(',');
        // 選んだものを変えたら、新しい登録として送る（同じなら、結果が分からない登録を同じキーで送り直せるよう残す）
        idempotencyKey.current = null;
      }
      setRegisterError(null);
    },
    forms,
    setField: (index, key, next) => {
      setForms((current) => current.map((form, position) => (position === index ? { ...form, [key]: next } : form)));
      // 直した項目のエラーは消す
      setFieldErrors((current) =>
        current.map((list, position) => (position === index ? list.filter((error) => error.field !== key) : list)),
      );
      // 内容を変えたら、新しい登録として送る、前の登録のエラーも消す
      idempotencyKey.current = null;
      setRegisterError(null);
    },
    fieldErrors,
    register,
    registering,
    registerError,
    registered,
    reset,
  };

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

/**
 * 登録の流れの状態と操作を返します（RegistrationProvider の中で使います）。
 *
 * @returns 状態と操作
 */
export function useRegistration(): Registration {
  const registration = useContext(RegistrationContext);
  if (!registration) throw new Error('useRegistration は RegistrationProvider の中で使う');
  return registration;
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
