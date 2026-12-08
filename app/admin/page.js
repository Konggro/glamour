'use client';

import { useCallback, useEffect, useState } from 'react';
import { compressImage } from '@/lib/image';
import { toHHMM, formatDateMn, formatPrice, todayUB, WEEKDAYS } from '@/lib/slots';
import * as I from '../icons';

async function api(url, opts = {}) {
  const r = await fetch(url, { cache: 'no-store', ...opts });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401) throw Object.assign(new Error('auth'), { auth: true });
  if (!r.ok) throw new Error(data.error || 'Алдаа гарлаа');
  return data;
}
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export default function Admin() {
  const [authed, setAuthed] = useState(null);
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [toast, setToast] = useState('');

  const flash = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2200); }, []);
  const onErr = useCallback((e) => { if (e.auth) setAuthed(false); else flash(e.message); }, [flash]);

  const loadBookings = useCallback(async () => {
    try {
      const d = await api('/api/admin/bookings');
      setBookings(d.bookings);
      setAuthed(true);
    } catch (e) { if (e.auth) setAuthed(false); else { setAuthed(true); flash(e.message); } }
  }, [flash]);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  if (authed === null) return <div className="login"><div className="spinner" /></div>;
  if (!authed) return <Login onDone={loadBookings} />;

  const pending = bookings.filter((b) => b.status === 'pending' && b.date >= todayUB()).length;
  const tabs = [
    ['bookings', 'Захиалга', I.List],
    ['schedule', 'Цаг хаах', I.Calendar],
    ['gallery', 'Зургууд', I.Image],
    ['settings', 'Тохиргоо', I.Gear],
  ];

  return (
    <div className="admin">
      <div className="admin-top">
        <a href="/" className="logo" style={{ fontSize: 22 }}>Glamour<span>READY</span></a>
        <button className="btn ghost small" onClick={async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setAuthed(false); }}>Гарах</button>
      </div>

      <div className="admin-body">
        {tab === 'bookings' && <Bookings bookings={bookings} reload={loadBookings} flash={flash} onErr={onErr} />}
        {tab === 'schedule' && <Schedule flash={flash} onErr={onErr} />}
        {tab === 'gallery' && <Gallery flash={flash} onErr={onErr} />}
        {tab === 'settings' && <Settings flash={flash} onErr={onErr} />}
      </div>

      <nav className="admin-tabs">
        {tabs.map(([id, label, Icon]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); window.scrollTo(0, 0); }}>
            <Icon width={22} height={22} />
            {label}
            {id === 'bookings' && pending > 0 && <span className="count">{pending}</span>}
          </button>
        ))}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Login({ onDone }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await api('/api/admin/login', json('POST', { password: pw })); await onDone(); }
    catch (e2) { setErr(e2.auth ? 'Нууц үг буруу байна.' : e2.message); }
    finally { setBusy(false); }
  }
  return (
    <div className="login">
      <form className="login-box" onSubmit={submit}>
        <div className="logo" style={{ fontSize: 44, marginBottom: 6 }}>Glamour<span>READY</span></div>
        <p className="muted" style={{ marginBottom: 26 }}>Админ хэсэг</p>
        <input className="input" type="password" placeholder="Нууц үг" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        {err && <p className="error">{err}</p>}
        <button className="btn block" style={{ marginTop: 14 }} disabled={busy || !pw}>{busy ? <span className="spinner" /> : 'Нэвтрэх'}</button>
      </form>
    </div>
  );
}

/* ---------------- Bookings ---------------- */
const STATUS = { pending: 'Хүлээгдэж буй', confirmed: 'Баталгаажсан', cancelled: 'Цуцлагдсан' };

function Bookings({ bookings, reload, flash, onErr }) {
  const [filter, setFilter] = useState('upcoming');
  const today = todayUB();

  let list = bookings;
  if (filter === 'upcoming') list = bookings.filter((b) => b.date >= today && b.status !== 'cancelled');
  if (filter === 'pending') list = bookings.filter((b) => b.status === 'pending');
  if (filter === 'past') list = bookings.filter((b) => b.date < today).reverse();

  const groups = list.reduce((acc, b) => { (acc[b.date] ||= []).push(b); return acc; }, {});

  async function setStatus(b, status) {
    if (status === 'cancelled' && !confirm(`${b.name}-ийн захиалгыг цуцлах уу? Энэ цаг дахин нээгдэнэ.`)) return;
    try { await api('/api/admin/bookings', json('PATCH', { id: b.id, status })); flash(STATUS[status]); reload(); }
    catch (e) { onErr(e); }
  }
  async function remove(b) {
    if (!confirm('Энэ захиалгыг бүр мөсөн устгах уу? (Төлбөрийн зураг мөн устна)')) return;
    try { await api(`/api/admin/bookings?id=${b.id}`, { method: 'DELETE' }); flash('Устгалаа'); reload(); }
    catch (e) { onErr(e); }
  }

  return (
    <>
      <h1 className="admin-h">Захиалгууд</h1>
      <div className="filters">
        {[['upcoming', 'Удахгүй'], ['pending', 'Хүлээгдэж буй'], ['past', 'Өнгөрсөн'], ['all', 'Бүгд']].map(([id, l]) => (
          <button key={id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{l}</button>
        ))}
        <button onClick={reload} aria-label="Шинэчлэх">↻</button>
      </div>

      {!list.length && <div className="empty-note">Захиалга алга байна.</div>}

      {Object.entries(groups).map(([date, items]) => (
        <div key={date}>
          <div className="date-label">{formatDateMn(date)}{date === today ? ' · Өнөөдөр' : ''}</div>
          {items.map((b) => (
            <div className="bk" key={b.id} style={b.status === 'cancelled' ? { opacity: 0.55 } : undefined}>
              <div className="bk-top">
                <a href={b.paymentUrl} target="_blank" rel="noreferrer" title="Төлбөрийн баримт">
                  <img className="bk-thumb" src={b.paymentUrl} alt="Төлбөр" />
                </a>
                <div style={{ minWidth: 0 }}>
                  <div className="bk-time">
                    {toHHMM(b.start)} – {toHHMM(b.start + b.duration)}
                    <span className={`status ${b.status}`}>{STATUS[b.status]}</span>
                  </div>
                  <div className="bk-line"><strong>{b.name}</strong> · <a href={`tel:${b.phone}`}>{b.phone}</a></div>
                  <div className="bk-line muted">{b.serviceName} · {formatPrice(b.price)}</div>
                  <div className="bk-line">📍 {b.location}</div>
                  {b.note && <div className="bk-line muted">“{b.note}”</div>}
                </div>
              </div>
              <div className="bk-actions">
                {b.status !== 'confirmed' && b.status !== 'cancelled' && <button className="btn small" onClick={() => setStatus(b, 'confirmed')}>Баталгаажуулах</button>}
                <a className="btn ghost small" href={`tel:${b.phone}`}>Залгах</a>
                {b.status !== 'cancelled'
                  ? <button className="btn danger small" onClick={() => setStatus(b, 'cancelled')}>Цуцлах</button>
                  : <button className="btn danger small" onClick={() => remove(b)}>Устгах</button>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/* ---------------- Schedule / blocks ---------------- */
function Schedule({ flash, onErr }) {
  const [blocks, setBlocks] = useState([]);
  const [f, setF] = useState({ date: todayUB(), toDate: '', allDay: true, from: '12:00', to: '15:00', note: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setBlocks((await api('/api/admin/blocks')).blocks); } catch (e) { onErr(e); }
  }, [onErr]);
  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    try { await api('/api/admin/blocks', json('POST', f)); flash('Хаалаа'); setF({ ...f, toDate: '', note: '' }); load(); }
    catch (e2) { onErr(e2); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    try { await api(`/api/admin/blocks?id=${id}`, { method: 'DELETE' }); flash('Нээлээ'); load(); } catch (e) { onErr(e); }
  }

  return (
    <>
      <h1 className="admin-h">Цаг хаах</h1>
      <form className="panel" onSubmit={add}>
        <div className="row">
          <label className="field"><span>Өдөр</span><input className="input" type="date" value={f.date} min={todayUB()} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field"><span>Хүртэл (олон өдөр)</span><input className="input" type="date" value={f.toDate} min={f.date} onChange={(e) => setF({ ...f, toDate: e.target.value })} /></label>
        </div>
        <label className="toggle"><input type="checkbox" checked={f.allDay} onChange={(e) => setF({ ...f, allDay: e.target.checked })} /> Бүтэн өдрөөр хаах</label>
        {!f.allDay && (
          <div className="row">
            <label className="field"><span>Эхлэх цаг</span><input className="input" type="time" step="900" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label>
            <label className="field"><span>Дуусах цаг</span><input className="input" type="time" step="900" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          </div>
        )}
        <label className="field"><span>Тэмдэглэл (зөвхөн танд харагдана)</span><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Жишээ: Хувийн ажил, утсаар авсан захиалга" /></label>
        <button className="btn block" disabled={busy}>{busy ? <span className="spinner" /> : 'Хаах'}</button>
      </form>

      <p className="muted" style={{ fontSize: 13 }}>Долоо хоногийн тогтмол амралтын өдөр, ажлын цагийг «Тохиргоо» хэсгээс өөрчилнө.</p>

      <div className="date-label">Хаасан цагууд</div>
      {!blocks.length && <div className="empty-note">Хаасан цаг алга.</div>}
      {blocks.map((b) => (
        <div className="list-item" key={b.id}>
          <div>
            <div>{formatDateMn(b.date)}</div>
            <div className="muted" style={{ fontSize: 13 }}>{b.allDay ? 'Бүтэн өдөр' : `${toHHMM(b.start)} – ${toHHMM(b.end)}`}{b.note ? ` · ${b.note}` : ''}</div>
          </div>
          <button className="btn danger small" onClick={() => remove(b.id)}>Нээх</button>
        </div>
      ))}
    </>
  );
}

/* ---------------- Gallery ---------------- */
function Gallery({ flash, onErr }) {
  const [photos, setPhotos] = useState([]);
  const [heroId, setHeroId] = useState(null);
  const [progress, setProgress] = useState('');

  const load = useCallback(async () => {
    try {
      const [g, s] = await Promise.all([api('/api/admin/gallery'), api('/api/admin/settings')]);
      setPhotos(g.photos); setHeroId(s.settings.heroId);
    } catch (e) { onErr(e); }
  }, [onErr]);
  useEffect(() => { load(); }, [load]);

  async function upload(e) {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    for (let i = 0; i < files.length; i++) {
      setProgress(`${i + 1}/${files.length} оруулж байна…`);
      try {
        const small = await compressImage(files[i], 2000, 0.86);
        const fd = new FormData();
        fd.append('photo', small);
        await api('/api/admin/gallery', { method: 'POST', body: fd });
      } catch (err) { onErr(err); }
    }
    setProgress('');
    flash('Зураг нэмэгдлээ');
    load();
  }
  async function remove(id) {
    if (!confirm('Энэ зургийг устгах уу?')) return;
    try { await api(`/api/admin/gallery?id=${id}`, { method: 'DELETE' }); load(); } catch (e) { onErr(e); }
  }
  async function makeHero(id) {
    try { await api('/api/admin/settings', json('PUT', { heroId: id })); setHeroId(id); flash('Нүүр зураг солигдлоо'); } catch (e) { onErr(e); }
  }

  const effectiveHero = photos.find((p) => p.id === heroId)?.id || photos[0]?.id;

  return (
    <>
      <h1 className="admin-h">Зургийн цомог</h1>
      <label className="upload" style={{ marginBottom: 18 }}>
        <input type="file" accept="image/*" multiple onChange={upload} disabled={Boolean(progress)} />
        {progress ? <><div className="spinner" /><span>{progress}</span></> : (
          <>
            <I.Upload style={{ color: 'var(--gold)' }} />
            <strong>Зураг нэмэх</strong>
            <span className="muted" style={{ fontSize: 12 }}>Олон зураг зэрэг сонгож болно</span>
          </>
        )}
      </label>
      {!photos.length && <div className="empty-note">Одоогоор зураг алга.</div>}
      <div className="admin-gallery">
        {photos.map((p) => (
          <div className="ph" key={p.id}>
            <img src={p.url} alt="" loading="lazy" />
            {p.id === effectiveHero && <span className="hero-tag">Нүүр зураг</span>}
            <div className="ph-actions">
              {p.id !== effectiveHero && <button onClick={() => makeHero(p.id)}>★ Нүүрэнд</button>}
              <button onClick={() => remove(p.id)} style={{ color: 'var(--danger)' }}>Устгах</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- Settings ---------------- */
function Settings({ flash, onErr }) {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/api/admin/settings').then((d) => setS(d.settings)).catch(onErr); }, [onErr]);
  if (!s) return <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}><div className="spinner" /></div>;

  const setHour = (d, k, v) => setS({ ...s, hours: { ...s.hours, [d]: { ...s.hours[d], [k]: v } } });
  const setSvc = (i, k, v) => setS({ ...s, services: s.services.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });

  async function save() {
    setBusy(true);
    try { const d = await api('/api/admin/settings', json('PUT', s)); setS(d.settings); flash('Хадгаллаа'); }
    catch (e) { onErr(e); }
    finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="admin-h">Тохиргоо</h1>

      <div className="panel">
        <div className="date-label" style={{ marginTop: 0 }}>Үйлчилгээ, үнэ, хугацаа</div>
        {s.services.map((svc, i) => (
          <div key={svc.id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12, marginBottom: 12 }}>
            <label className="field"><span>Нэр</span><input className="input" value={svc.name} onChange={(e) => setSvc(i, 'name', e.target.value)} /></label>
            <div className="row">
              <label className="field"><span>Үнэ (₮)</span><input className="input" inputMode="numeric" value={svc.price} onChange={(e) => setSvc(i, 'price', e.target.value.replace(/\D/g, ''))} /></label>
              <label className="field"><span>Хугацаа (мин)</span><input className="input" inputMode="numeric" value={svc.duration} onChange={(e) => setSvc(i, 'duration', e.target.value.replace(/\D/g, ''))} /></label>
            </div>
            {s.services.length > 1 && <button className="btn danger small" onClick={() => setS({ ...s, services: s.services.filter((_, j) => j !== i) })}>Хасах</button>}
          </div>
        ))}
        <button className="btn ghost small" onClick={() => setS({ ...s, services: [...s.services, { id: `svc${Date.now().toString(36)}`, name: '', price: 0, duration: 60 }] })}>+ Үйлчилгээ нэмэх</button>
      </div>

      <div className="panel">
        <div className="date-label" style={{ marginTop: 0 }}>Ажлын цаг</div>
        <p className="muted" style={{ fontSize: 12, margin: '-4px 0 12px' }}>Хамгийн эрт эхлэх цаг · Хамгийн орой эхлэх цаг</p>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const h = s.hours[String(d)];
          return (
            <div className={`hours-row ${h.off ? 'off' : ''}`} key={d}>
              <span style={{ fontSize: 13 }}>{WEEKDAYS[d]}</span>
              <input className="input" type="time" step="900" value={h.open} disabled={h.off} onChange={(e) => setHour(String(d), 'open', e.target.value)} />
              <input className="input" type="time" step="900" value={h.close} disabled={h.off} onChange={(e) => setHour(String(d), 'close', e.target.value)} />
              <label className="toggle" style={{ margin: 0, justifyContent: 'center' }} title="Амралт">
                <input type="checkbox" checked={!h.off} onChange={(e) => setHour(String(d), 'off', !e.target.checked)} />
              </label>
            </div>
          );
        })}
        <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>Чагтыг авбал тэр гараг амарна.</p>
      </div>

      <div className="panel">
        <div className="date-label" style={{ marginTop: 0 }}>Захиалгын дүрэм</div>
        <div className="row">
          <label className="field"><span>Захиалга хооронд (мин)</span><input className="input" inputMode="numeric" value={s.buffer} onChange={(e) => setS({ ...s, buffer: e.target.value.replace(/\D/g, '') })} /></label>
          <label className="field"><span>Урьдчилгаа (₮)</span><input className="input" inputMode="numeric" value={s.deposit} onChange={(e) => setS({ ...s, deposit: e.target.value.replace(/\D/g, '') })} /></label>
        </div>
        <div className="row">
          <label className="field"><span>Хамгийн багадаа хэдэн цагийн өмнө</span><input className="input" inputMode="numeric" value={s.minNoticeHours} onChange={(e) => setS({ ...s, minNoticeHours: e.target.value.replace(/\D/g, '') })} /></label>
          <label className="field"><span>Хэдэн өдрийн өмнөөс</span><input className="input" inputMode="numeric" value={s.daysAhead} onChange={(e) => setS({ ...s, daysAhead: e.target.value.replace(/\D/g, '') })} /></label>
        </div>
        <label className="field"><span>Дансны мэдээлэл</span><input className="input" value={s.bank} onChange={(e) => setS({ ...s, bank: e.target.value })} /></label>
        <label className="field"><span>Утас</span><input className="input" inputMode="tel" value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} /></label>
      </div>

      <button className="btn block" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'Хадгалах'}</button>
    </>
  );
}
