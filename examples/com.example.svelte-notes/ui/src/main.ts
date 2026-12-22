// Entry point, compiled to gui/app.js. Pana's page (gui/index.html) does:
//   import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
//   import { start } from './app.js';
//   start(Trick({ id: location.pathname.split('/')[2] }));
import { mount } from 'svelte';
import App from './App.svelte';
import { createApi } from './lib/api';
import type { TrickSdk } from './lib/sdk';
import './app.css';

export function start(trick: TrickSdk) {
  const target = document.getElementById('app');
  if (!target) throw new Error('#app is missing from index.html');
  return mount(App, { target, props: { api: createApi(trick) } });
}

// `npm run trick:dev`: no Pana around the page, so run on the mock SDK.
// The build drops this block, and the mock with it.
if (import.meta.env.DEV) {
  void import('./dev/mock-sdk').then(({ Trick }) =>
    start(Trick({ id: 'com.example.svelte-notes' })),
  );
}
