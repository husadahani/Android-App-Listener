const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const TERMUX_API = '/data/data/com.termux/files/usr/bin/termux-notification-list';
const LOG_DIR = path.join(__dirname, 'logs');

if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

class NotificationListener {
  constructor(options = {}) {
    this.pollInterval = options.pollInterval || 2000;
    this.filterPackages = options.filter || [];   // empty = all
    this.seen = new Map();                         // key -> notification
    this.running = false;
    this.timer = null;
    this.callbacks = [];
  }

  onNotification(cb) {
    this.callbacks.push(cb);
  }

  async fetchNotifications() {
    return new Promise((resolve, reject) => {
      execFile(TERMUX_API, [], { timeout: 8000 }, (err, stdout, stderr) => {
        if (err) return reject(err);
        try {
          const data = JSON.parse(stdout);
          resolve(Array.isArray(data) ? data : []);
        } catch (e) {
          reject(new Error(`JSON parse error: ${e.message}\nRaw: ${stdout.slice(0,200)}`));
        }
      });
    });
  }

  diff(oldList, newList) {
    const oldMap = new Map();
    for (const n of oldList) oldMap.set(n.key, n);
    const newMap = new Map();
    for (const n of newList) newMap.set(n.key, n);

    const added = [];
    const updated = [];
    const removed = [];

    for (const [key, n] of newMap) {
      if (!oldMap.has(key)) {
        if (this.seen.has(key)) {
          updated.push({ type: 'updated', ...n });
        } else {
          added.push({ type: 'new', ...n });
        }
        this.seen.set(key, n);
      }
    }

    for (const [key, n] of oldMap) {
      if (!newMap.has(key)) {
        removed.push({ type: 'removed', ...n });
        this.seen.delete(key);
      }
    }

    return { added, updated, removed };
  }

  filter(list) {
    if (this.filterPackages.length === 0) return list;
    return list.filter(n => this.filterPackages.includes(n.packageName));
  }

  logToFile(events) {
    const hour = new Date().toISOString().slice(0, 13).replace('T', '_');
    const file = path.join(LOG_DIR, `notif_${hour}.jsonl`);
    for (const e of events) {
      fs.appendFileSync(file, JSON.stringify({ time: new Date().toISOString(), ...e }) + '\n');
    }
  }

  async tick() {
    if (!this.running) return;
    try {
      const current = this.filter(await this.fetchNotifications());
      const previous = [...this.seen.values()];
      const { added, updated, removed } = this.diff(previous, current);
      const allEvents = [...added, ...updated, ...removed];

      if (allEvents.length > 0) {
        this.logToFile(allEvents);
        for (const cb of this.callbacks) {
          try { cb(allEvents, current); } catch (e) { /* ignore */ }
        }
      }

      // seed on first run (no diff event)
      if (this.seen.size === 0 && current.length > 0) {
        for (const n of current) this.seen.set(n.key, n);
      }
    } catch (e) {
      console.error('[Listener] Error:', e.message);
    }
    this.timer = setTimeout(() => this.tick(), this.pollInterval);
  }

  start() {
    if (this.running) return;
    this.running = true;
    console.log(`[Listener] Started (poll: ${this.pollInterval}ms, filter: ${this.filterPackages.length ? this.filterPackages.join(', ') : 'ALL'})`);
    this.tick();
  }

  stop() {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    console.log('[Listener] Stopped');
  }

  getState() {
    return [...this.seen.values()];
  }
}

module.exports = NotificationListener;
