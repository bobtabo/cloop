import { type OperationId, operationRules, validateRequest } from '@cloop/api';
import { createMiddleware } from 'hono/factory';

import { BadRequestError, ValidationError } from '../../domain/error';
import type { AppEnv } from '../http/env';

/** クエリを、1 つなら文字列、複数なら配列にする（検証で、配列の項目は配列に直す）。 */
const queryOf = (queries: Record<string, string[] | undefined>): Record<string, string | string[]> =>
  Object.fromEntries(
    Object.entries(queries)
      .filter((entry): entry is [string, string[]] => entry[1] !== undefined)
      .map(([key, values]) => [key, values.length === 1 ? values[0]! : values]),
  );

/** 本文を JSON として読む。空なら undefined。JSON でなければ 400（bad_request）。 */
async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.trim() === '') {
    return undefined;
  }
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!/^application\/(.+\+)?json\b/i.test(contentType)) {
    throw new BadRequestError('Content-Type は application/json にしてください');
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new BadRequestError('本文が JSON として読めません', { cause: error });
  }
}

/**
 * 形式の検証のミドルウェア（Presentation。#33）。OpenAPI の operationId のルール（@cloop/api）で、
 * パス・クエリ・ヘッダー・本文を確かめ、整えた値を c.get('input') に置く。
 * 違反はまとめて 400（validation_error・errors）にする。業務ルールの検証は、この後の usecase で行う。
 */
export const validate = (operationId: OperationId) => {
  const hasBody = operationRules(operationId).body !== undefined;
  return createMiddleware<AppEnv>(async (c, next) => {
    const body = hasBody ? await readJsonBody(c.req.raw.clone()) : undefined;
    const result = validateRequest(operationId, {
      path: c.req.param() as Record<string, string>,
      query: queryOf(c.req.queries()),
      header: Object.fromEntries(c.req.raw.headers),
      body,
    });
    if (!result.ok) {
      throw new ValidationError(result.errors);
    }
    c.set('input', result.value);
    await next();
  });
};
