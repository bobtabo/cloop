/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { OperationRules, ParameterRule, SchemaRule } from '../src/validation/types';

type Json = Record<string, unknown>;

/**
 * 値が JSON のオブジェクトかを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isObject = (value: unknown): value is Json => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * 検証に使うキーワード。
 * 説明・例などは捨てる。
 */
const NUMBER_KEYS = ['minLength', 'maxLength', 'minimum', 'maximum', 'minItems', 'maxItems'] as const;

const SCHEMA_PREFIX = '#/components/schemas/';
const PARAMETER_PREFIX = '#/components/parameters/';

/**
 * OpenAPI のスキーマを、検証のルールにします。
 *
 * @param node - スキーマ
 * @returns 検証のルール
 */
function toRule(node: unknown): SchemaRule {
  if (!isObject(node)) {
    return {};
  }
  if (typeof node.$ref === 'string') {
    if (!node.$ref.startsWith(SCHEMA_PREFIX)) {
      throw new Error(`対応していない $ref です: ${node.$ref}`);
    }
    return { $ref: node.$ref.slice(SCHEMA_PREFIX.length) };
  }
  const rule: SchemaRule = {};
  if (typeof node.type === 'string') rule.type = node.type as SchemaRule['type'];
  if (node.nullable === true) rule.nullable = true;
  if (Array.isArray(node.enum)) rule.enum = node.enum as SchemaRule['enum'];
  if (typeof node.format === 'string') rule.format = node.format;
  if (typeof node.pattern === 'string') rule.pattern = node.pattern;
  for (const key of NUMBER_KEYS) {
    if (typeof node[key] === 'number') rule[key] = node[key];
  }
  if (node.uniqueItems === true) rule.uniqueItems = true;
  if (node.items !== undefined) rule.items = toRule(node.items);
  if (isObject(node.properties)) {
    rule.properties = Object.fromEntries(Object.entries(node.properties).map(([key, value]) => [key, toRule(value)]));
  }
  if (Array.isArray(node.required)) rule.required = node.required as string[];
  if (typeof node.additionalProperties === 'boolean') rule.additionalProperties = node.additionalProperties;
  else if (isObject(node.additionalProperties)) rule.additionalProperties = toRule(node.additionalProperties);
  if (Array.isArray(node.allOf)) rule.allOf = node.allOf.map(toRule);
  if (Array.isArray(node.oneOf)) rule.oneOf = node.oneOf.map(toRule);
  if (isObject(node.discriminator) && typeof node.discriminator.propertyName === 'string') {
    const mapping = isObject(node.discriminator.mapping)
      ? Object.fromEntries(
          Object.entries(node.discriminator.mapping).map(([key, ref]) => [key, String(ref).replace(SCHEMA_PREFIX, '')]),
        )
      : undefined;
    rule.discriminator = { propertyName: node.discriminator.propertyName, ...(mapping ? { mapping } : {}) };
  }
  return rule;
}

/**
 * OpenAPI のパラメーターを、検証のルールにします（$ref は components.parameters から引きます）。
 *
 * @param node - パラメーター
 * @param parameters - components.parameters
 * @returns パラメーターのルール。
 * 対象外なら null
 */
function toParameter(node: unknown, parameters: Json): ParameterRule | null {
  let parameter = node;
  if (isObject(parameter) && typeof parameter.$ref === 'string') {
    parameter = parameters[parameter.$ref.replace(PARAMETER_PREFIX, '')];
  }
  if (!isObject(parameter) || typeof parameter.name !== 'string') {
    return null;
  }
  return {
    name: parameter.name,
    in: parameter.in as ParameterRule['in'],
    required: parameter.required === true,
    schema: toRule(parameter.schema),
  };
}

/**
 * OpenAPI のドキュメントから、検証のルールを作ります。
 *
 * @param spec - OpenAPI のドキュメント
 * @returns スキーマごとのルールと、操作ごとのルール
 */
export function buildRules(spec: unknown): {
  schemas: Record<string, SchemaRule>;
  operations: Record<string, OperationRules>;
} {
  if (!isObject(spec) || !isObject(spec.components) || !isObject(spec.paths)) {
    throw new Error('OpenAPI のドキュメントではありません');
  }
  const componentSchemas = isObject(spec.components.schemas) ? spec.components.schemas : {};
  const componentParameters = isObject(spec.components.parameters) ? spec.components.parameters : {};

  const schemas = Object.fromEntries(Object.entries(componentSchemas).map(([name, schema]) => [name, toRule(schema)]));

  const operations: Record<string, OperationRules> = {};
  for (const pathItem of Object.values(spec.paths)) {
    if (!isObject(pathItem)) continue;
    const shared = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];
    for (const [method, operation] of Object.entries(pathItem)) {
      if (method === 'parameters' || !isObject(operation) || typeof operation.operationId !== 'string') continue;
      const own = Array.isArray(operation.parameters) ? operation.parameters : [];
      const parameters = [...shared, ...own]
        .map((parameter) => toParameter(parameter, componentParameters))
        .filter((parameter): parameter is ParameterRule => parameter !== null);
      const rules: OperationRules = { parameters };
      const requestBody = operation.requestBody;
      if (isObject(requestBody) && isObject(requestBody.content)) {
        const json = requestBody.content['application/json'];
        if (isObject(json)) {
          rules.body = { required: requestBody.required === true, schema: toRule(json.schema) };
        }
      }
      operations[operation.operationId] = rules;
    }
  }
  return { schemas, operations };
}
