/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { schemas } from '../../src/generated/rules';
import {
  errorMessageOf,
  errorMessages,
  fieldErrorMessageOf,
  fieldErrorMessages,
  networkErrorMessage,
} from '../../src/messages';

describe('エラーの文言', () => {
  it('OpenAPI のエラーの値のすべてに文言がある', () => {
    const codes = schemas.Error?.properties?.message?.enum ?? [];
    expect(codes.length).toBeGreaterThan(0);
    expect(Object.keys(errorMessages).sort()).toEqual([...codes].sort());
  });

  it('OpenAPI の違反の種類のすべてに文言がある', () => {
    const codes = schemas.FieldError?.properties?.code?.enum ?? [];
    expect(Object.keys(fieldErrorMessages).sort()).toEqual([...codes].sort());
  });

  it('知らない値は、ステータスごとの汎用の文言にする', () => {
    expect(errorMessageOf('version_conflict')).toBe(errorMessages.version_conflict);
    expect(errorMessageOf('analysis_failed')).toContain('画像を解析できません');
    expect(errorMessageOf('something_new', 404)).toBe(errorMessages.not_found);
    expect(errorMessageOf('something_new', 418)).toBe(errorMessages.internal_server_error);
    expect(errorMessageOf(undefined)).toBe(errorMessages.internal_server_error);
    expect(errorMessageOf('network_error')).toBe(networkErrorMessage);
    expect(errorMessageOf('toString')).toBe(errorMessages.internal_server_error);
  });

  it('項目ごとの違反の文言', () => {
    expect(fieldErrorMessageOf('required')).toBe('入力してください。');
    expect(fieldErrorMessageOf('unknown')).toBe(fieldErrorMessages.invalid_value);
  });
});
