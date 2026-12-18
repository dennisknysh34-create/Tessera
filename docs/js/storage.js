const KEY_SAVE = "tessera_inc_save_v1";

export class StorageManager {
  constructor() {
    const tg = window.Telegram && window.Telegram.WebApp;
    this.cloud = tg && tg.CloudStorage ? tg.CloudStorage : null;
  }

  loadLocal() {
    try {
      const raw = window.localStorage.getItem(KEY_SAVE);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  save(stateObj) {
    const payload = { ...stateObj, savedAt: Date.now() };
    try {
      window.localStorage.setItem(KEY_SAVE, JSON.stringify(payload));
    } catch (_) {}
    if (this.cloud) {
      try {
        const str = JSON.stringify(payload);
        if (str.length < 3900) {
          this.cloud.setItem(KEY_SAVE, str, () => {});
        }
      } catch (_) {}
    }
  }

  loadCloud() {
    return new Promise((resolve) => {
      if (!this.cloud) return resolve(null);
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          resolve(null);
        }
      }, 1500);
      try {
        this.cloud.getItem(KEY_SAVE, (err, val) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (err || !val) return resolve(null);
          try {
            resolve(JSON.parse(val));
          } catch (_) {
            resolve(null);
          }
        });
      } catch (_) {
        clearTimeout(timer);
        resolve(null);
      }
    });
  }

  clear() {
    try {
      window.localStorage.removeItem(KEY_SAVE);
    } catch (_) {}
    if (this.cloud) {
      try {
        this.cloud.removeItem(KEY_SAVE, () => {});
      } catch (_) {}
    }
  }
}
