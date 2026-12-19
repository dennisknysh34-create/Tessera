const KEY_META = "tessera_v5_meta";
const KEY_RUN = "tessera_v5_run";

export class StorageManager {
  constructor() {
    const tg = window.Telegram && window.Telegram.WebApp;
    this.cloud = tg && tg.CloudStorage ? tg.CloudStorage : null;
  }

  _readLocal(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  _writeLocal(key, obj) {
    try {
      if (obj === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(obj));
    } catch (_) {}
  }

  _readCloud(key) {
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
        this.cloud.getItem(key, (err, val) => {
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

  _writeCloud(key, obj) {
    if (!this.cloud) return;
    try {
      if (obj === null) {
        this.cloud.removeItem(key, () => {});
      } else {
        const str = JSON.stringify(obj);
        if (str.length < 3850) {
          this.cloud.setItem(key, str, () => {});
        }
      }
    } catch (_) {}
  }

  loadMetaLocal() {
    return this._readLocal(KEY_META);
  }

  saveMeta(meta) {
    const payload = { ...meta, savedAt: Date.now() };
    this._writeLocal(KEY_META, payload);
    this._writeCloud(KEY_META, payload);
  }

  async loadMetaCloud() {
    return await this._readCloud(KEY_META);
  }

  loadRunLocal() {
    return this._readLocal(KEY_RUN);
  }

  saveRun(run) {
    this._writeLocal(KEY_RUN, run);
    this._writeCloud(KEY_RUN, run);
  }

  clearRun() {
    this._writeLocal(KEY_RUN, null);
    this._writeCloud(KEY_RUN, null);
  }
}
