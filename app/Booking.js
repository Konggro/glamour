'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { compressImage } from '@/lib/image';
import { toHHMM, formatPrice, formatDuration, formatDateMn, weekday } from '@/lib/slots';
import * as I from './icons';

const WD = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня']; // Monday first

function monthKey(date) { return date.slice(0, 7); }
function daysInMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export default function Booking({ settings }) {
  const [serviceId, setServiceId] = useState(settings.services[0]?.id);
  const [avail, setAvail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(null);
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', location: '', note: '' });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);
  const timesRef = useRef(null);
  const formRef = useRef(null);

  const service = settings.services.find((s) => s.id === serviceId) || settings.services[0];

  async function load(keepSelection = false) {
    setLoading(true);
    try {
      const r = await fetch(`/api/availability?service=${encodeURIComponent(serviceId)}`, { cache: 'no-store' });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setAvail(data);
      setMonth((m) => m || monthKey(data.today));
      if (!keepSelection) { setDate(null); setTime(null); }
    } catch {
      setError('Сул цагийг ачаалж чадсангүй. Хуудсаа дахин ачаална уу.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [serviceId]);

  const months = useMemo(() => {
    if (!avail) return [];
    return [...new Set(Object.keys(avail.dates).map(monthKey))];
  }, [avail]);

  const slots = date && avail ? avail.dates[date] || [] : [];

  const scrollTo = (ref) => setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);

  function pickDate(d) {
    setDate(d); setTime(null); setError('');
    scrollTo(timesRef);
  }
  function pickTime(t) {
    setTime(t); setError('');
    scrollTo(formRef);
  }

  async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    try {
      const small = await compressImage(f, 1600, 0.8);
      setFile(small);
      setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(small); });
    } catch (err) {
      setError(err.message);
    }
  }

  async function copyBank() {
    try {
      const digits = settings.bank.match(/\d{6,}/)?.[0] || settings.bank;
      await navigator.clipboard.writeText(digits);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!date || time === null) return setError('Өдөр, цагаа сонгоно уу.');
    if (!form.name.trim()) return setError('Нэрээ оруулна уу.');
    if (form.phone.replace(/\D/g, '').length < 8) return setError('Утасны дугаараа зөв оруулна уу.');
    if (!form.location.trim()) return setError('Хаана үйлчлүүлэхээ бичнэ үү.');
    if (!file) return setError('Урьдчилгаа төлбөрийн зургаа хавсаргана уу.');

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('service', service.id);
      fd.append('date', date);
      fd.append('time', toHHMM(time));
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('payment', file);
      const r = await fetch('/api/bookings', { method: 'POST', body: fd });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error || 'Алдаа гарлаа. Дахин оролдоно уу.');
        if (data.taken) { setTime(null); load(true); scrollTo(timesRef); }
        return;
      }
      setDone({ date, time, service, name: form.name });
      document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      setError('Интернэт холболтоо шалгаад дахин оролдоно уу.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="success fade-in">
        <div className="icon"><I.Check width={34} height={34} /></div>
        <h3 className="h2" style={{ fontSize: 34, marginBottom: 10 }}>Баярлалаа, <em>{done.name.split(' ')[0]}</em></h3>
        <p className="muted" style={{ maxWidth: 360, margin: '0 auto 22px' }}>
          Таны захиалга амжилттай илгээгдлээ. Урьдчилгаа төлбөрийг шалгаад тантай удахгүй холбогдож баталгаажуулна.
        </p>
        <div className="summary" style={{ textAlign: 'left', maxWidth: 400, margin: '0 auto 22px' }}>
          <div className="summary-row"><span>Үйлчилгээ</span><span>{done.service.name}</span></div>
          <div className="summary-row"><span>Өдөр</span><span>{formatDateMn(done.date)}</span></div>
          <div className="summary-row"><span>Цаг</span><span>{toHHMM(done.time)} – {toHHMM(done.time + done.service.duration)}</span></div>
        </div>
        <a href={`tel:${settings.phone}`} className="btn ghost">Асуух зүйл байвал: {settings.phone}</a>
      </div>
    );
  }

  const monthIdx = months.indexOf(month);

  return (
    <div className="book-grid">
      <div>
        {/* STEP 1 */}
        <div className="step">
          <div className="step-head"><span className="step-num">1</span><p className="step-title">Үйлчилгээ</p></div>
          <div className="options">
            {settings.services.map((s) => (
              <button key={s.id} type="button" className={`option ${s.id === serviceId ? 'active' : ''}`} onClick={() => setServiceId(s.id)}>
                <div>
                  <div className="o-name">{s.name}</div>
                  <div className="o-meta">≈ {formatDuration(s.duration)}</div>
                </div>
                <div className="o-price">{formatPrice(s.price)}</div>
              </button>
            ))}
          </div>
        </div>

        {/* STEP 2 */}
        <div className="step">
          <div className="step-head"><span className="step-num">2</span><p className="step-title">Өдөр сонгох</p></div>
          <div className="cal">
            {!avail || !month ? (
              <div style={{ display: 'grid', placeItems: 'center', minHeight: 280 }}><div className="spinner" /></div>
            ) : (
              <>
                <div className="cal-head">
                  <button type="button" className="cal-nav" disabled={monthIdx <= 0} onClick={() => setMonth(months[monthIdx - 1])} aria-label="Өмнөх сар"><I.Left /></button>
                  <div className="month">{Number(month.slice(5))}-р сар <span className="muted" style={{ fontSize: 15 }}>{month.slice(0, 4)}</span></div>
                  <button type="button" className="cal-nav" disabled={monthIdx >= months.length - 1} onClick={() => setMonth(months[monthIdx + 1])} aria-label="Дараах сар"><I.Right /></button>
                </div>
                <div className="cal-grid">
                  {WD.map((w) => <div key={w} className="cal-wd">{w}</div>)}
                  {Array.from({ length: (weekday(`${month}-01`) + 6) % 7 }).map((_, i) => <div key={`e${i}`} />)}
                  {Array.from({ length: daysInMonth(month) }).map((_, i) => {
                    const d = `${month}-${String(i + 1).padStart(2, '0')}`;
                    const free = avail.dates[d];
                    const ok = Boolean(free && free.length) && !loading;
                    return (
                      <button
                        key={d} type="button" disabled={!ok}
                        className={`cal-day ${d === avail.today ? 'today' : ''} ${d === date ? 'active' : ''}`}
                        onClick={() => pickDate(d)}
                      >
                        {i + 1}
                        {ok && <span className="dot" />}
                      </button>
                    );
                  })}
                </div>
                <div className="cal-legend"><span>● Сул цагтай</span><span style={{ opacity: 0.5 }}>Бүдэг — дүүрсэн / амралт</span></div>
              </>
            )}
          </div>
        </div>
      </div>

      <div>
        {/* STEP 3 */}
        <div className="step" ref={timesRef} style={{ scrollMarginTop: 80 }}>
          <div className="step-head"><span className="step-num">3</span><p className="step-title">Цаг сонгох</p></div>
          {!date ? (
            <p className="muted" style={{ fontSize: 14 }}>Эхлээд өдрөө сонгоно уу.</p>
          ) : (
            <>
              <p className="muted" style={{ fontSize: 13, margin: '-4px 0 12px' }}>{formatDateMn(date)}</p>
              {slots.length ? (
                <div className="slots">
                  {slots.map((s) => (
                    <button key={s} type="button" className={`slot ${s === time ? 'active' : ''}`} onClick={() => pickTime(s)}>
                      {toHHMM(s)}
                      <small>– {toHHMM(s + service.duration)}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted">Энэ өдөр сул цаг үлдээгүй байна.</p>
              )}
            </>
          )}
        </div>

        {/* STEP 4 */}
        <form className="step" ref={formRef} onSubmit={submit} style={{ scrollMarginTop: 80 }} noValidate>
          <div className="step-head"><span className="step-num">4</span><p className="step-title">Таны мэдээлэл</p></div>

          <label className="field">
            <span>Нэр</span>
            <input className="input" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Таны нэр" />
          </label>
          <label className="field">
            <span>Утасны дугаар</span>
            <input className="input" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9911 2233" />
          </label>
          <label className="field">
            <span>Хаана будуулах вэ? (Хаяг, байршил)</span>
            <textarea className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Жишээ: ХУД, 11-р хороолол, 23-р байр, 4 давхар 56 тоот" />
          </label>
          <label className="field">
            <span>Нэмэлт тайлбар (заавал биш)</span>
            <textarea className="input" style={{ minHeight: 72 }} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Хүссэн стиль, арга хэмжээ гэх мэт" />
          </label>

          <div className="deposit">
            <div className="muted" style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase' }}>Урьдчилгаа төлбөр</div>
            <div className="amt">{formatPrice(settings.deposit)}</div>
            <div style={{ fontSize: 13, marginTop: 6 }} className="muted">Гүйлгээний утга дээр утасны дугаараа бичээд, шилжүүлгийн зургаа доор хавсаргана уу.</div>
            <div className="bank">
              <span>{settings.bank}</span>
              <button type="button" className="icon-btn" style={{ flex: 'none', width: 38, height: 38 }} onClick={copyBank} aria-label="Хуулах">
                {copied ? <I.Check width={18} height={18} /> : <I.Copy />}
              </button>
            </div>
          </div>

          <label className={`upload ${preview ? 'has' : ''}`}>
            <input type="file" accept="image/*" onChange={onFile} />
            {preview ? (
              <>
                <img src={preview} alt="Төлбөрийн баримт" className="preview" />
                <span className="muted" style={{ fontSize: 12 }}>Солих бол дахин дарна уу</span>
              </>
            ) : (
              <>
                <I.Upload style={{ color: 'var(--gold)' }} />
                <strong style={{ fontSize: 14 }}>Төлбөрийн баримтын зураг</strong>
                <span className="muted" style={{ fontSize: 12 }}>Screenshot эсвэл зураг оруулах</span>
              </>
            )}
          </label>

          {date && time !== null && (
            <div className="summary" style={{ marginTop: 16 }}>
              <div className="summary-row"><span>Үйлчилгээ</span><span style={{ textAlign: 'right' }}>{service.name}</span></div>
              <div className="summary-row"><span>Өдөр</span><span>{formatDateMn(date)}</span></div>
              <div className="summary-row"><span>Цаг</span><span>{toHHMM(time)} – {toHHMM(time + service.duration)}</span></div>
              <div className="summary-row"><span>Үнэ</span><span>{formatPrice(service.price)}</span></div>
            </div>
          )}

          {error && <p className="error">{error}</p>}

          <button className="btn block" disabled={busy} style={{ marginTop: 8 }}>
            {busy ? <span className="spinner" /> : 'Захиалга илгээх'}
          </button>
        </form>
      </div>
    </div>
  );
}
