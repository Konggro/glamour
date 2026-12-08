'use client';

import { useEffect, useRef, useState } from 'react';
import Booking from './Booking';
import { formatPrice, formatDuration } from '@/lib/slots';
import * as I from './icons';

export default function Site({ settings, gallery, hero }) {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [bookVisible, setBookVisible] = useState(false);
  const [open, setOpen] = useState(-1);
  const bookRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      setPastHero(window.scrollY > window.innerHeight * 0.7);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => setBookVisible(e.isIntersecting), { threshold: 0.05 });
    if (bookRef.current) io.observe(bookRef.current);
    return () => { window.removeEventListener('scroll', onScroll); io.disconnect(); };
  }, []);

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % gallery.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + gallery.length) % gallery.length);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [open, gallery.length]);

  const fullSet = settings.services[0];

  return (
    <>
      <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
        <a href="#" className="logo">Glamour<span>READY</span></a>
        <a href={`tel:${settings.phone}`} className="icon-btn" aria-label="Залгах"><I.Phone /></a>
      </header>

      <section className="hero">
        <div className={`hero-bg ${hero ? '' : 'empty'}`}>
          {hero && <img src={hero.url} alt="Glamour Ready makeup" />}
        </div>
        <div className="wrap hero-content fade-in">
          <h1 className="hero-title">
            <span className="script">Glamour</span>
            <span className="serif">READY</span>
          </h1>
          <p className="hero-sub">Нүүр будалт &amp; Үс засалт</p>
          <p className="hero-text">
            Чанартай бүтээгдэхүүнээр танд хамгийн сайн зохисон, хүссэн будалтыг хийж үйлчилнэ.
          </p>
          <div className="badge-row">
            <span className="chip"><I.Pin width={14} height={14} /> Дуудлагаар очиж үйлчилнэ</span>
            {fullSet && <span className="chip"><I.Clock width={14} height={14} /> {formatDuration(fullSet.duration)}</span>}
          </div>
          <div className="hero-cta">
            <a href="#book" className="btn">Цаг захиалах</a>
            {gallery.length > 0 && <a href="#work" className="btn ghost">Бүтээлүүд үзэх</a>}
          </div>
        </div>
      </section>

      <section id="work" className="section">
        <div className="wrap">
          <p className="eyebrow">Portfolio</p>
          <h2 className="h2">Миний <em>бүтээлүүд</em></h2>
          {gallery.length ? (
            <div className="gallery">
              {gallery.map((p, i) => (
                <button key={p.id} onClick={() => setOpen(i)} aria-label="Томруулах">
                  <img src={p.url} alt={p.caption || 'Makeup'} loading="lazy" />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-note">Зургууд удахгүй нэмэгдэнэ ✨</div>
          )}
        </div>
      </section>

      <hr className="divider" />

      <section id="price" className="section">
        <div className="wrap">
          <p className="eyebrow">Үнэ</p>
          <h2 className="h2">Үйлчилгээ &amp; <em>үнэ</em></h2>
          <div className="price-list">
            {settings.services.map((s) => (
              <div className="price-card" key={s.id}>
                <p className="name">{s.name}</p>
                <div className="meta">≈ {formatDuration(s.duration)}</div>
                <div className="amount">{formatPrice(s.price)}</div>
              </div>
            ))}
          </div>
          <div className="note-line"><I.Pin width={16} height={16} /> Таны хүссэн газарт дуудлагаар очиж үйлчилнэ.</div>
          <div className="note-line"><I.Lock width={16} height={16} /> Цаг баталгаажуулахын тулд {formatPrice(settings.deposit)} урьдчилгаа төлнө.</div>
        </div>
      </section>

      <section id="book" className="section book" ref={bookRef}>
        <div className="wrap">
          <p className="eyebrow">Захиалга</p>
          <h2 className="h2">Цаг <em>захиалах</em></h2>
          <Booking settings={settings} />
        </div>
      </section>

      <footer className="footer">
        <div className="wrap">
          <a href="#" className="logo">Glamour<span>READY</span></a>
          <p>Цаг захиалга · <a href={`tel:${settings.phone}`}>{settings.phone}</a></p>
          <p>Дуудлагаар очиж үйлчилнэ</p>
        </div>
      </footer>

      <div className={`sticky-cta ${bookVisible || !pastHero ? 'hide' : ''}`}>
        <a href="#book" className="btn block">Цаг захиалах</a>
      </div>

      {open >= 0 && gallery[open] && (
        <div className="lightbox" onClick={() => setOpen(-1)}>
          <img src={gallery[open].url} alt="" onClick={(e) => e.stopPropagation()} />
          <button className="icon-btn close" onClick={() => setOpen(-1)} aria-label="Хаах"><I.Close /></button>
          {gallery.length > 1 && (
            <>
              <button className="icon-btn nav prev" aria-label="Өмнөх" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + gallery.length) % gallery.length); }}><I.Left /></button>
              <button className="icon-btn nav next" aria-label="Дараах" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % gallery.length); }}><I.Right /></button>
            </>
          )}
        </div>
      )}
    </>
  );
}
