import type { Assertion } from '../validation.ts';

export interface ResponseSnapshot {
  status: number;
  timeMs: number;
  headers: { key: string; value: string }[];
  body: string;
}

export interface AssertionResult extends Assertion {
  passed: boolean;
  actual: string;
}

/** Lê `user.name` ou `items[0].id` de um JSON, sem acessar o protótipo. */
function readPath(source: unknown, path: string): { found: boolean; value?: unknown } {
  let current = source;

  for (const key of path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, key)) {
      return { found: false };
    }
    current = (current as Record<string, unknown>)[key];
  }

  return { found: true, value: current };
}

const asText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

function evaluate(assertion: Assertion, response: ResponseSnapshot): { passed: boolean; actual: string } {
  const { type, target, expected } = assertion;

  switch (type) {
    case 'status':
      return { passed: response.status === Number(expected), actual: String(response.status) };

    case 'time':
      return { passed: response.timeMs < Number(expected), actual: `${response.timeMs} ms` };

    case 'header': {
      const header = response.headers.find((h) => h.key.toLowerCase() === target.toLowerCase());
      if (!header) return { passed: false, actual: 'header ausente' };
      return { passed: header.value.toLowerCase().includes(expected.toLowerCase()), actual: header.value };
    }

    case 'jsonExists':
    case 'jsonEquals': {
      let json: unknown;
      try {
        json = JSON.parse(response.body);
      } catch {
        return { passed: false, actual: 'resposta não é JSON' };
      }

      const { found, value } = readPath(json, target);
      if (!found) return { passed: false, actual: 'campo ausente' };

      const actual = asText(value);
      return { passed: type === 'jsonExists' || actual === expected, actual };
    }
  }
}

export function runAssertions(assertions: Assertion[], response: ResponseSnapshot | null): AssertionResult[] {
  return assertions.map((assertion) => ({
    ...assertion,
    ...(response ? evaluate(assertion, response) : { passed: false, actual: 'sem resposta' }),
  }));
}
