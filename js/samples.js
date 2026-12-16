/* Mono 44.1 kHz PCM stays in IndexedDB. Projects and undo history only store keys. */
(function (DL) {
  'use strict';
  const rate = 44100,
    maxSeconds = 5;
  const bank = new Map();
  let db;
  function transaction(mode, action) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('sounds', mode);
      tx.onabort = () => reject(tx.error);
      const result = action(tx.objectStore('sounds'));
      tx.oncomplete = () => resolve(result?.result);
    });
  }
  function cache(item) {
    const buffer = new AudioBuffer({ numberOfChannels: 1, length: item.pcm.length, sampleRate: rate });
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = item.pcm[i] / 32768;
    bank.set(item.key, { ...item, buffer });
  }
  const ready = (async () => {
    try {
      db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('drumlab-samples', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('sounds', { keyPath: 'key' });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const items = await transaction('readonly', (s) => s.getAll());
      items.forEach(cache);
    } catch {
      db = null;
    }
  })();
  async function put(items) {
    await ready;
    if (!db) throw Error('Sample storage unavailable. Allow site storage and try again.');
    const incoming = new Map();
    for (const item of items) {
      const old = bank.get(item.key) || incoming.get(item.key);
      if (old) {
        if (old.pcm.length !== item.pcm.length || old.pcm.some((v, i) => v !== item.pcm[i]))
          throw Error('Sample ID conflict');
      } else incoming.set(item.key, item);
    }
    if (
      [...bank.values(), ...incoming.values()].reduce((sum, x) => sum + x.pcm.byteLength, 0) >
      16 * 1024 * 1024
    )
      throw Error('The 16 MB sample library is full. Back up and delete unused samples first.');
    await transaction('readwrite', (store) => incoming.forEach((item) => store.add(item)));
    incoming.forEach(cache);
  }
  async function add(name, channel) {
    if (channel.length > rate * maxSeconds || channel.length < rate * 0.005)
      throw Error('Trim the sample to 5 ms – 5 s.');
    const pcm = Int16Array.from(channel, (x) => Math.min(32767, Math.max(-32768, Math.round(x * 32768))));
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
      v.toString(16).padStart(2, '0'),
    ).join('');
    await put([{ name: name.slice(0, 60), pcm, key }]);
    return key;
  }
  async function remove(key) {
    await transaction('readwrite', (store) => store.delete(key));
    bank.delete(key);
  }
  async function backup() {
    await ready;
    return [...bank.values()].map(({ name, key, pcm }) => {
      let text = '';
      const bytes = new Uint8Array(pcm.buffer);
      for (let i = 0; i < bytes.length; i += 16384)
        text += String.fromCharCode(...bytes.subarray(i, i + 16384));
      return { key, name, audio: btoa(text) };
    });
  }
  async function restore(items = []) {
    if (!Array.isArray(items)) throw Error('Invalid sample list');
    if (!items.length) return;
    await put(
      items.map(({ name, key, audio }) => {
        if (
          typeof name !== 'string' ||
          !/^[a-f0-9]{32}$/.test(key) ||
          typeof audio !== 'string' ||
          audio.length > (rate * maxSeconds * 8) / 3
        )
          throw Error('Invalid sample');
        const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
        if (!bytes.length || bytes.length % 2) throw Error('Invalid audio');
        return { name: name.slice(0, 60), key, pcm: new Int16Array(bytes.buffer) };
      }),
    );
  }
  DL.samples = { rate, maxSeconds, bank, ready, add, remove, backup, restore };
})(window.DL);
