const KEY_PROFILE = "dice_run_profile_v1";
const KEY_ACTIVE = "dice_run_active_v1";

const DEFAULT_PROFILE = {
  bestScore: 0,
  bestRoll: 0,
  bestRound: 0,
  totalRuns: 0,
  muted: false
};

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
        if (str.length < 3800) {
          this.cloud.setItem(key, str, () => {});
        }
      }
    } catch (_) {}
  }

  loadLocalProfile() {
    return { ...DEFAULT_PROFILE, ...(this._readLocal(KEY_PROFILE) || {}) };
  }

  loadLocalRun() {
    return this._readLocal(KEY_ACTIVE);
  }

  async syncFromCloud(currentProfile) {
    const cloudProf = await this._readCloud(KEY_PROFILE);
    if (!cloudProf) return currentProfile;
    const merged = {
      bestScore: Math.max(currentProfile.bestScore || 0, cloudProf.bestScore || 0),
      bestRoll: Math.max(currentProfile.bestRoll || 0, cloudProf.bestRoll || 0),
      bestRound: Math.max(currentProfile.bestRound || 0, cloudProf.bestRound || 0),
      totalRuns: Math.max(currentProfile.totalRuns || 0, cloudProf.totalRuns || 0),
      muted: typeof currentProfile.muted === "boolean" ? currentProfile.muted : !!cloudProf.muted
    };
    this._writeLocal(KEY_PROFILE, merged);
    return merged;
  }

  async loadCloudRunIfMissing() {
    return await this._readCloud(KEY_ACTIVE);
  }

  saveProfile(profile) {
    this._writeLocal(KEY_PROFILE, profile);
    this._writeCloud(KEY_PROFILE, profile);
  }

  saveActiveRun(run) {
    this._writeLocal(KEY_ACTIVE, run);
    this._writeCloud(KEY_ACTIVE, run);
  }

  clearActiveRun() {
    this._writeLocal(KEY_ACTIVE, null);
    this._writeCloud(KEY_ACTIVE, null);
  }
}
