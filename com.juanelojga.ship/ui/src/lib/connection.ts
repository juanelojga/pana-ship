import type { Provider } from './settings';
import type { FieldError } from './validation';

const endpoint = 'ship-https-base-url';
const name = 'ship-connection-name';
const password = 'ship-api-key';
const model = 'ship-model-id';
const secretMessage = 'Keep the key out of connection details.';

// Match providers.endpoint before repeating an address in a confirmation.
// DNS and public address checks still belong to the backend.
function validEndpoint(base: string) {
  if (
    base.length > 512 ||
    !/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:\/[A-Za-z0-9._~/-]*)?$/.test(base)
  )
    return false;
  try {
    return !!new URL(base).hostname && !base.includes('..');
  } catch {
    return false;
  }
}

export function modelProblem(id: string, key: string): FieldError | undefined {
  if (key.trim() && id.includes(key.trim())) return { field: model, message: secretMessage };
  if (!id.trim() || id.length > 180 || id.includes('\0'))
    return { field: model, message: 'Enter a model ID of up to 180 characters.' };
}

export function connectionProblem(
  input: Provider,
  providers: Provider[],
  key: string,
  discover: boolean,
): FieldError | undefined {
  const secret = key.trim();
  const saved = providers.find((p) => p.id === input.id);
  if (!validEndpoint(input.base))
    return {
      field: endpoint,
      message: 'Use a public HTTPS base URL without keys, credentials or query parameters.',
    };
  if (secret && input.base.includes(secret)) return { field: endpoint, message: secretMessage };
  if (secret && input.name.includes(secret)) return { field: name, message: secretMessage };
  if (secret && input.model.includes(secret)) return { field: model, message: secretMessage };
  for (const id of input.models ?? []) {
    const problem = modelProblem(id, secret);
    if (problem) return problem;
  }
  const label = input.name.trim().toLowerCase();
  if (
    !label ||
    label === 'pana ai' ||
    input.name.length > 80 ||
    providers.some((p) => p !== saved && p.name.trim().toLowerCase() === label)
  )
    return { field: name, message: 'Enter a unique connection name.' };
  if (secret ? !/^[!-~]{1,4096}$/.test(secret) : !canReuseKey(input, saved))
    return { field: password, message: 'Enter a key for this endpoint.' };
  if (input.model || !discover) return modelProblem(input.model, secret);
}

export function canReuseKey(input: Provider, saved?: Provider) {
  return (
    !!saved &&
    saved.available !== false &&
    saved.format === input.format &&
    saved.base === input.base.replace(/\/+$/, '')
  );
}

export function providerError(message: string): FieldError | undefined {
  switch (message) {
    case 'Enter a unique connection name.':
      return { field: name, message };
    case 'Use a public HTTPS base URL without credentials or query parameters.':
    case 'Use a publicly reachable HTTPS endpoint.':
    case 'Invalid provider URL.':
      return { field: endpoint, message };
    case 'Enter a key for this endpoint.':
    case 'Replace the missing provider key in Settings.':
    case secretMessage:
      return { field: password, message };
    case 'Enter valid model IDs.':
    case 'Enter a model ID.':
      return { field: model, message };
  }
}
