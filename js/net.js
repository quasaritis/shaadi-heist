// Networking for Shaadi Heist.
// Host-authoritative. Two broadcast topics per room:
//   sh-CODE      host -> everyone (snapshots, lobby, start/end). Everyone subscribes.
//   sh-CODE-in   clients -> host (join, position/actions). Only the host subscribes.
// Clients post to the -in topic over Realtime's REST endpoint, so they never receive
// each other's inputs. That keeps a 6-player room well under the free-tier message quota.

const SB_URL = 'https://tqlfzbbdderhifhaomai.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRxbGZ6YmJkZGVyaGlmaGFvbWFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5MTQ4OTMsImV4cCI6MjEwNzQ5MDg5M30.u3NjU-9eGLhJd7HixMHrftfbUrhXXtnPXWNXGGVwjG0';

class SupaNet {
  constructor(code, isHost) {
    this.code = code;
    this.isHost = isHost;
    this.onMain = () => {};
    this.onIn = () => {};
    this.mainCh = null;
    this.inCh = null;
    this.inflight = 0;
  }

  async connect() {
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error('Multiplayer library did not load. Check your connection and refresh.');
    }
    this.client = window.supabase.createClient(SB_URL, SB_KEY, {
      realtime: { params: { eventsPerSecond: 40 } },
    });
    const main = this.client.channel('sh-' + this.code, {
      config: { broadcast: { self: false, ack: false } },
    });
    main.on('broadcast', { event: 'm' }, ({ payload }) => this.onMain(payload));
    await this._subscribe(main);
    this.mainCh = main;

    if (this.isHost) {
      const inc = this.client.channel('sh-' + this.code + '-in', {
        config: { broadcast: { self: false, ack: false } },
      });
      inc.on('broadcast', { event: 'i' }, ({ payload }) => this.onIn(payload));
      await this._subscribe(inc);
      this.inCh = inc;
    }
  }

  _subscribe(ch) {
    return new Promise((resolve, reject) => {
      let done = false;
      const t = setTimeout(() => {
        if (!done) { done = true; reject(new Error('Could not reach the shaadi server. Try again.')); }
      }, 9000);
      ch.subscribe((status) => {
        if (done) return;
        if (status === 'SUBSCRIBED') { done = true; clearTimeout(t); resolve(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          done = true; clearTimeout(t); reject(new Error('Shaadi server said no (' + status + '). Try again.'));
        }
      });
    });
  }

  // host -> all
  sendMain(payload) {
    if (!this.mainCh) return;
    this.mainCh.send({ type: 'broadcast', event: 'm', payload });
  }

  // client -> host, via REST so other clients never receive it
  sendIn(payload, opts = {}) {
    if (this.inflight > 2 && !opts.force) return false;
    this.inflight++;
    const body = JSON.stringify({
      messages: [{ topic: 'sh-' + this.code + '-in', event: 'i', payload, private: false }],
    });
    fetch(SB_URL + '/realtime/v1/api/broadcast', {
      method: 'POST',
      keepalive: !!opts.keepalive,
      headers: {
        'Content-Type': 'application/json',
        apikey: SB_KEY,
        Authorization: 'Bearer ' + SB_KEY,
      },
      body,
    }).catch(() => {}).finally(() => { this.inflight--; });
    return true;
  }

  close() {
    try { this.client && this.client.removeAllChannels(); } catch (e) {}
  }
}

// The host saves one row per finished round to the shaadi_plays table.
// Insert-only: the anon key can add rows but never read them back.
function logPlay(row) {
  if (!(net instanceof SupaNet)) return; // skip local test rooms
  fetch(SB_URL + '/rest/v1/shaadi_plays', {
    method: 'POST',
    keepalive: true,
    headers: {
      'Content-Type': 'application/json',
      apikey: SB_KEY,
      Authorization: 'Bearer ' + SB_KEY,
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
  }).catch(() => {});
}

// Same-browser transport for testing (?local=1): tabs talk over BroadcastChannel.
class LocalNet {
  constructor(code, isHost) {
    this.code = code;
    this.isHost = isHost;
    this.onMain = () => {};
    this.onIn = () => {};
  }
  async connect() {
    this.main = new BroadcastChannel('sh-' + this.code);
    this.main.onmessage = (e) => this.onMain(e.data);
    this.inc = new BroadcastChannel('sh-' + this.code + '-in');
    if (this.isHost) this.inc.onmessage = (e) => this.onIn(e.data);
  }
  sendMain(payload) { this.main.postMessage(payload); }
  sendIn(payload) { this.inc.postMessage(payload); return true; }
  close() { try { this.main.close(); this.inc.close(); } catch (e) {} }
}

function makeNet(code, isHost) {
  const local = new URLSearchParams(location.search).get('local') === '1';
  return local ? new LocalNet(code, isHost) : new SupaNet(code, isHost);
}
