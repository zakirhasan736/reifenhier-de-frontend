'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Bell, CloudSun, LogOut, Snowflake, Sun } from 'lucide-react';
import { AreaChart, HBars, type Point } from './charts';
import AutoApiPanel, { type AutoApiData } from './AutoApiPanel';
import ConversionPanel from './ConversionPanel';
import AwinComparePanel from './AwinComparePanel';
import ReviewsPanel from './ReviewsPanel';
import CarPhotosPanel from './CarPhotosPanel';
import SubscribersPanel from './SubscribersPanel';

const API = (process.env.NEXT_PUBLIC_API_URL || 'https://api.reifexa.de').replace(/\/$/, '');
const TOKEN_KEY = 'rx_ops_token';

type Preset = 'today' | 'yesterday' | 'last7' | 'last28' | 'custom';
type Tab = 'overview' | 'subscribers' | 'transactions' | 'auto-api' | 'tracking' | 'reviews' | 'car-photos' | 'homepage' | 'jobs';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'subscribers', label: 'Subscribers' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'auto-api', label: 'Auto-API' },
  { id: 'tracking', label: 'Tracking' },
  { id: 'reviews', label: 'Customer reviews' },
  { id: 'car-photos', label: 'Autofotos' },
  { id: 'homepage', label: 'Homepage' },
  { id: 'jobs', label: 'Jobs' },
];
type Totals = { views: number; clicks: number; sales: number; amount: number; profit: number };
type Series = {
  grain: 'hour' | 'day';
  totals: Totals;
  previous: Totals;
  points: (Point & { date: string })[];
  vendors: { vendor: string; sales: number; saleAmount: number; commission: number }[];
  statuses: { status: string; count: number; amount: number }[];
  topClicks: { name: string; clicks: number }[];
  topPages: { page: string; views: number }[];
};
type Tx = {
  transactionId: string;
  merchantName?: string;
  saleAmount?: number;
  commission?: number;
  status?: string;
  transactionDate?: string;
};
type Job = { alive: boolean; lastSuccess?: string | null; lastError?: string; progress?: number };
type Jobs = { import: Job; feedPrices: Job; shopPrices: Job };
type HomeProduct = {
  _id: string;
  slug?: string;
  product_name?: string;
  brand_name?: string;
  product_image?: string | string[];
  awin_image_url?: string;
  merchant_thumb_url?: string;
  search_price?: number;
  cheapest_offer?: number;
};
type Homepage = { title: string; category: string; seasons: string[]; products: HomeProduct[] };
type TrackingSample = {
  product?: string;
  slug?: string;
  vendor?: string;
  vendorId?: string;
  decoded?: string | null;
  merchantDeepLink?: string;
  feedPublisherId?: string;
  feedMerchantId?: string;
  finalUrl?: string;
  forcedA?: string;
  forcedM?: string;
  clickref?: string;
  ours?: boolean;
  problems?: string[];
};
type Tracking = {
  publisherId?: string | null;
  config?: {
    publisherIdSet?: boolean;
    webhookConfigured?: boolean;
    pollerConfigured?: boolean;
    vapidConfigured?: boolean;
    cloakSecretSet?: boolean;
  };
  today?: {
    localClicks?: number;
    awinClicks?: number;
    pending?: number;
    approved?: number;
    declined?: number;
    tinyCommission?: number;
  };
  lastTransaction?: { createdAt?: string; source?: string; merchantName?: string; saleAmount?: number; commission?: number; status?: string; clickRef?: string } | null;
  pushDevices?: number;
  suspicious?: { vendor: string; vendorId?: string; clicks: number; sales: number; commission?: number }[];
  samples?: TrackingSample[];
};
type TodayTx = { transactionId: string; merchantName?: string; saleAmount?: number; commission?: number; status?: string; transactionDate?: string | null };
type WheelMoney = { sales: number; amount: number; profit: number };
type WheelStats = {
  catalog: number;
  clicks: { today: number; yesterday: number; last7: number; last28: number; total: number };
  sales: { today: WheelMoney; last7: WheelMoney; last28: WheelMoney; total: WheelMoney };
  recent: { transactionId: string; wheel: string; slug: string; merchantName: string; saleAmount: number; commission: number; status: string; transactionDate: string | null }[];
};
type Overview = {
  wheels?: WheelStats | null;
  products: number;
  sales: { total: number; amount: number; profit: number };
  today?: Totals & { transactions?: TodayTx[] };
};

const RANGES: { id: Preset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last28', label: 'Last 28 days' },
  { id: 'custom', label: 'Custom' },
];

const SEASON_META: Record<string, { icon: typeof Sun; blurb: string }> = {
  Sommerreifen: { icon: Sun, blurb: 'Summer tyres on the homepage hero and the featured list.' },
  Winterreifen: { icon: Snowflake, blurb: 'Winter tyres on the homepage hero and the featured list.' },
  Ganzjahresreifen: { icon: CloudSun, blurb: 'All-season tyres on the homepage hero and the featured list.' },
};

const eur = (n?: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
const num = (n?: number) => new Intl.NumberFormat('de-DE').format(Number(n) || 0);
const when = (d?: string | null) => (d ? new Date(d).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–');

type SalesSync = { configured: boolean; at: string | null; ok: boolean | null; error: string };

/** Same bytes? (a subscription made with an old VAPID key must be replaced) */
function sameKey(a: ArrayBuffer | null | undefined, b: Uint8Array) {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
}

function b64ToUint8(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function picture(product: HomeProduct) {
  const raw = Array.isArray(product.product_image) ? product.product_image.find(Boolean) : product.product_image;
  return raw || product.awin_image_url || product.merchant_thumb_url || '';
}

let saleAudio: AudioContext | null = null;

function unlockAudio() {
  const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!saleAudio) saleAudio = new Ctx();
  if (saleAudio.state === 'suspended') saleAudio.resume().catch(() => undefined);
}

function playChime() {
  unlockAudio();
  if (!saleAudio) return;
  const now = saleAudio.currentTime;
  [880, 1318].forEach((freq, index) => {
    const osc = saleAudio!.createOscillator();
    const gain = saleAudio!.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const start = now + index * 0.11;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
    osc.connect(gain).connect(saleAudio!.destination);
    osc.start(start);
    osc.stop(start + 0.46);
  });
}

export default function OpsDesk() {
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [preset, setPreset] = useState<Preset>('last7');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [series, setSeries] = useState<Series | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [jobs, setJobs] = useState<Jobs | null>(null);
  const [home, setHome] = useState<Homepage | null>(null);
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSeason, setDraftSeason] = useState('Winterreifen');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [pushOn, setPushOn] = useState(false);
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unknown'>('unknown');
  const [devices, setDevices] = useState(0);
  const [endpoint, setEndpoint] = useState('');
  const [prefs, setPrefs] = useState<{ notifySales: boolean; notifyClicks: boolean; notifyAutoApi: boolean } | null>(null);
  const [autoApi, setAutoApi] = useState<AutoApiData | null>(null);
  const [salesSync, setSalesSync] = useState<SalesSync | null>(null);
  const [live, setLive] = useState(false);
  const homeHydrated = useRef(false);
  const loadRef = useRef<() => Promise<void>>(async () => undefined);
  const heardRef = useRef(new Set<string>());

  useEffect(() => {
    try { setToken(localStorage.getItem(TOKEN_KEY) || ''); } catch { /* private mode */ }
  }, []);

  useEffect(() => {
    if (!token || !('Notification' in window)) return;
    setBrowserPerm(Notification.permission);
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration('/').then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      setPushOn(Boolean(sub) && Notification.permission === 'granted');
      setEndpoint(sub?.endpoint || '');
    }).catch(() => undefined);
  }, [token]);

  const call = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(`${API}/api/ops${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      throw new Error('Session expired. Sign in again.');
    }
    return res;
  }, [token]);

  const rangeQuery = useCallback(() => {
    const q = new URLSearchParams({ preset });
    if (preset === 'custom') {
      q.set('from', from);
      q.set('to', to);
    }
    return q.toString();
  }, [preset, from, to]);

  const load = useCallback(async () => {
    if (!token) return;
    if (preset === 'custom' && (!from || !to)) return;
    const qs = rangeQuery();
    const [o, s, t, j, h, p, tr, aa] = await Promise.all([
      call('/overview'),
      call(`/series?${qs}`),
      call(`/transactions?${qs}&limit=100`),
      call('/jobs'),
      call('/homepage'),
      call(`/push/status${endpoint ? `?endpoint=${encodeURIComponent(endpoint)}` : ''}`),
      call('/tracking'),
      call(`/auto-api?${qs}`),
    ]);
    if (o.ok) setOverview(await o.json());
    if (s.ok) setSeries(await s.json());
    else setNote((await s.json().catch(() => ({}))).error || 'Could not load this range.');
    if (t.ok) setTxs((await t.json()).transactions || []);
    if (j.ok) setJobs(await j.json());
    if (h.ok) {
      const body: Homepage = await h.json();
      setHome(body);
      if (!homeHydrated.current) {
        homeHydrated.current = true;
        setDraftTitle(body.title || '');
        setDraftSeason(body.category || 'Winterreifen');
      }
    }
    if (p.ok) {
      const ps = await p.json();
      setDevices(ps.devices || 0);
      setSalesSync(ps.salesSync || null);
      setPrefs(ps.device?.saved ? { notifySales: ps.device.notifySales, notifyClicks: ps.device.notifyClicks, notifyAutoApi: ps.device.notifyAutoApi !== false } : null);
    }
    if (tr.ok) setTracking(await tr.json());
    if (aa.ok) setAutoApi(await aa.json());
  }, [token, call, preset, from, to, rangeQuery, endpoint]);

  useEffect(() => {
    loadRef.current = () => load();
  }, [load]);

  useEffect(() => {
    load().catch((e) => setNote(e.message));
    const id = setInterval(() => { load().catch(() => undefined); }, 30000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!token) return;
    let stop = false;
    const controller = new AbortController();
    const announce = (event: { type?: string; kind?: string; transactionId?: string; vendor?: string; commission?: string; amount?: string; body?: string; title?: string }) => {
      // Clicks: refresh the numbers and show a line, no chime (sales keep the sound).
      // Auto-API lead (checkout opened / order sent): chime + fresh numbers.
      if (event.type === 'autoapi' || event.kind === 'admin_autoapi') {
        playChime();
        setNote(`${event.title || 'Auto-API lead'}${event.body ? ` · ${event.body}` : ''}`);
        loadRef.current().catch(() => undefined);
        return;
      }
      if (event.type === 'click' || event.kind === 'admin_click') {
        setNote(`Click to ${event.vendor || 'shop'}${event.body ? ` · ${event.body}` : ''}`);
        loadRef.current().catch(() => undefined);
        return;
      }
      const id = event.transactionId || '';
      if (id) {
        if (heardRef.current.has(id)) return;
        heardRef.current.add(id);
      }
      playChime();
      const vendor = event.vendor || 'Shop';
      setNote(event.commission
        ? `${vendor} · commission ${event.commission}${event.amount ? ` · sale ${event.amount}` : ''}`
        : (event.body || event.title || 'New sale'));
      loadRef.current().catch(() => undefined);
    };
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'rx-push') return;
      if (data.kind && !String(data.kind).startsWith('admin_')) return;
      announce(data);
    };
    navigator.serviceWorker?.addEventListener('message', onMessage);
    const connect = async () => {
      while (!stop) {
        try {
          const res = await fetch(`${API}/api/ops/stream`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          });
          if (res.status === 401 || !res.ok || !res.body) {
            setLive(false);
            if (res.status === 401) return;
            throw new Error('stream');
          }
          setLive(true);
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = '';
          while (!stop) {
            const chunk = await reader.read();
            if (chunk.done) break;
            buf += decoder.decode(chunk.value, { stream: true });
            const parts = buf.split('\n\n');
            buf = parts.pop() || '';
            for (const part of parts) {
              const line = part.split('\n').find((row) => row.startsWith('data:'));
              if (!line) continue;
              const event = JSON.parse(line.slice(5).trim());
              if (event.type === 'sale' || event.type === 'status' || event.type === 'click' || event.type === 'autoapi') announce(event);
            }
          }
        } catch {
          if (stop) return;
        }
        setLive(false);
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    };
    connect();
    return () => {
      stop = true;
      controller.abort();
      navigator.serviceWorker?.removeEventListener('message', onMessage);
    };
  }, [token]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setNote('');
    const res = await fetch(`${API}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.token) {
      setNote(body.error || 'Login failed');
      return;
    }
    localStorage.setItem(TOKEN_KEY, body.token);
    setToken(body.token);
    setPassword('');
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setOverview(null);
    setSeries(null);
  }

  async function run(path: string, label: string) {
    setBusy(label);
    setNote('');
    try {
      const res = await call(path, { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (res.status === 409) setNote('That job is already running.');
      else if (!res.ok) setNote(body.error || 'Could not start the job.');
      else setNote(`${label} started. It keeps running on the server.`);
      await load();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not start the job.');
    } finally {
      setBusy('');
    }
  }

  function showLocalNotice(title: string, body: string) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const notice = new Notification(title, {
        body,
        icon: '/images/favicon.png',
        tag: `rx-ops-local-${Date.now()}`,
      });
      window.setTimeout(() => notice.close(), 8000);
    } catch {
      /* The service-worker notification is the fallback. */
    }
  }

  async function enablePush() {
    setNote('');
    try {
      if (!window.isSecureContext) {
        setNote('Open https://www.reifexa.de/ops. This browser will not ask for notification permission on an insecure page.');
        return;
      }
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const installed = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
      if (ios && !installed) {
        setNote('On iPhone, tap Share, then Add to Home Screen. Open Reifexa from that icon and press Allow notifications there.');
        return;
      }
      if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        setNote('This browser cannot receive push notifications.');
        return;
      }
      if (Notification.permission === 'denied') {
        setBrowserPerm('denied');
        setNote('This browser already blocked notifications for Reifexa. Click the lock icon in the address bar, set Notifications to Allow, reload, then press this button again.');
        return;
      }
      const perm = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
      setBrowserPerm(perm);
      if (perm !== 'granted') {
        setNote(perm === 'denied'
          ? 'You chose Block. Click the lock icon in the address bar, set Notifications to Allow, reload, and try again.'
          : 'The browser closed the question without a choice. Press Allow notifications again and choose Allow.');
        return;
      }
      unlockAudio();
      showLocalNotice('Reifexa Ops', 'This browser is allowed to show sale alerts.');
      const keyRes = await fetch(`${API}/api/admin-alerts/vapid-public-key`, { cache: 'no-store' });
      if (!keyRes.ok) {
        setNote('The browser allowed notifications, but the server has no push keys yet, so a closed tab cannot be reached.');
        return;
      }
      const { publicKey } = await keyRes.json();
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
      await navigator.serviceWorker.ready;
      const appKey = b64ToUint8(String(publicKey || '').trim());
      // One push subscription per browser is shared with the shop's price
      // alerts. Reuse it: replacing it would silently end this phone's price
      // alerts. Only a subscription made with another server key is replaced.
      let sub = await reg.pushManager.getSubscription();
      if (sub && !sameKey(sub.options?.applicationServerKey, appKey)) {
        await sub.unsubscribe();
        sub = null;
      }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
      setEndpoint(sub.endpoint);
      const saved = await call('/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: sub.toJSON(), label: 'temp admin' }),
      });
      if (!saved.ok) {
        setNote('The browser allowed notifications, but this device could not be saved on the server.');
        return;
      }
      setPushOn(true);
      const test = await call('/push/test', { method: 'POST' });
      const body = await test.json().catch(() => ({}));
      setDevices(body.total || 0);
      if (body.reason === 'no_vapid') setNote('This browser is saved, but the server has no push keys, so delivery failed.');
      else if (!body.sent) setNote(body.reason ? `The test was not delivered (${body.reason}).` : 'The test was not delivered.');
      else setNote(`Allowed. Test sent to ${body.sent} device${body.sent === 1 ? '' : 's'}. You still get these after you close this page.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not enable notifications.');
    }
  }

  async function savePref(key: 'notifySales' | 'notifyClicks' | 'notifyAutoApi', value: boolean) {
    if (!endpoint || !prefs) return;
    const before = prefs;
    setPrefs({ ...prefs, [key]: value });
    try {
      const r = await call('/push/prefs', { method: 'POST', body: JSON.stringify({ endpoint, [key]: value }) });
      if (!r.ok) throw new Error();
    } catch {
      setPrefs(before);
      setNote('Could not save this setting. Try again.');
    }
  }

  async function sendTest() {
    unlockAudio();
    setNote('');
    try {
      if (Notification.permission === 'denied') {
        setNote('Notifications are blocked for this site. Use the lock icon in the address bar and set Notifications to Allow.');
        return;
      }
      showLocalNotice('Test · reifen DE', 'Provision 4,20 € · Umsatz 53,08 €');
      const test = await call('/push/test', { method: 'POST' });
      const body = await test.json().catch(() => ({}));
      if (body.reason === 'no_vapid') setNote('The server has no push keys, so the alert cannot leave this browser.');
      else if (!body.sent) setNote(body.total ? `The server could not deliver the test${body.reason ? ` (${body.reason})` : ''}. Press Allow notifications again.` : 'No device is subscribed yet. Press Allow notifications first.');
      else setNote(`Test sent to ${body.sent} device${body.sent === 1 ? '' : 's'}.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not send the test.');
    }
  }

  async function saveHomepage(e: FormEvent) {
    e.preventDefault();
    setBusy('Homepage');
    setNote('');
    try {
      const res = await call('/homepage', {
        method: 'PUT',
        body: JSON.stringify({ category: draftSeason, section_title: draftTitle }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNote(body.error || 'Could not update the homepage.');
        return;
      }
      setHome(body);
      setNote(`${body.category} is now the homepage season. The public homepage picks it up within a minute.`);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not update the homepage.');
    } finally {
      setBusy('');
    }
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-[#0E1118] px-4 py-16 text-[#16171A]">
        <form onSubmit={login} className="mx-auto max-w-md rounded-3xl bg-white p-8 shadow-[0_30px_80px_-40px_rgba(0,0,0,.7)]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3A64F6]">Reifexa</p>
          <h1 className="mt-2 text-3xl font-semibold">Ops desk</h1>
          <p className="mt-2 text-sm text-[#5C6370]">Temporary sign-in until the full admin is deployed.</p>
          <div className="mt-6 flex flex-col gap-3">
            <input className="rounded-xl bg-[#F4F6FB] px-3 py-3 text-sm outline-none ring-1 ring-[#E4E8F0] focus:ring-[#3A64F6]" type="email" autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="rounded-xl bg-[#F4F6FB] px-3 py-3 text-sm outline-none ring-1 ring-[#E4E8F0] focus:ring-[#3A64F6]" type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="rounded-xl bg-[#3A64F6] py-3 font-semibold text-white" type="submit">Sign in</button>
            {note ? <p className="text-sm text-[#B42318]">{note}</p> : null}
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="ops-desk min-h-screen overflow-x-clip bg-[#F3F5FA] px-3 py-4 text-[#16171A] sm:px-4 sm:py-6 md:px-8" onPointerDown={unlockAudio}>
      {/* Grid children may shrink below their content width, so long product
          names, URLs and errors truncate/wrap instead of widening the page. */}
      <div className="mx-auto max-w-6xl [&_.grid>*]:min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[#12141C] px-4 py-3 text-white sm:gap-4 sm:px-5 sm:py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9AA6FF]">Reifexa ops</p>
            <h1 className="text-xl font-semibold">Desk <span className={`ml-2 text-xs font-semibold ${live ? 'text-[#3DDC97]' : 'text-white/40'}`}>{live ? 'Live' : 'Connecting'}</span></h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={enablePush} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold">
              <Bell size={16} />
              {browserPerm === 'denied' ? 'Notifications blocked' : pushOn ? `Notifications on · ${devices}` : 'Allow notifications'}
            </button>
            <button type="button" onClick={sendTest} className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-[#12141C]">Send test</button>
            <button type="button" onClick={logout} className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm text-white/70">
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </header>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map(({ id, label }) => (
              <button key={id} type="button" onClick={(e) => { setTab(id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }} className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${tab === id ? 'bg-[#12141C] text-white' : 'text-[#3A4050]'}`}>
                {label}
              </button>
            ))}
          </div>
          {tab !== 'homepage' && tab !== 'jobs' && tab !== 'tracking' && tab !== 'reviews' && tab !== 'car-photos' && tab !== 'subscribers' ? (
            <RangeBar preset={preset} from={from} to={to} onPreset={setPreset} onFrom={setFrom} onTo={setTo} />
          ) : null}
        </div>
        {pushOn && prefs ? (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
            <span className="font-semibold">This device gets:</span>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={prefs.notifySales} onChange={(e) => savePref('notifySales', e.target.checked)} /> Sales &amp; status changes</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={prefs.notifyClicks} onChange={(e) => savePref('notifyClicks', e.target.checked)} /> Every shop click</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={prefs.notifyAutoApi} onChange={(e) => savePref('notifyAutoApi', e.target.checked)} /> Auto-API leads &amp; orders</label>
          </div>
        ) : null}
        {salesSync && (!salesSync.configured || salesSync.ok === false) ? (
          <p className="mt-4 rounded-2xl bg-[#FFF4E5] px-4 py-3 text-sm text-[#7A4B00] shadow-sm">
            {!salesSync.configured
              ? 'Sales are not syncing from AWIN: AWIN_API_TOKEN (and AWIN_PUBLISHER_ID) is missing in the backend .env. AWIN shows sales, but this desk and sale alerts stay empty until it is set.'
              : `Sales sync failed${salesSync.at ? ` at ${new Date(salesSync.at).toLocaleTimeString('de-DE')}` : ''}: ${salesSync.error || 'unknown error'}. If it says 401/403, create a new AWIN Personal Access Token.`}
          </p>
        ) : null}
        {note ? <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">{note}</p> : null}

        {(tab === 'overview' || tab === 'transactions') && overview?.today ? <TodayStrip today={overview.today} /> : null}

        {tab === 'auto-api' && <AutoApiPanel data={autoApi} />}

        {tab === 'reviews' && <ReviewsPanel api={API} token={token} />}
        {tab === 'car-photos' && <CarPhotosPanel api={API} token={token} />}

        {tab === 'overview' && series && (
          <section className="mt-5">
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
              <Kpi label="Views" value={num(series.totals.views)} current={series.totals.views} previous={series.previous.views} />
              <Kpi label="Clicks" value={num(series.totals.clicks)} current={series.totals.clicks} previous={series.previous.clicks} />
              <Kpi label="Sales" value={num(series.totals.sales)} current={series.totals.sales} previous={series.previous.sales} hint={eur(series.totals.amount)} />
              <Kpi label="Turnover" value={eur(series.totals.amount)} current={series.totals.amount} previous={series.previous.amount} />
              <Kpi label="Commission" value={eur(series.totals.profit)} current={series.totals.profit} previous={series.previous.profit} />
              <Kpi label="Catalog" value={num(overview?.products)} hint={`${num(overview?.sales.total)} sales stored · ${eur(overview?.sales.profit)} commission`} />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Card title="Views and clicks" text={series.grain === 'hour' ? 'Each point is one hour, Europe/Berlin.' : 'Each point is one day, Europe/Berlin.'}>
                <AreaChart
                  points={series.points}
                  format={num}
                  series={[
                    { key: 'views', label: 'Views', color: '#3A64F6' },
                    { key: 'clicks', label: 'Clicks', color: '#12B981' },
                  ]}
                />
              </Card>
              <Card title="Turnover and commission" text="Counted sales only. Declined and deleted transactions stay out.">
                <AreaChart
                  points={series.points}
                  format={eur}
                  series={[
                    { key: 'amount', label: 'Turnover', color: '#3A64F6' },
                    { key: 'profit', label: 'Commission', color: '#F5A524' },
                  ]}
                />
              </Card>
            </div>

            {overview?.wheels ? <WheelsStrip w={overview.wheels} /> : null}

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <Card title="Commission by vendor">
                <HBars rows={series.vendors.map((v) => ({ label: v.vendor, value: v.commission, hint: `${num(v.sales)} · ${eur(v.commission)}` }))} />
              </Card>
              <Card title="Most clicked products">
                <HBars rows={series.topClicks.map((row) => ({ label: row.name, value: row.clicks, hint: num(row.clicks) }))} />
              </Card>
              <Card title="Most viewed pages">
                <HBars rows={series.topPages.map((row) => ({ label: row.page, value: row.views, hint: num(row.views) }))} />
              </Card>
            </div>
          </section>
        )}

        {(tab === 'overview' || tab === 'subscribers') && <SubscribersPanel api={API} token={token} />}

        {tab === 'transactions' && series && (
          <section className="mt-5">
            <div className="grid gap-4 lg:grid-cols-[1.4fr_.8fr]">
              <Card title="Sales over time" text="Sale count and commission for the selected range.">
                <AreaChart
                  points={series.points}
                  format={num}
                  series={[
                    { key: 'sales', label: 'Sales', color: '#3A64F6', format: num },
                    { key: 'profit', label: 'Commission', color: '#F5A524', format: eur },
                  ]}
                />
              </Card>
              <Card title="Status">
                <HBars rows={series.statuses.map((row) => ({ label: row.status, value: row.count, hint: `${num(row.count)} · ${eur(row.amount)}` }))} />
              </Card>
            </div>
            <div className="mt-4 overflow-x-auto rounded-3xl bg-white p-4 shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="text-[#6B7080]">
                  <tr><th className="py-2 font-medium">When</th><th className="font-medium">Vendor</th><th className="font-medium">Status</th><th className="font-medium">Sale</th><th className="font-medium">Commission</th></tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.transactionId} className="border-t border-[#EEF1F6]">
                      <td className="py-2.5 whitespace-nowrap">{when(t.transactionDate)}</td>
                      <td>{t.merchantName || '–'}</td>
                      <td className="capitalize">{t.status || '–'}</td>
                      <td>{eur(t.saleAmount)}</td>
                      <td>{eur(t.commission)}</td>
                    </tr>
                  ))}
                  {!txs.length ? <tr><td className="py-4 text-[#6B7080]" colSpan={5}>No transactions in this range.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'tracking' && tracking && (
          <section className="mt-5">
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              <Kpi label="Local clicks today" value={num(tracking.today?.localClicks)} />
              <Kpi label="AWIN-attributed clicks today" value={num(tracking.today?.awinClicks)} hint={tracking.publisherId ? `Forced publisher ${tracking.publisherId}` : 'Publisher id missing'} />
              <Kpi label="Pending sales today" value={num(tracking.today?.pending)} />
              <Kpi label="Approved sales today" value={num(tracking.today?.approved)} hint={`${num(tracking.today?.declined)} declined · ${num(tracking.today?.tinyCommission)} under 1 €`} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
              {[
                ['Publisher id', tracking.config?.publisherIdSet ? 'Set' : 'Missing'],
                ['Webhook', tracking.config?.webhookConfigured ? 'On' : 'Off'],
                ['AWIN poller', tracking.config?.pollerConfigured ? 'On' : 'Off'],
                ['Push keys', tracking.config?.vapidConfigured ? 'On' : 'Off'],
                ['Push devices', num(tracking.pushDevices)],
              ].map(([label, value]) => (
                <article key={label} className="rounded-3xl bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">{label}</p>
                  <p className="mt-1 text-lg font-semibold">{value}</p>
                </article>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 shadow-sm">
              <div>
                <h2 className="font-semibold">Last stored transaction</h2>
                <p className="mt-1 text-sm text-[#5C6370]">
                  {tracking.lastTransaction
                    ? `${when(tracking.lastTransaction.createdAt)} · ${tracking.lastTransaction.merchantName || '–'} · ${eur(tracking.lastTransaction.saleAmount)} · commission ${eur(tracking.lastTransaction.commission)} · ${tracking.lastTransaction.status || '–'} · ${tracking.lastTransaction.source || '–'}`
                    : 'No AWIN transaction stored yet.'}
                </p>
              </div>
              <button
                type="button"
                disabled={busy === 'Sales'}
                onClick={async () => {
                  setBusy('Sales');
                  setNote('');
                  try {
                    const res = await call('/tracking/refresh-sales', { method: 'POST' });
                    const body = await res.json().catch(() => ({}));
                    if (!res.ok) setNote(body.error || 'Could not poll AWIN.');
                    else setNote(`AWIN poll finished. ${num(body.fresh)} new · ${num(body.seen)} seen${body.skipped ? ` · ${body.skipped}` : ''}${body.error ? ` · ${body.error}` : ''}`);
                    await load();
                  } catch (err) {
                    setNote(err instanceof Error ? err.message : 'Could not poll AWIN.');
                  } finally {
                    setBusy('');
                  }
                }}
                className="rounded-xl bg-[#12141C] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy === 'Sales' ? 'Polling…' : 'Poll AWIN sales now'}
              </button>
            </div>
            <AwinComparePanel call={call} />
            <ConversionPanel call={call} />
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Card title="Suspicious vendors" text="Last 7 days: 8+ local clicks and no stored transaction.">
                <HBars rows={(tracking.suspicious || []).map((row) => ({ label: row.vendor, value: row.clicks, hint: `${num(row.clicks)} clicks · ${num(row.sales)} sales` }))} />
              </Card>
              <Card title="Publisher id on live exits" text="Feed `a=` can be another publisher. The final URL must always be yours.">
                <ul className="flex flex-col gap-3 text-sm">
                  {(tracking.samples || []).map((sample) => (
                    <li key={`${sample.slug}-${sample.vendorId}`} className="rounded-2xl bg-[#F7F8FB] p-3">
                      <p className="font-semibold">{sample.vendor} · {sample.product}</p>
                      <p className={`mt-1 text-xs font-semibold ${sample.ours ? 'text-[#0E9F6E]' : 'text-[#D92D20]'}`}>
                        {sample.ours ? `Forced a=${sample.forcedA} (yours)` : `Wrong or missing a=${sample.forcedA || '–'}`}
                      </p>
                      <p className="mt-1 break-all text-xs text-[#5C6370]">feed a={sample.feedPublisherId || '–'} · m={sample.forcedM || '–'} · {sample.clickref || 'no clickref'}</p>
                      {sample.problems?.length ? <p className="mt-1 text-xs text-[#D92D20]">{sample.problems.join(', ')}</p> : null}
                    </li>
                  ))}
                  {!tracking.samples?.length ? <p className="text-sm text-[#6B7080]">No cloaked offers to inspect.</p> : null}
                </ul>
              </Card>
            </div>
          </section>
        )}

        {tab === 'homepage' && home && (
          <section className="mt-5">
            <form onSubmit={saveHomepage} className="rounded-3xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold">Homepage season</h2>
              <p className="mt-1 max-w-2xl text-sm text-[#5C6370]">
                This is the same setting as the admin feature-product screen. The hero background and the featured product list both follow the season you save.
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {(home.seasons || Object.keys(SEASON_META)).map((season) => {
                  const meta = SEASON_META[season];
                  const Icon = meta?.icon || Sun;
                  const on = draftSeason === season;
                  return (
                    <button
                      key={season}
                      type="button"
                      onClick={() => setDraftSeason(season)}
                      className={`rounded-2xl p-4 text-left ring-1 ${on ? 'bg-[#EEF2FF] ring-[#3A64F6]' : 'bg-[#F7F8FB] ring-transparent'}`}
                    >
                      <Icon size={18} className={on ? 'text-[#3A64F6]' : 'text-[#5C6370]'} />
                      <p className="mt-2 font-semibold">{season}</p>
                      <p className="mt-1 text-xs leading-5 text-[#5C6370]">{meta?.blurb}</p>
                    </button>
                  );
                })}
              </div>
              <label className="mt-5 block text-sm font-semibold">Section title</label>
              <input
                className="mt-2 w-full rounded-xl bg-[#F4F6FB] px-3 py-3 text-sm outline-none ring-1 ring-[#E4E8F0] focus:ring-[#3A64F6]"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                required
              />
              <button type="submit" disabled={busy === 'Homepage'} className="mt-4 rounded-xl bg-[#3A64F6] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {busy === 'Homepage' ? 'Saving…' : 'Save and update homepage'}
              </button>
            </form>
            <h2 className="mt-6 text-lg font-semibold">Products on the homepage now</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
              {home.products.map((product) => {
                const src = picture(product);
                const price = product.search_price || product.cheapest_offer;
                return (
                  <a key={product._id} href={product.slug ? `/produkte/${product.slug}` : '/produkte'} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    <div className="flex h-28 items-center justify-center bg-[#F4F6FB]">
                      {src ? (
                        // Merchant images come from many hosts, so this preview is not run through the image optimizer.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-24 w-auto object-contain" />
                      ) : null}
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-2 text-sm font-medium">{product.product_name}</p>
                      <p className="mt-1 text-xs text-[#5C6370]">{product.brand_name}</p>
                      <p className="mt-2 text-sm font-semibold">{price ? eur(price) : '–'}</p>
                    </div>
                  </a>
                );
              })}
              {!home.products.length ? <p className="text-sm text-[#6B7080]">No products in this season yet.</p> : null}
            </div>
          </section>
        )}

        {tab === 'jobs' && (
          <section className="mt-5 grid gap-4">
            <JobCard title="Product import" text="Download the AWIN feed again and rewrite the catalog." job={jobs?.import} busy={busy === 'Import'} onRun={() => run('/jobs/import', 'Import')} label="Rerun import" />
            <JobCard title="Feed price update" text="Apply the latest AWIN selling prices onto existing products." job={jobs?.feedPrices} busy={busy === 'Feed prices'} onRun={() => run('/jobs/feed-prices', 'Feed prices')} label="Run price update" />
            <JobCard title="Shop price refresh" text="Open every vendor page and replace the shown price with the live shop price." job={jobs?.shopPrices} busy={busy === 'Shop prices'} onRun={() => run('/jobs/shop-prices', 'Shop prices')} label="Refresh shop prices" />
          </section>
        )}
      </div>
    </main>
  );
}

/** Wheels (Felgen) on their own, so wheel clicks and sales are visible next to tyres. */
function WheelsStrip({ w }: { w: WheelStats }) {
  const cols: [string, number, WheelMoney][] = [
    ['Today', w.clicks.today, w.sales.today],
    ['Last 7 days', w.clicks.last7, w.sales.last7],
    ['Last 28 days', w.clicks.last28, w.sales.last28],
    ['All time', w.clicks.total, w.sales.total],
  ];
  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3A64F6]">Felgen</p>
          <h2 className="text-lg font-semibold">Wheels: clicks and sales</h2>
        </div>
        <p className="text-xs text-[#6B7080]">{num(w.catalog)} wheels in the catalog · fixed periods, not the range above</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {cols.map(([label, clicks, m]) => (
          <div key={label} className="rounded-2xl bg-[#F6F8FC] px-3 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7080]">{label}</p>
            <p className="mt-1 text-sm"><b className="text-lg">{num(clicks)}</b> clicks</p>
            <p className="text-sm"><b>{num(m.sales)}</b> sales · {eur(m.amount)}</p>
            <p className="text-sm text-[#1F7A3A]">{eur(m.profit)} commission</p>
            {clicks ? <p className="text-[11px] text-[#6B7080]">{((m.sales / clicks) * 100).toFixed(1).replace('.', ',')} % of clicks bought</p> : null}
          </div>
        ))}
      </div>
      {w.recent.length ? (
        <ul className="mt-3 divide-y divide-[#EEF0F4] text-sm">
          {w.recent.map((r) => (
            <li key={r.transactionId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-[#6B7080]">{when(r.transactionDate)}</span>
              <a href={r.slug ? `/felgen/${r.slug}` : undefined} className="min-w-0 flex-1 truncate font-medium hover:underline">{r.wheel || 'Wheel'}</a>
              <span>{r.merchantName}</span>
              <span className="tabular-nums">{eur(r.saleAmount)} · <b className="text-[#1F7A3A]">{eur(r.commission)}</b></span>
              <span className="rounded-full bg-[#F2F4F8] px-2 py-0.5 text-xs">{r.status}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-[#6B7080]">No wheel sales yet. Sales appear here as soon as AWIN reports one that came from a wheel click.</p>
      )}
    </section>
  );
}

function TodayStrip({ today }: { today: Totals & { transactions?: TodayTx[] } }) {
  const rows = today.transactions || [];
  return (
    <section className="mt-5 rounded-3xl bg-[#12141C] p-5 text-white">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9AA6FF]">Today</p>
          <h2 className="text-lg font-semibold">Since midnight, Europe/Berlin</h2>
        </div>
        <p className="text-xs text-white/60">Stays here no matter which range is selected below.</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        {[
          ['Views', num(today.views)],
          ['Clicks', num(today.clicks)],
          ['Sales', num(today.sales)],
          ['Turnover', eur(today.amount)],
          ['Commission', eur(today.profit)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/55">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      {rows.length ? (
        <ul className="mt-4 divide-y divide-white/10">
          {rows.map((row) => (
            <li key={row.transactionId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="text-white/70">{when(row.transactionDate)}</span>
              <span className="font-medium">{row.merchantName || '–'}</span>
              <span className="capitalize text-white/70">{row.status || '–'}</span>
              <span>{eur(row.saleAmount)}</span>
              <span className="text-[#F5C16C]">{eur(row.commission)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-white/55">No sales recorded today yet.</p>
      )}
    </section>
  );
}

function RangeBar({
  preset, from, to, onPreset, onFrom, onTo,
}: {
  preset: Preset;
  from: string;
  to: string;
  onPreset: (preset: Preset) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-full bg-white p-1 shadow-sm">
        {RANGES.map((range) => (
          <button key={range.id} type="button" onClick={() => onPreset(range.id)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${preset === range.id ? 'bg-[#3A64F6] text-white' : 'text-[#3A4050]'}`}>
            {range.label}
          </button>
        ))}
      </div>
      {preset === 'custom' ? (
        <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs shadow-sm">
          <input type="date" value={from} onChange={(e) => onFrom(e.target.value)} className="bg-transparent text-[#16171A]" aria-label="From" />
          <span className="text-[#8B90A0]">to</span>
          <input type="date" value={to} onChange={(e) => onTo(e.target.value)} className="bg-transparent text-[#16171A]" aria-label="To" />
          {!from || !to ? <span className="text-[#8B90A0]">Choose both dates</span> : null}
        </div>
      ) : null}
    </div>
  );
}

function Kpi({ label, value, hint, current, previous }: { label: string; value: string; hint?: string; current?: number; previous?: number }) {
  return (
    <article className="rounded-3xl bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {current != null && previous != null ? <Delta current={current} previous={previous} /> : null}
      {hint ? <p className="mt-1 text-sm text-[#6B7080]">{hint}</p> : null}
    </article>
  );
}

function Delta({ current, previous }: { current: number; previous: number }) {
  if (!previous && !current) return <p className="text-xs text-[#8B90A0]">Same as the previous period</p>;
  const pct = previous ? Math.round(((current - previous) / previous) * 100) : 100;
  const up = pct >= 0;
  return <p className={`text-xs font-semibold ${up ? 'text-[#0E9F6E]' : 'text-[#D92D20]'}`}>{up ? '↑' : '↓'} {Math.abs(pct)}% vs the previous period</p>;
}

function Card({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <article className="min-w-0 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-semibold">{title}</h2>
      {text ? <p className="mt-1 text-xs text-[#6B7080]">{text}</p> : null}
      <div className="mt-4">{children}</div>
    </article>
  );
}

function JobCard({ title, text, job, busy, onRun, label }: {
  title: string; text: string; job?: Job; busy: boolean; onRun: () => void; label: string;
}) {
  return (
    <article className="min-w-0 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 max-w-xl text-sm text-[#5C6370]">{text}</p>
          <p className="mt-2 text-xs text-[#6B7080] [overflow-wrap:anywhere]">
            {job?.alive ? `Running${job.progress ? ` · ${job.progress}%` : ''}` : 'Idle'}
            {' · last success '}{when(job?.lastSuccess)}
            {job?.lastError ? ` · last error ${job.lastError}` : ''}
          </p>
        </div>
        <button type="button" disabled={busy || job?.alive} onClick={onRun} className="rounded-xl bg-[#12141C] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Starting…' : label}
        </button>
      </div>
    </article>
  );
}
