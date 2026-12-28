/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 入力の検証のルール。
 * OpenAPI のスキーマのうち、検証に使うキーワードだけを持つ（scripts/rules.ts が作る）。
 * `$ref` は components.schemas の名前（`#/components/schemas/` を除いたもの）。
 */
export type SchemaRule = {
  $ref?: string;
  type?: 'string' | 'integer' | 'number' | 'boolean' | 'object' | 'array';
  nullable?: boolean;
  enum?: readonly (string | number | boolean | null)[];
  format?: string;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  items?: SchemaRule;
  properties?: Readonly<Record<string, SchemaRule>>;
  required?: readonly string[];
  additionalProperties?: boolean | SchemaRule;
  allOf?: readonly SchemaRule[];
  oneOf?: readonly SchemaRule[];
  discriminator?: { propertyName: string; mapping?: Readonly<Record<string, string>> };
};

/** パラメーターの検証のルール。 */
export type ParameterRule = {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  required: boolean;
  schema: SchemaRule;
};

/** 操作（operationId）ごとの検証のルール。 */
export type OperationRules = {
  parameters: readonly ParameterRule[];
  body?: { required: boolean; schema: SchemaRule };
};

/** 違反の種類（#33）。 */
export type FieldErrorCode =
  'required' | 'too_long' | 'too_short' | 'out_of_range' | 'invalid_format' | 'invalid_value' | 'duplicated';

/**
 * 項目ごとの違反。
 * field は本文の項目の位置（配列は添字、例：`items[0].name`）、またはパラメーターの名前。
 */
export type FieldError = { field: string; code: FieldErrorCode };
