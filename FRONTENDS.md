# Frontend integrations

Mount the managed backend first. All examples use its same-origin /auth routes. Browser-only OAuth is deferred.

For HTML, bundle the SDK into /auth-client.js before serving the page. For a split development server, proxy /auth to the backend and configure its public browser origin. See https://anyoauth.com/docs/frontend-integrations/.

## React

```jsx
import { useEffect, useState } from 'react';
import * as anyoauth from '@anyoauth/client';

export default function Login() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    anyoauth.getProfile().then(setUser).catch(() => setError('Could not load your session.'));
  }, []);

  async function signOut() {
    try { await anyoauth.logout(); setUser(null); }
    catch { setError('Could not sign out.'); }
  }

  return <section>
    {error && <p role="alert">{error}</p>}
    {user ? <>
      <p>Signed in as {user.name ?? user.username ?? user.subject}</p>
      <button onClick={signOut}>Sign out</button>
    </> : <>
      <button onClick={() => anyoauth.startLogin("google")}>Google</button>
      <button onClick={() => anyoauth.startLogin("github")}>GitHub</button>
    </>}
  </section>;
}
```

## Vue

```vue
<script setup>
import { onMounted, ref } from 'vue';
import * as anyoauth from '@anyoauth/client';

const user = ref(null);
const error = ref('');
onMounted(() => {
  anyoauth.getProfile().then(value => { user.value = value; })
    .catch(() => { error.value = 'Could not load your session.'; });
});
async function signOut() {
  try { await anyoauth.logout(); user.value = null; }
  catch { error.value = 'Could not sign out.'; }
}
</script>

<template>
  <section>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="user">
      <p>Signed in as {{ user.name ?? user.username ?? user.subject }}</p>
      <button @click="signOut">Sign out</button>
    </template>
    <template v-else>
      <button @click="anyoauth.startLogin('google')">Google</button>
      <button @click="anyoauth.startLogin('github')">GitHub</button>
    </template>
  </section>
</template>
```

## Astro

```astro
<section>
  <p id="auth-status">Loading your session…</p>
  <div id="login-buttons" hidden>
    <button id="google">Google</button>
    <button id="github">GitHub</button>
  </div>
  <button id="logout" hidden>Sign out</button>
</section>

<script>
  import * as anyoauth from '@anyoauth/client';

  document.querySelector('#google').addEventListener('click', () => anyoauth.startLogin("google"));
  document.querySelector('#github').addEventListener('click', () => anyoauth.startLogin("github"));
  document.querySelector('#logout').addEventListener('click', async () => {
    try { await anyoauth.logout(); window.location.reload(); }
    catch { document.querySelector('#auth-status').textContent = 'Could not sign out.'; }
  });
  try {
    const user = await anyoauth.getProfile();
    document.querySelector('#login-buttons').hidden = Boolean(user);
    document.querySelector('#logout').hidden = !user;
    document.querySelector('#auth-status').textContent = user
      ? 'Signed in as ' + (user.name ?? user.username ?? user.subject)
      : 'Choose Google or GitHub.';
  } catch {
    document.querySelector('#auth-status').textContent = 'Could not load your session.';
  }
</script>
```

## HTML

```html
<section>
  <p id="auth-status">Loading your session…</p>
  <div id="login-buttons" hidden>
    <button id="google">Google</button>
    <button id="github">GitHub</button>
  </div>
  <button id="logout" hidden>Sign out</button>
</section>

<script type="module">
  import * as anyoauth from '/auth-client.js';

  document.querySelector('#google').addEventListener('click', () => anyoauth.startLogin("google"));
  document.querySelector('#github').addEventListener('click', () => anyoauth.startLogin("github"));
  document.querySelector('#logout').addEventListener('click', async () => {
    try { await anyoauth.logout(); window.location.reload(); }
    catch { document.querySelector('#auth-status').textContent = 'Could not sign out.'; }
  });
  try {
    const user = await anyoauth.getProfile();
    document.querySelector('#login-buttons').hidden = Boolean(user);
    document.querySelector('#logout').hidden = !user;
    document.querySelector('#auth-status').textContent = user
      ? 'Signed in as ' + (user.name ?? user.username ?? user.subject)
      : 'Choose Google or GitHub.';
  } catch {
    document.querySelector('#auth-status').textContent = 'Could not load your session.';
  }
</script>
```

## Svelte

```svelte
<script>
import { onMount } from 'svelte';
import * as anyoauth from '@anyoauth/client';

let user = $state(null);
let error = $state('');
onMount(() => {
  anyoauth.getProfile().then(value => { user = value; })
    .catch(() => { error = 'Could not load your session.'; });
});
async function signOut() {
  try { await anyoauth.logout(); user = null; }
  catch { error = 'Could not sign out.'; }
}
</script>

<section>
  {#if error}<p role="alert">{error}</p>{/if}
  {#if user}
    <p>Signed in as {user.name ?? user.username ?? user.subject}</p>
    <button onclick={signOut}>Sign out</button>
  {:else}
    <button onclick={() => anyoauth.startLogin("google")}>Google</button>
    <button onclick={() => anyoauth.startLogin("github")}>GitHub</button>
  {/if}
</section>
```

## Next.js

```jsx
'use client';

import { useEffect, useState } from 'react';
import * as anyoauth from '@anyoauth/client';

export default function Login() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    anyoauth.getProfile().then(setUser).catch(() => setError('Could not load your session.'));
  }, []);

  async function signOut() {
    try { await anyoauth.logout(); setUser(null); }
    catch { setError('Could not sign out.'); }
  }

  return <section>
    {error && <p role="alert">{error}</p>}
    {user ? <>
      <p>Signed in as {user.name ?? user.username ?? user.subject}</p>
      <button onClick={signOut}>Sign out</button>
    </> : <>
      <button onClick={() => anyoauth.startLogin("google")}>Google</button>
      <button onClick={() => anyoauth.startLogin("github")}>GitHub</button>
    </>}
  </section>;
}
```

## Nuxt

```vue
<script setup>
import { onMounted, ref } from 'vue';
import * as anyoauth from '@anyoauth/client';

const user = ref(null);
const error = ref('');
onMounted(() => {
  anyoauth.getProfile().then(value => { user.value = value; })
    .catch(() => { error.value = 'Could not load your session.'; });
});
async function signOut() {
  try { await anyoauth.logout(); user.value = null; }
  catch { error.value = 'Could not sign out.'; }
}
</script>

<template>
  <section>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="user">
      <p>Signed in as {{ user.name ?? user.username ?? user.subject }}</p>
      <button @click="signOut">Sign out</button>
    </template>
    <template v-else>
      <button @click="anyoauth.startLogin('google')">Google</button>
      <button @click="anyoauth.startLogin('github')">GitHub</button>
    </template>
  </section>
</template>
```
