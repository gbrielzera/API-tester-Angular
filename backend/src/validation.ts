import { z } from 'zod';

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export const ASSERTION_TYPES = ['status', 'time', 'jsonExists', 'jsonEquals', 'header'] as const;

const headerSchema = z.object({
  key: z.string().trim().min(1, 'Informe o nome do header'),
  value: z.string(),
});

const assertionSchema = z
  .object({
    type: z.enum(ASSERTION_TYPES),
    target: z.string().trim().default(''),
    expected: z.string().default(''),
  })
  .superRefine(({ type, target, expected }, ctx) => {
    if ((type === 'status' || type === 'time') && !/^\d+$/.test(expected.trim())) {
      ctx.addIssue({ code: 'custom', path: ['expected'], message: 'Informe um número inteiro' });
    }
    if ((type === 'jsonExists' || type === 'jsonEquals' || type === 'header') && !target) {
      ctx.addIssue({ code: 'custom', path: ['target'], message: 'Informe o campo ou header' });
    }
  });

const isHttpUrl = (value: string) => {
  const url = URL.parse(value);
  return url?.protocol === 'http:' || url?.protocol === 'https:';
};

export const requestSchema = z.object({
  method: z.enum(METHODS),
  url: z.string().trim().refine(isHttpUrl, 'Use uma URL http:// ou https://'),
  headers: z.array(headerSchema).max(50).default([]),
  body: z.string().default(''),
  assertions: z.array(assertionSchema).max(50).default([]),
});

export const savedRequestSchema = requestSchema.extend({
  name: z.string().trim().min(1, 'Informe um nome').max(100),
});

export type RequestDefinition = z.infer<typeof requestSchema>;
export type SavedRequestInput = z.infer<typeof savedRequestSchema>;
export type Assertion = RequestDefinition['assertions'][number];
