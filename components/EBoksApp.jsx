'use client';
import { useEffect, useState } from 'react';
import { MAIL, CATEGORIES, PLUS, DESC, SHARENOTE, USER, AGE } from '@/lib/data';
import HoloCard from '@/components/HoloCard';
import Welcome from '@/components/Welcome';
import DecorativeQR from '@/components/DecorativeQR';
import { requestTiltPermission } from '@/lib/tilt';
import { tryFaceID } from '@/lib/webauthn';

const SHEETS = ['message', 'walletcard', 'share', 'qr'];

// Rigtige logoer udklippet fra brugerens egen skærmoptagelse (public/logos/).
const LOGO_IMG = { nb: 'nielsbrock', crown: 'styrelsen', coop: 'coop' };
function SenderLogo({ type }) {
  const img = LOGO_IMG[type];
  if (img) return <span className="senderlogo"><img src={`/logos/${img}.png`} alt="" /></span>;
  // Salling Group lå delvist skjult i videoen og er gengivet
  return <span className="senderlogo senderlogo--salling">S</span>;
}

function MailRow({ m, onOpen }) {
  return (
    <li className={'mailitem' + (m.unread ? '' : ' is-read')} onClick={() => onOpen(m.id)}>
      <SenderLogo type={m.type} />
      <div className="mailitem__main">
        <div className="mailitem__sender">{m.sender}</div>
        <div className="mailitem__subject">{m.subject}</div>
      </div>
      <div className="mailitem__meta">
        <span className="mailitem__date">{m.date}</span>
        {m.clip && <span className="mailitem__clip">📎</span>}
      </div>
    </li>);
}

const Person = () => <svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3 0-7 1.5-7 4.5V20h14v-1.5c0-3-4-4.5-7-4.5Z" /></svg>;
const Chev = () => <span className="chev">›</span>;

export default function EBoksApp() {
  const [stage, setStage] = useState('welcome'); // welcome | scanning | done | app
  const [screen, setScreen] = useState('home');
  const [mailRead, setMailRead] = useState({});
  const [openId, setOpenId] = useState(null);
  const [walletKind, setWalletKind] = useState('id');
  const [qrTick, setQrTick] = useState(0);
const [showDemoIntro, setShowDemoIntro] = useState(true);

useEffect(() => {
  const timer = setTimeout(() => setShowDemoIntro(false), 10000);
  return () => clearTimeout(timer);
}, []);
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }
    // #open springer login over; #id / #age åbner kort-detaljen (praktisk ved fremvisning)
    const h = window.location.hash;
    if (h === '#open') setStage('app');
    if (h === '#id' || h === '#age') { setStage('app'); setWalletKind(h.slice(1)); setScreen('walletcard'); }
  }, []);

  // Login: sort skærm, telefonens rigtige Face ID (WebAuthn) kører, derefter Hjem.
  async function login() {
    setStage('auth');               // helt sort skærm mens Face ID kører
    await requestTiltPermission();
    await tryFaceID();              // telefonens rigtige Face ID (WebAuthn)
    setStage('app');                // automatisk videre til Hjem
  }

  // QR-koden skifter mønster hurtigt (som en sikkerhedskode) mens QR-skærmen er åben
  useEffect(() => {
    if (screen !== 'qr') return;
    setQrTick((t) => t + 1);
    const id = setInterval(() => setQrTick((t) => t + 1), 1200);
    return () => clearInterval(id);
  }, [screen]);

  const go = (s) => { setScreen(s); const el = document.querySelector('.screen.is-active .scroll'); if (el) el.scrollTop = 0; };
  const openMail = (id) => { setMailRead((r) => ({ ...r, [id]: true })); setOpenId(id); go('message'); };
  const openWallet = (kind) => { setWalletKind(kind); go('walletcard'); };

  const sheetOpen = SHEETS.includes(screen);
  const msg = MAIL.find((x) => x.id === openId);
  const isAge = walletKind === 'age';

  return (
    <div className={'app' + (sheetOpen ? ' sheet-open' : '')}>
      {/* Diskret mockup-mærke i hjørnet (telefonens egen statusbar bruges) */}
      <div className="mockup-badge" title="Mockup · skoleprojekt">MOCKUP</div>
{showDemoIntro && (
  <div style={{
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    display: 'grid',
    placeItems: 'center',
    background: '#111',
    color: 'white',
    textAlign: 'center',
    padding: 24
  }}>
    <div>
      <h1>DEMO · MOCKUP</h1>
      <p>Uofficiel demonstration – ikke et gyldigt ID</p>
    </div>
  </div>
)}
      {stage === 'welcome' && <Welcome onLogin={login} />}
      {stage === 'auth' && <div className="authblack" aria-label="Face ID" />}

      <div className="viewport">
        {/* HJEM */}
        <section className={'screen' + (screen === 'home' ? ' is-active' : '')}>
          <header className="nav">
            <span className="nav__side" />
            <h1 className="nav__title">Hjem</h1>
            <span className="nav__side nav__side--r">
              <button className="iconbtn" aria-label="Notifikationer">
                <svg viewBox="0 0 24 24" width="22" height="22"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M18 16v-5a6 6 0 0 0-4.5-5.8V4.5a1.5 1.5 0 0 0-3 0v.7A6 6 0 0 0 6 11v5l-1.6 1.6c-.3.3-.1.9.4.9h14.4c.5 0 .7-.6.4-.9L18 16Z" /><path fill="currentColor" d="M12 22a2.1 2.1 0 0 0 2-1.5h-4a2.1 2.1 0 0 0 2 1.5Z" /></svg>
              </button>
            </span>
          </header>
          <div className="scroll">
            <div className="sec__head"><h2 className="sec__title">Din seneste post</h2><button className="link" onClick={() => go('mail')}>Vis alle</button></div>
            <ul className="minilist panel">{MAIL.slice(0, 4).map((m) => <MailRow key={m.id} m={{ ...m, unread: m.unread && !mailRead[m.id] }} onOpen={openMail} />)}</ul>

            <div className="sec__head"><h2 className="sec__title">Din e-Wallet</h2>
              <button className="link link--ic" onClick={() => openWallet('id')}>
                <svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M3 3h7v7H3V3Zm2 2v3h3V5H5Zm9-2h7v7h-7V3Zm2 2v3h3V5h-3ZM3 14h7v7H3v-7Zm2 2v3h3v-3H5Zm11-2h2v2h-2v-2Zm3 0h2v2h-2v-2Zm-3 3h2v2h-2v-2Zm3 0h2v4h-4v-2h2v-2Z" /></svg>Scan</button>
            </div>
            <div className="wallet2">
              <HoloCard variant="id" onClick={() => openWallet('id')}>
                <span className="ewallet__logo"><span className="ewallet__box">e</span>Boks</span>
                <span className="ewallet__name">e-Boks ID</span>
              </HoloCard>
              <HoloCard variant="age" onClick={() => openWallet('age')}>
                <span className="ewallet__logo"><span className="ewallet__box">e</span>Boks</span>
                <span className="ewallet__name">Aldersbevis</span>
              </HoloCard>
            </div>

            <div className="sec__head"><h2 className="sec__title">Dit Plus</h2></div>
            <div className="ditplus panel">
              <div className="plusrow" onClick={() => go('plus')}><span>Øvrige services</span><Chev /></div>
              <div className="ditplus__divider" />
              <div className="ditplus__apps">
                <button className="appicon" onClick={() => go('plus')}>
                  <span className="appicon__tile">e</span>
                  <span className="appicon__label">e-Boks anbef…</span>
                </button>
              </div>
            </div>

            <div className="moreblock">
              <p className="moreblock__title">Betjen dig nemt med e-Boks Plus</p>
              <p className="moreblock__sub">Med e-Boks Plus får du adgang til en række af nye services, som gør din hverdag nemmere.</p>
              <button className="btn btn--red btn--wide" onClick={() => go('plus')}>Vis e-Boks Plus</button>
            </div>
            <div className="scroll__pad" />
          </div>
        </section>

        {/* POST */}
        <section className={'screen' + (screen === 'mail' ? ' is-active' : '')}>
          <header className="nav nav--mail">
            <button className="profpick">{USER} <span className="profpick__chev">▾</span></button>
            <span className="nav__side nav__side--r">
              <button className="iconbtn" aria-label="Ny"><svg viewBox="0 0 24 24" width="21" height="21"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="m4 20 4-1 10-10-3-3L5 16l-1 4Zm11-14 3 3" /></svg></button>
              <button className="iconbtn" aria-label="Mapper"><svg viewBox="0 0 24 24" width="21" height="21"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /></svg></button>
            </span>
          </header>
          <div className="searchbar"><svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5Zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14Z" /></svg><span>Søg</span></div>
          <div className="scroll scroll--flush">
            <ul className="msglist">{MAIL.map((m) => <MailRow key={m.id} m={{ ...m, unread: m.unread && !mailRead[m.id] }} onOpen={openMail} />)}</ul>
            <div className="scroll__pad scroll__pad--seg" />
          </div>
          <div className="segmented"><button className="seg is-active">Seneste</button><button className="seg">Ulæste</button></div>
        </section>

        {/* BESKED */}
        <section className={'screen screen--sheet' + (screen === 'message' ? ' is-active' : '')}>
          <header className="nav">
            <span className="nav__side"><button className="nav__back" onClick={() => go('mail')}><svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z" /></svg>Post</button></span>
            <span className="nav__title" />
            <span className="nav__side nav__side--r"><button className="iconbtn" aria-label="Arkivér"><svg viewBox="0 0 24 24" width="19" height="19"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M4 4h16v3H4zM5 7h14v13H5zM9 11h6" /></svg></button></span>
          </header>
          <div className="scroll">
            {msg && <>
              <div className="msg__head">
                <div className="msg__sender"><SenderLogo type={msg.type} /><div><div className="msg__sendername">{msg.sender}</div><div className="msg__sendersub">Verificeret afsender</div></div></div>
                <div className="msg__title">{msg.subject}</div>
                <div className="msg__date">Modtaget {msg.date}</div>
              </div>
              <div className="msg__actions"><button className="btn btn--dark">Svar</button><button className="btn btn--dark">Gem</button></div>
              {msg.attach && <div className="attach"><span className="attach__ic">PDF</span><span className="attach__name">{msg.attach.name}</span><span className="attach__size">{msg.attach.size}</span></div>}
              <div className="msg__doc"><h3>{msg.sender}</h3>{msg.body.map((p, i) => <p key={i}>{p}</p>)}<p className="doc__sign">{msg.sign}</p></div>
              <div className="scroll__pad" />
            </>}
          </div>
        </section>

        {/* AFSENDERE */}
        <section className={'screen' + (screen === 'senders' ? ' is-active' : '')}>
          <header className="nav nav--big"><h1 className="nav__big">Afsendere</h1><button className="pill">Tilmeldinger</button></header>
          <div className="searchbar"><svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5Zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14Z" /></svg><span>Søg</span></div>
          <div className="scroll">
            <p className="lead">Slip for de fysiske breve og tilmeld alle, du vil modtage digital post fra</p>
            <div className="promo promo--red"><span className="promo__big">Private virksomheder</span></div>
            <div className="promorow"><div><strong>Private virksomheder</strong><span>Tilmeld her</span></div><Chev /></div>
            <h2 className="sec__title sec__title--pad">Alle kategorier</h2>
            <ul className="catlist">{CATEGORIES.map((c) => <li key={c[0]} className="cat"><span className="cat__name">{c[0]}</span><span className="cat__count">{c[1]} afsendere</span></li>)}</ul>
            <div className="scroll__pad" />
          </div>
        </section>

        {/* PLUS */}
        <section className={'screen' + (screen === 'plus' ? ' is-active' : '')}>
          <header className="nav nav--big"><h1 className="nav__big">Plus</h1><button className="pill">Tilføjet</button></header>
          <div className="searchbar"><svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5Zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14Z" /></svg><span>Søg</span></div>
          <div className="scroll">
            <p className="lead">Med e-Boks Plus kan du nemt betjene dig selv med services, som kan lette din hverdag</p>
            {PLUS.map((p, i) => (
              <div key={i} className={'pluscard pluscard--' + p[0]}>
                <p className="pluscard__kicker">{p[1]}</p>
                <div className="pluscard__foot">
                  {p[2] === 'e' ? <span className="roundlogo roundlogo--e" style={{ width: 26, height: 26, fontSize: 14 }}>e</span> : <span className="pluscard__sq">{p[2]}</span>}
                  <span className="pluscard__name">{p[3]}</span>
                  <button className="btn btn--light btn--sm">{p[4]}</button>
                </div>
              </div>
            ))}
            <div className="scroll__pad" />
          </div>
        </section>

        {/* PROFIL */}
        <section className={'screen' + (screen === 'profile' ? ' is-active' : '')}>
          <header className="nav"><span className="nav__side" /><h1 className="nav__title">{USER}</h1><span className="nav__side nav__side--r"><button className="pill" onClick={() => alert('Mockup til skoleprojekt – intet rigtigt login at logge af.')}>Log af</button></span></header>
          <div className="scroll">
            <h2 className="grouphead">Profiler</h2>
            <div className="profblock">
              <div className="profblock__head"><div><div className="profblock__title">Post fra private virksomheder</div><div className="profblock__sub">Dine profiloplysninger</div></div></div>
              <ul className="rowlist rowlist--flat"><li className="row"><span>Navn, e-mail, mobilnummer</span><Chev /></li><li className="row"><span>Notifikationer</span><Chev /></li></ul>
            </div>
            <div className="profblock">
              <div className="profblock__head"><div><div className="profblock__title">Post fra det offentlige</div><div className="profblock__sub">Dine kontaktoplysninger</div></div><span className="profblock__ic">✉️</span></div>
              <ul className="rowlist rowlist--flat"><li className="row"><span>Kontaktinformation</span><Chev /></li><li className="row"><span>NemSMS</span><Chev /></li></ul>
            </div>
            <h2 className="grouphead">Indstillinger</h2>
            <ul className="rowlist">
              <li className="row"><span className="row__ic">🔒</span><span className="row__t">Sikkerhed</span><Chev /></li>
              <li className="row"><span className="row__ic">🌐</span><span className="row__t">Sprog</span><Chev /></li>
              <li className="row"><span className="row__ic">📄</span><span className="row__t">Samtykker</span><Chev /></li>
              <li className="row"><span className="row__ic">❓</span><span className="row__t">Hjælp</span><Chev /></li>
              <li className="row"><span className="row__ic">ℹ️</span><span className="row__t">Om</span><Chev /></li>
            </ul>
            <h2 className="grouphead">Andet</h2>
            <ul className="rowlist"><li className="row"><span>Widget-vejledning</span><Chev /></li></ul>
            <button className="btn btn--dark btn--wide btn--mt">Afmeld e-Boks</button>
            <p className="version">Version 5.8.0 (1125) · Mockup</p>
            <div className="scroll__pad" />
          </div>
        </section>

        {/* e-WALLET KORT DETALJE */}
        <section className={'screen screen--sheet' + (screen === 'walletcard' ? ' is-active' : '')}>
          <header className="nav nav--sheet"><span className="nav__side" /><h1 className="nav__title">{isAge ? 'Aldersbevis' : 'e-Boks ID'}</h1>
            <span className="nav__side nav__side--r"><button className="closebtn" onClick={() => go('home')} aria-label="Luk"><svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="11" fill="#2c2c2e" /><path fill="#8e8e93" d="m15.5 9.5-1-1L12 11l-2.5-2.5-1 1L11 12l-2.5 2.5 1 1L12 13l2.5 2.5 1-1L13 12z" /></svg></button></span>
          </header>
          <div className="scroll">
            <div className="wcdetail">
              <HoloCard variant={isAge ? 'age' : 'id'} big className="wcbig" onClick={() => go('share')}>
                <div className="bigcard__top"><span className="ewallet__logo" style={{ fontSize: 17 }}><span className="ewallet__box" style={{ width: 22, height: 22, fontSize: 15 }}>e</span>Boks</span></div>
                <div className="bigcard__kind">{isAge ? 'ALDERSBEVIS' : 'E-BOKS ID'}</div>
                <div className="bigcard__body"><span className="bigcard__photo"><Person /></span>
                  <div><div className="bigcard__name">{USER}</div><div className="bigcard__sub">{isAge ? 'Aldersbevis' : 'e-Boks ID'}</div></div>
                  {isAge && <span className="bigcard__age">{AGE}</span>}
                </div>
              </HoloCard>
              <div className="wcrows">
                <div className="wcrow"><div>Tilføj pasfoto<div className="wcrow__sub">Gør dit bevis klar til personlig fremvisning</div></div><Chev /></div>
                <div className="wcrow" onClick={() => go('qr')}><div>Vis QR-kode<div className="wcrow__sub">Del dine oplysninger</div></div><Chev /></div>
              </div>
              <div className="wcremovecard"><button className="wcremove">Fjern bevis</button></div>
              <p className="wcdesc">{DESC[walletKind]}</p>
              <div className="scroll__pad" />
            </div>
          </div>
        </section>

        {/* DEL DINE OPLYSNINGER */}
        <section className={'screen screen--sheet' + (screen === 'share' ? ' is-active' : '')}>
          <header className="nav nav--sheet"><span className="nav__side"><button className="nav__back" onClick={() => go('walletcard')}><svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z" /></svg></button></span><h1 className="nav__title">Del dine oplysninger</h1><span className="nav__side nav__side--r" /></header>
          <div className="scroll">
            <div className="sharecard"><span className="sharecard__photo"><Person /></span><div className="sharecard__name">{USER}</div><div className="sharecard__sub">{isAge ? 'Aldersbevis · ' + AGE : 'e-Boks ID'}</div></div>
            <div className="sharesel">Vælg, hvad du vil dele<Chev /></div>
            <p className="sharenote">{SHARENOTE}</p>
            <div className="scroll__pad" />
          </div>
        </section>

        {/* QR */}
        <section className={'screen screen--sheet' + (screen === 'qr' ? ' is-active' : '')}>
          <header className="nav nav--sheet"><span className="nav__side"><button className="nav__back" onClick={() => go('walletcard')}><svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z" /></svg></button></span><h1 className="nav__title">QR-kode</h1><span className="nav__side nav__side--r" /></header>
          <div className="scroll">
            <p className="qrlead">{isAge ? 'Vis denne QR-kode for at bekræfte, at du er over 18 år.' : 'Vis denne QR-kode, når du skal bekræfte din identitet.'}</p>
            <div className="qrwrap"><div className="qr"><DecorativeQR key={qrTick} seed={(isAge ? 700 : 1300) + qrTick * 97} /></div><span className="qr__badge">Demo</span></div>
            <p className="qrnote">QR-koden skifter løbende og kan ikke skannes til noget rigtigt.</p>
            <div className="scroll__pad" />
          </div>
        </section>
      </div>

      {/* BUNDNAVIGATION */}
      <nav className="tabbar">
        {[['home', 'Hjem'], ['mail', 'Post'], ['senders', 'Afsendere'], ['plus', 'Plus'], ['profile', 'Profil']].map(([key, label]) => (
          <button key={key} className={'tab' + (screen === key ? ' is-active' : '')} onClick={() => go(key)}>
            {key === 'home' && <svg viewBox="0 0 24 24" width="25" height="25"><path fill="currentColor" d="M12 3 3 10.2V21h6v-6h6v6h6V10.2L12 3Z" /></svg>}
            {key === 'mail' && <svg viewBox="0 0 24 24" width="25" height="25"><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M3 6h18v12H3zM3.5 7l8.5 6 8.5-6" /></svg>}
            {key === 'senders' && <svg viewBox="0 0 24 24" width="25" height="25"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" /><path stroke="currentColor" strokeWidth="1.7" d="M12 8v8M8 12h8" /></svg>}
            {key === 'plus' && <svg viewBox="0 0 24 24" width="25" height="25"><rect x="3.5" y="4.5" width="17" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path stroke="currentColor" strokeWidth="1.7" d="M9 20h6" /></svg>}
            {key === 'profile' && <svg viewBox="0 0 24 24" width="25" height="25"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1.7" /><path fill="none" stroke="currentColor" strokeWidth="1.7" d="M4.5 20c.8-4 4-6 7.5-6s6.7 2 7.5 6" /></svg>}
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
