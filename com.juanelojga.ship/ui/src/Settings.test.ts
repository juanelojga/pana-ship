import { deferred } from './dev/deferred';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from './App.svelte';
import { Trick, writeMockDb } from './dev/mock-sdk';
import { createApi, HandlerError } from './lib/api';

const setup = () => createApi(Trick({ id: 'com.test' }));
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }));
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const enter = (name: string, value: string) => fireEvent.input(field(name), { target: { value } });
const select = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const dialog = () => screen.findByRole<HTMLDialogElement>('alertdialog');
async function decide(value = 'confirm') {
  const prompt = await dialog();
  prompt.returnValue = value;
  prompt.open = false;
  await fireEvent(prompt, new Event('close'));
}
async function settings(api = setup()) {
  render(App, { api });
  await click('Settings');
  await screen.findByLabelText('Default provider');
  return api;
}
const show = HTMLDialogElement.prototype.showModal;
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  HTMLDialogElement.prototype.showModal = show;
  localStorage.clear();
  history.replaceState(null, '', '/');
});

it('keeps the section and unsaved skill on Back and Forward, until explicitly discarded', async () => {
  await settings();
  await click('Skills');
  await click('+ New skill');
  await enter('Skill name', 'Unfinished skill');
  await click('Open PRs');
  await decide('cancel');
  expect(field('Skill name').value).toBe('Unfinished skill');
  history.back();
  await screen.findByRole('button', { name: 'Settings' });
  history.forward();
  expect((await screen.findByLabelText<HTMLInputElement>('Skill name')).value).toBe(
    'Unfinished skill',
  );
  await click('Open PRs');
  await decide();
  await click('Settings');
  await click('Skills');
  expect(field('Skill name').value).toBe('Technical review');
});

it('keeps connection input in memory through sections, Back and Cancel and clears it on discard', async () => {
  await settings();
  await click('Models');
  await click('Add connection');
  await enter('Connection name', 'Work');
  await enter('API key', 'temporary-fake-secret');
  await enter('Model ID', 'small');
  await click('Defaults');
  await click('Models');
  expect(field('Model ID').value).toBe('small');
  history.back();
  await screen.findByRole('button', { name: 'Settings' });
  await click('Settings');
  expect(field('Connection name').value).toBe('Work');
  await click('Open PRs');
  await decide('cancel');
  expect(field('API key').value).toBe('temporary-fake-secret');
  expect(
    JSON.stringify([history.state, localStorage, sessionStorage, location.href]),
  ).not.toContain('temporary-fake-secret');
  await click('Open PRs');
  await decide();
  await click('Settings');
  await click('Models');
  await click('Add connection');
  expect(field('API key').value).toBe('');
  expect(field('Model ID').value).toBe('');
});

it.each(['header', 'banner', 'review'])(
  'focuses Settings and returns to the %s entry point',
  async (source) => {
    const api = setup();
    if (source !== 'header') {
      const configuration = await api.configuration();
      configuration.settings.provider = '';
      writeMockDb({ projects: (await api.dashboard()).projects, configuration });
    }
    render(App, { api });
    const label =
      source === 'banner'
        ? 'Configure provider'
        : source === 'review'
          ? 'Review PR #205'
          : 'Settings';
    await click(label);
    if (source === 'review') {
      const form = await screen.findByRole<HTMLDialogElement>('dialog');
      expect(within(form).getByText('Configure provider')).toBeTruthy();
      form.returnValue = 'settings';
      form.open = false;
      await fireEvent(form, new Event('close'));
    }
    const title = await screen.findByRole('heading', { name: 'Settings' });
    expect(document.activeElement).toBe(title);
    await click('Open PRs');
    await waitFor(() => expect(document.activeElement).toBe(button(label)));
  },
);

async function savedConnection() {
  const api = setup();
  const configuration = await api.configuration();
  configuration.providers = [
    {
      id: 'saved',
      name: 'OpenAI',
      base: 'https://api.openai.com/v1',
      format: 'openai',
      model: 'fast',
      models: ['fast'],
      available: true,
    },
  ];
  writeMockDb({ projects: [], configuration });
  await settings(api);
  await click('Models');
  await click('Edit');
  return api;
}

it('uses the saved name, endpoint and ID in Remove, and Cancel keeps the unsaved edits', async () => {
  const api = await savedConnection();
  const remove = vi.spyOn(api, 'providerRemoved');
  await enter('Connection name', 'Different');
  await select('API format', '1');
  await click('Remove');
  const prompt = await dialog();
  expect(prompt.textContent).toContain('Remove OpenAI?');
  expect(prompt.textContent).toContain('https://api.openai.com/v1');
  expect(prompt.textContent).not.toMatch(/Different|anthropic/);
  await decide('cancel');
  expect(field('Connection name').value).toBe('Different');
  expect(field('HTTPS base URL').value).toBe('https://api.anthropic.com/v1');
  expect(remove).not.toHaveBeenCalled();
  await click('Remove');
  await decide();
  await screen.findByText('Connection removed.');
  expect(remove).toHaveBeenCalledExactlyOnceWith({ revision: 0, provider: 'saved' });
});

it.each(['Verify and save', 'Remove'])(
  'blocks conflicting edits through a delayed %s and unlocks on failure',
  async (action) => {
    const api = await savedConnection();
    const pending = deferred<{ ok: boolean }>();
    const event =
      action === 'Remove'
        ? vi.spyOn(api, 'providerRemoved').mockReturnValueOnce(pending.promise)
        : vi.spyOn(api, 'providerSaved').mockReturnValueOnce(pending.promise);
    await enter('Connection name', 'Update');
    const submit = button(action);
    await click(action);
    await decide();
    expect(button('Skills').disabled).toBe(true);
    expect(button('Open PRs').disabled).toBe(true);
    expect(submit.disabled).toBe(true);
    expect(submit.getAttribute('aria-busy')).toBe('true');
    pending.reject(new Error('internal'));
    await waitFor(() => expect(button('Skills').disabled).toBe(false));
    expect(event).toHaveBeenCalledTimes(1);
    expect(field('Connection name').value).toBe('Update');
    expect(document.body.textContent).not.toContain('internal');
  },
);

it.each(['Save settings', 'Verify and save', 'Remove'])(
  'recovers from a failed query after %s without repeating the write',
  async (action) => {
    const settingsOnly = action === 'Save settings';
    const api = settingsOnly ? await settings() : await savedConnection();
    const save = vi.spyOn(api, 'settingsSaved');
    const connect = vi.spyOn(api, 'providerSaved');
    const remove = vi.spyOn(api, 'providerRemoved');
    const load = vi.spyOn(api, 'configuration').mockRejectedValueOnce(new Error('offline'));
    if (settingsOnly) await enter('Review language', 'Spanish');
    else await enter('Connection name', 'New name');
    await click(action);
    if (!settingsOnly) await decide();
    const retry = await screen.findByRole('button', { name: 'Reload settings' });
    const warning = retry.closest('[role="alert"]')!;
    expect(warning.textContent).toMatch(
      settingsOnly
        ? /Settings saved/
        : action === 'Remove'
          ? /Connection removed/
          : /Connection saved/,
    );
    expect(warning.textContent).toMatch(/could not reload/i);
    expect(screen.queryByRole('button', { name: action })).toBeNull();
    await fireEvent.click(retry);
    await waitFor(() => expect(retry.isConnected).toBe(false));
    if (settingsOnly) expect(field('Review language').value).toBe('Spanish');
    else if (action === 'Remove') expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    else expect(await screen.findByText('New name')).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
    expect(save.mock.calls.length + connect.mock.calls.length + remove.mock.calls.length).toBe(1);
  },
);

it('keeps Settings editable when the write is rejected', async () => {
  const api = await settings();
  vi.spyOn(api, 'settingsSaved').mockRejectedValueOnce(new Error('request failed: 500'));
  await enter('Review language', 'Spanish');
  await click('Save settings');
  await screen.findByRole('alert');
  expect(field('Review language').value).toBe('Spanish');
  expect(field('Review language').matches(':disabled')).toBe(false);
  expect(document.body.textContent).not.toContain('500');
  await click('Save settings');
  await screen.findByText('Settings saved.');
});

it.each(['Skills', 'Workflows'])(
  'reconciles %s selection after discarding and reloading',
  async (section) => {
    const api = await settings();
    const skill = section === 'Skills';
    const name = skill ? 'Skill name' : 'Workflow name';
    const record = skill ? 'Skill' : 'Saved workflow';
    await click(section);
    await click(skill ? '+ New skill' : '+ New workflow');
    if (!skill) await enter(name, 'Standard');
    await click('Save settings');
    await click('Discard and reload');
    await decide();
    await screen.findByText('Settings reloaded.');
    expect(field(record).value).toBe(skill ? 'technical' : 'standard');
    expect(field(name).value).toBe(skill ? 'Technical review' : 'Standard');
    await enter(name, 'Edited record');
    await click('Save settings');
    await screen.findByText('Settings saved.');
    const { settings: saved } = await api.configuration();
    expect((skill ? saved.skills : saved.workflows)[0].name).toBe('Edited record');
  },
);

function expectInvalid(input: HTMLElement, message: RegExp) {
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  const id = input.getAttribute('aria-describedby')!;
  expect(document.getElementById(id)?.textContent).toMatch(message);
}

it('reveals missing instructions on the right skill from another section and keeps the error until fixed', async () => {
  const api = await settings();
  const save = vi.spyOn(api, 'settingsSaved');
  await click('Skills');
  await click('+ New skill');
  await enter('Skill name', 'Check rollout');
  await select('Skill', 'technical');
  await click('Projects');
  await click('Save settings');
  await waitFor(() => expectInvalid(field('Review instructions'), /instructions/));
  expect(field('Skill name').value).toBe('Check rollout');
  expect(save).not.toHaveBeenCalled();
  await click('Defaults');
  await click('Skills');
  expect(field('Review instructions').getAttribute('aria-invalid')).toBe('true');
  await enter('Review instructions', 'Check the rollout plan.');
  expect(field('Review instructions').getAttribute('aria-invalid')).not.toBe('true');
  await click('Save settings');
  await screen.findByText('Settings saved.');
  expect(save).toHaveBeenCalledTimes(1);
});

it('opens and focuses a validation step that cannot see earlier findings', async () => {
  await settings();
  await click('Workflows');
  await click('+ New workflow');
  await fireEvent.click(screen.getByText('1. Technical review'));
  await fireEvent.click(screen.getAllByRole('checkbox', { name: 'Validation step' })[0]);
  await click('Defaults');
  await click('Save settings');
  const invalid = (await screen.findAllByRole('checkbox', { name: 'Validation step' }))[0];
  expect(invalid.closest('details')?.open).toBe(true);
  expectInvalid(invalid, /Validation needs earlier/);
  expect(field('Workflow name').value).toBe('New workflow');
});

it('associates invalid policy and workflow name fields with their corrections', async () => {
  await settings();
  await enter('Review language', '');
  await click('Projects');
  await click('Save settings');
  await waitFor(() => expectInvalid(field('Review language'), /language/i));
  await enter('Review language', 'English');
  await click('Workflows');
  await click('+ New workflow');
  await enter('Workflow name', 'Standard');
  await click('Save settings');
  await waitFor(() => expectInvalid(field('Workflow name'), /unique/i));
});

async function newConnection() {
  const api = await settings();
  await click('Models');
  await click('Add connection');
  return vi.spyOn(api, 'providerSaved');
}

async function typeKey(text: string) {
  const password = field('API key');
  password.focus();
  for (const char of text)
    await fireEvent.input(password, {
      inputType: 'insertText',
      target: { value: password.value + char },
    });
}

it('focuses a required key before any prompt, preserving other fields through server validation', async () => {
  const send = await newConnection();
  await enter('Model ID', 'my-model');
  await click('Verify and save');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expectInvalid(field('API key'), /key for this endpoint/i);
  expect(send).not.toHaveBeenCalled();
  await enter('API key', 'dummy-key');
  send.mockRejectedValueOnce(new HandlerError('Enter a unique connection name.'));
  await click('Verify and save');
  await decide();
  await waitFor(() => expectInvalid(field('Connection name'), /unique/i));
  expect(field('API key').value).toBe('dummy-key');
  expect(field('Model ID').value).toBe('my-model');
  expect(document.body.textContent).not.toContain('dummy-key');
});

it('reuses a stored key only for the original endpoint and format', async () => {
  const api = await savedConnection();
  const send = vi.spyOn(api, 'providerSaved');
  await click('Test');
  await decide();
  await screen.findByText('Model returned valid JSON.');
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ key: '' }));
  await select('API format', '1');
  expect(screen.queryByText('Model returned valid JSON.')).toBeNull();
  await click('Find models');
  expectInvalid(field('API key'), /key/i);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(send).toHaveBeenCalledTimes(1);
});

it.each([
  'https://example.com/v1?k=dummy-key',
  'https://user:secret@example.com',
  'https://example.com/a/../b',
  'https://example.com:88888/',
])('rejects unsafe endpoint %s before confirmation', async (url) => {
  const send = await newConnection();
  await select('API format', '2');
  await enter('Connection name', 'Work');
  await enter('HTTPS base URL', url);
  await enter('API key', 'dummy-key');
  await click('Find models');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expectInvalid(field('HTTPS base URL'), /HTTPS/i);
  expect(document.body.textContent).not.toContain('dummy-key');
  expect(send).not.toHaveBeenCalled();
});

it.each(['Model ID', 'Connection name', 'HTTPS base URL'])(
  'keeps a key accidentally pasted into %s out of confirmations and requests',
  async (label) => {
    const send = await newConnection();
    await select('API format', '2');
    await enter('Connection name', 'Work');
    await enter('HTTPS base URL', 'https://example.com/v1');
    await enter('Model ID', 'test-model');
    await enter('API key', 'dummy-key');
    await enter(label, field(label).value + '-dummy-key');
    await click('Test');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expectInvalid(field(label), /key/i);
    expect(send).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain('dummy-key');
    if (label === 'Model ID') {
      await click('Add model');
      expect(screen.queryByRole('checkbox')).toBeNull();
    }
  },
);

it('invalidates test feedback on edits and keeps manual models when changing accounts', async () => {
  const send = await newConnection();
  const success = 'Model returned valid JSON.';
  await enter('API key', 'dummy-key');
  await enter('Model ID', 'my-model');
  await click('Test');
  await decide();
  await screen.findByText(success);
  await enter('Model ID', 'second-model');
  expect(screen.queryByText(success)).toBeNull();
  await click('Add model');
  await click('Find models');
  await decide();
  const group = await screen.findByRole('group', { name: /Available models · 1 of 3/ });
  expect(within(group).getByRole('list').querySelectorAll('li')).toHaveLength(4);
  const all = within(group).getByRole<HTMLInputElement>('checkbox', { name: 'Select all' });
  expect(all.indeterminate).toBe(true);
  await fireEvent.click(all);
  await select('Default model', 'demo-pro');
  await click('Test');
  const summary = (await dialog()).textContent;
  expect(summary).toContain('demo-pro');
  expect(summary).toContain('https://api.openai.com/v1');
  await decide();
  await screen.findByText(success);
  await select('Default model', 'demo-fast');
  expect(screen.queryByText(success)).toBeNull();
  await click('Test');
  await decide();
  await screen.findByText(success);
  await enter('API key', 'another-key');
  expect(screen.queryByText(success)).toBeNull();
  expect(screen.queryByText('demo-fast')).toBeNull();
  expect(screen.queryByText('demo-pro')).toBeNull();
  expect(field('Default model').value).toBe('second-model');
  expect(send).toHaveBeenCalledTimes(4);
  expect(JSON.stringify([history.state, localStorage, sessionStorage])).not.toMatch(
    /dummy-key|another-key/,
  );
});

it('withdraws a pending removal when chat changes the saved target', async () => {
  const api = await savedConnection();
  const remove = vi.spyOn(api, 'providerRemoved');
  const next = await api.configuration();
  await enter('Connection name', 'My changes');
  await click('Remove');
  expect((await dialog()).textContent).toContain('Remove OpenAI?');
  next.revision++;
  next.providers[0].name = 'Reconnected';
  writeMockDb({ projects: [], configuration: next });
  await fireEvent(document, new Event('visibilitychange'));
  await screen.findByText(/Settings changed elsewhere/);
  await decide();
  expect(remove).not.toHaveBeenCalled();
  expect(field('Connection name').value).toBe('My changes');
  expect(button('Remove').disabled).toBe(true);
});

it('identifies the first missing field and requires a key only when it cannot be reused', async () => {
  await newConnection();
  expect(field('API key').required).toBe(true);
  await click('Test');
  expectInvalid(field('API key'), /key/);
  await enter('API key', 'example-key');
  await click('Test');
  expectInvalid(field('Model ID'), /model ID/);
});

it('keeps a connection when cancelling a discard inside Models and clears it on explicit discard', async () => {
  const send = await newConnection();
  await enter('API key', 'private-input');
  await enter('Model ID', 'example-model');
  await click('Cancel');
  await decide('cancel');
  expect(field('API key').value).toBe('private-input');
  expect(field('Model ID').value).toBe('example-model');
  await click('Cancel');
  await decide();
  await click('Add connection');
  expect(field('API key').value).toBe('');
  expect(field('Model ID').value).toBe('');
  expect(send).not.toHaveBeenCalled();
});

it('keeps intentional manual selections through an endpoint change but clears the key and result', async () => {
  await newConnection();
  await enter('Connection name', 'Local team');
  await enter('Model ID', 'manual-id');
  await click('Add model');
  await enter('API key', 'fake-key');
  await click('Test');
  await decide();
  await screen.findByText('Model returned valid JSON.');
  await select('API format', '2');
  expect(screen.queryByText('Model returned valid JSON.')).toBeNull();
  expect(field('API key').value).toBe('');
  expect(field('Connection name').value).toBe('Local team');
  expect(field('Default model').value).toBe('manual-id');
});

it('does not repeat a manual ID if the later key entry identifies it as a secret', async () => {
  const send = await newConnection();
  await enter('Model ID', 'wrong-field-key');
  await click('Add model');
  await enter('API key', 'wrong-field-key');
  await click('Test');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expectInvalid(field('Model ID'), /key/);
  expect(document.body.textContent).not.toContain('wrong-field-key');
  expect(send).not.toHaveBeenCalled();
});

it.each(['format', 'key', 'endpoint'])(
  'clears duplicated key material before changing the %s',
  async (change) => {
    const send = await newConnection();
    await select('API format', '2');
    await enter('HTTPS base URL', 'https://example.org/v1');
    await enter('Connection name', 'Work');
    await enter('API key', 'dummy-one');
    await enter('Model ID', 'dummy-one');
    if (change === 'format') await select('API format', '1');
    if (change === 'endpoint') await enter('HTTPS base URL', 'https://other.example.org/v1');
    await enter('API key', 'dummy-two');
    await click('Test');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(field('Model ID').value).toBe('');
    expect(document.body.textContent).not.toContain('dummy-one');
    expect(send).not.toHaveBeenCalled();
  },
);

it('hides even unselected manual models when a new key matches one', async () => {
  const send = await newConnection();
  await enter('Model ID', 'dummy-manual-key');
  await click('Add model');
  await fireEvent.click(screen.getByRole('checkbox', { name: 'dummy-manual-key' }));
  await enter('API key', 'dummy-manual-key');
  expect(document.body.textContent).not.toContain('dummy-manual-key');
  await click('Find models');
  expectInvalid(field('Model ID'), /key/);
  expect(send).not.toHaveBeenCalled();
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('locks the provider list after verification until configuration has reloaded', async () => {
  const api = await savedConnection();
  const next = await api.configuration();
  next.revision++;
  next.providers[0].name = 'Changed';
  const pending = deferred<typeof next>();
  vi.spyOn(api, 'configuration').mockReturnValueOnce(pending.promise);
  await enter('Connection name', 'Changed');
  await click('Verify and save');
  await decide();
  await screen.findByRole('button', { name: 'Edit' });
  expect(button('Edit').disabled).toBe(true);
  expect(button('Add connection').disabled).toBe(true);
  pending.resolve(next);
  await screen.findByText('Changed');
  await click('Edit');
  expect(field('Connection name').value).toBe('Changed');
});

it('lands on Settings and offers a way back before the first configuration loads or after it fails', async () => {
  const api = setup();
  const pending = deferred<Awaited<ReturnType<typeof api.configuration>>>();
  vi.spyOn(api, 'configuration').mockReturnValueOnce(pending.promise);
  render(App, { api });
  await click('Settings');
  const title = await screen.findByRole('heading', { name: 'Settings', level: 1 });
  expect(document.activeElement).toBe(title);
  expect(button('Open PRs').disabled).toBe(false);
  pending.reject(new Error('Internal failure'));
  await screen.findByRole('button', { name: 'Try again' });
  expect(screen.getByRole('heading', { level: 1 })).toBe(title);
  expect(document.activeElement).toBe(title);
  await click('Open PRs');
  await waitFor(() => expect(document.activeElement).toBe(button('Settings')));
});

it('keeps the focused Settings heading mounted when the first configuration arrives', async () => {
  const api = setup();
  const config = await api.configuration();
  const pending = deferred<typeof config>();
  vi.spyOn(api, 'configuration').mockReturnValueOnce(pending.promise);
  render(App, { api });
  await click('Settings');
  const title = await screen.findByRole('heading', { name: 'Settings', level: 1 });
  expect(document.activeElement).toBe(title);
  pending.resolve(config);
  await screen.findByRole('button', { name: 'Defaults' });
  expect(screen.getByRole('heading', { level: 1 }) === title).toBe(true);
  expect(document.activeElement).toBe(title);
});

it('removes a copied key when a paste replaces the password without blur', async () => {
  const send = await newConnection();
  await enter('Model ID', 'dummy-one');
  const password = field('API key');
  password.focus();
  for (const value of ['dummy-one', 'dummy-two'])
    await fireEvent.input(password, { inputType: 'insertFromPaste', target: { value } });
  expect(document.activeElement).toBe(password);
  await click('Verify and save');
  expect(document.querySelector('dialog[open]')).toBeNull();
  expectInvalid(field('Model ID'), /model ID/);
  expect(field('Model ID').value).toBe('');
  expect(send).not.toHaveBeenCalled();
});

it.each([
  ['paste', 'deleteContentBackward'],
  ['paste', 'deleteContentForward'],
  ['type', 'deleteContentBackward'],
  ['type', 'deleteContentForward'],
])(
  'preserves manual details and removes copies of the whole key on %s then repeated %s',
  async (method, inputType) => {
    const send = await newConnection();
    await select('API format', '2');
    await enter('Connection name', 'dev');
    await enter('HTTPS base URL', 'https://dev.example.com');
    await enter('Model ID', 'demo');
    await click('Add model');
    await enter('Model ID', 'dummy-key-d');
    const password = field('API key');
    password.focus();
    let value = 'dummy-key-d';
    if (method === 'paste')
      await fireEvent.input(password, { inputType: 'insertFromPaste', target: { value } });
    else await typeKey(value);
    while (value) {
      value = inputType === 'deleteContentBackward' ? value.slice(0, -1) : value.slice(1);
      await fireEvent.input(password, { inputType, target: { value } });
    }
    await fireEvent.input(password, {
      inputType: 'insertFromPaste',
      target: { value: 'alternative' },
    });
    expect(field('Connection name').value).toBe('dev');
    expect(field('HTTPS base URL').value).toBe('https://dev.example.com');
    expect(field('Default model').value).toBe('demo');
    expect(field('Model ID').value).toBe('');
    await click('Test');
    const summary = (await dialog()).textContent;
    expect(summary).toContain('https://dev.example.com');
    expect(summary).toContain('demo.');
    expect(summary).not.toMatch(/dummy-key|alternative/);
    await decide('cancel');
    expect(send).not.toHaveBeenCalled();
  },
);

it.each(['correct', 'blur', 'paste'])(
  'never repeats a copied model after a partial deletion and %s',
  async (action) => {
    const send = await newConnection();
    const secret = 'dummy-key';
    await enter('Model ID', secret);
    const password = field('API key');
    await typeKey(secret);
    await fireEvent.input(password, {
      inputType: 'deleteContentBackward',
      target: { value: secret.slice(0, -1) },
    });
    if (action === 'correct') await typeKey('z');
    if (action === 'blur') await fireEvent.blur(password);
    if (action === 'paste')
      await fireEvent.input(password, {
        inputType: 'insertFromPaste',
        target: { value: 'other-key' },
      });
    await click('Test');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(field('Model ID').value).toBe('');
    expect(send).not.toHaveBeenCalled();
  },
);

it('keeps the manual connection when correcting a typo in a partially typed key', async () => {
  const send = await newConnection();
  await select('API format', '2');
  await enter('Connection name', 'dev');
  await enter('HTTPS base URL', 'https://dev.example.com');
  await enter('Model ID', 'demo');
  await click('Add model');
  const password = field('API key');
  await typeKey('de');
  await fireEvent.input(password, { inputType: 'deleteContentBackward', target: { value: 'd' } });
  await typeKey('ummy-key-d');
  expect(field('Connection name').value).toBe('dev');
  expect(field('HTTPS base URL').value).toBe('https://dev.example.com');
  expect(field('Default model').value).toBe('demo');
  await click('Test');
  expect((await dialog()).textContent).toContain('demo.');
  await decide('cancel');
  expect(send).not.toHaveBeenCalled();
});

it('keeps unrelated model details when typing a longer password with the same prefix', async () => {
  await newConnection();
  await enter('Model ID', 'demo');
  const password = field('API key');
  await typeKey('d');
  await fireEvent.input(password, { inputType: 'deleteContentBackward', target: { value: '' } });
  const value = 'demo-credentials';
  await typeKey(value);
  expect(field('Model ID').value).toBe('demo');
  await click('Test');
  expect((await dialog()).textContent).toContain('demo.');
  expect((await dialog()).textContent).not.toContain(value);
  await decide('cancel');
});

it.each([true, false])(
  'locks the connection through a delayed Discard and reload (success %s)',
  async (success) => {
    const api = await savedConnection();
    const next = await api.configuration();
    next.revision++;
    next.providers[0].name = 'Updated elsewhere';
    await enter('Connection name', 'My change');
    await enter('API key', 'fake-password');
    writeMockDb({ projects: [], configuration: next });
    await fireEvent(document, new Event('visibilitychange'));
    await screen.findByText(/Settings changed elsewhere/);
    const delayed = deferred<typeof next>();
    vi.spyOn(api, 'configuration').mockReturnValueOnce(delayed.promise);
    await click('Discard and reload');
    await decide();
    const group = screen.getByRole<HTMLFieldSetElement>('group', { name: 'Connection details' });
    expect(group.disabled).toBe(true);
    expect(group.getAttribute('aria-busy')).toBe('true');
    expect(button('Open PRs').disabled).toBe(true);
    if (success) {
      delayed.resolve(next);
      await screen.findByText('Updated elsewhere');
      expect(screen.queryByLabelText('API key')).toBeNull();
    } else {
      delayed.reject(new Error('transport'));
      await screen.findByText(/Could not reload settings/);
      expect(group.disabled).toBe(false);
      expect(field('Connection name').value).toBe('My change');
      expect(field('API key').value).toBe('fake-password');
    }
  },
);

it('points to the exact duplicate skill when names only differ after Unicode case folding', async () => {
  const api = await settings();
  const save = vi.spyOn(api, 'settingsSaved');
  await click('Skills');
  await enter('Skill name', 'Straße');
  await click('+ New skill');
  await enter('Skill name', 'Strasse');
  await enter('Review instructions', 'Preserve these instructions.');
  await click('Defaults');
  await click('Save settings');
  await waitFor(() => expectInvalid(field('Skill name'), /unique/));
  expect(field('Skill name').value).toBe('Strasse');
  expect(field('Review instructions').value).toBe('Preserve these instructions.');
  expect(save).not.toHaveBeenCalled();
});
