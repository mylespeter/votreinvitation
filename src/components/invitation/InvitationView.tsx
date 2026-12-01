"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Settings } from "@/lib/types";
import { PROGRAMME_ICONS } from "@/lib/icons";
import { qrMatrix } from "@/lib/qr";
import { JOURS, MOIS, formatDay, pad } from "@/lib/utils";

export type GuestInfo = {
  name: string;
  places: number;
  code: string;
  tableName: string | null;
};

const HEART =
  '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.3 5 6.7 5c2 0 3.6 1.1 4.3 2.6h2C13.7 6.1 15.3 5 17.3 5c3.4 0 5.6 3.4 4.2 6.8C19.5 16.4 12 21 12 21z"/></svg>';
const PIN =
  '<svg viewBox="0 0 24 24"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20"/></svg>';

function Orn() {
  return (
    <div className="orn">
      <svg viewBox="0 0 220 24">
        <path d="M2 12h70c10 0 14-8 22-8s10 8 16 8 8-8 16-8 12 8 22 8h70" />
        <path d="M110 4l5 8-5 8-5-8z" className="f" />
        <circle cx="84" cy="12" r="1.6" className="f" />
        <circle cx="136" cy="12" r="1.6" className="f" />
      </svg>
    </div>
  );
}

const CORNER = "M2 44V14C2 7 7 2 14 2h30M8 38V18c0-6 4-10 10-10h20M2 2l8 8";

function TableTag({ label, name }: { label: string; name: string }) {
  return (
    <div className="table-tag">
      <svg viewBox="0 0 24 24">
        <path d="M5 11h14M7 11v9M17 11v9M4 7h16l-1 4H5z" />
      </svg>
      {label} · <b>{name}</b>
    </div>
  );
}

export function InvitationView({ s, guest, track }: { s: Settings; guest: GuestInfo; track: boolean }) {
  const [Y, M, D] = s.date.split("-").map(Number);
  const [hh, mm] = s.heure.split(":").map(Number);
  const target = new Date(Y, M - 1, D, hh || 0, mm || 0);
  const couple = `${s.mariee} & ${s.marie}`;
  const placesTxt = guest.places > 0 ? `Valable pour ${guest.places} personne${guest.places > 1 ? "s" : ""}` : "";
  const showTable = s.afficherTable && !!guest.tableName;

  /* ---- Écran d'ouverture : l'enveloppe s'ouvre toute seule ---- */
  const [opening, setOpening] = useState(false);
  const [introHidden, setIntroHidden] = useState(false);
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const t1 = setTimeout(() => setOpening(true), 700);
    const t2 = setTimeout(() => {
      setIntroHidden(true);
      document.documentElement.style.overflow = "";
    }, 2700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      document.documentElement.style.overflow = "";
    };
  }, []);

  /* ---- Suivi d'ouverture (ignoré en aperçu) ---- */
  useEffect(() => {
    if (!track || !guest.code) return;
    const key = `opened-${guest.code}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: guest.code }),
      keepalive: true,
    }).catch(() => {});
  }, [track, guest.code]);

  /* ---- Calendrier ---- */
  const cal = useMemo(() => {
    const first = (new Date(Y, M - 1, 1).getDay() + 6) % 7; // lundi = 0
    const nDays = new Date(Y, M, 0).getDate();
    const cells: { d: number | null; cls: string }[] = [];
    for (let i = 0; i < first; i++) cells.push({ d: null, cls: "d" });
    for (let d = 1; d <= nDays; d++) {
      const col = (first + d - 1) % 7;
      cells.push({ d, cls: d === D ? "d day" : col >= 5 ? "d we" : "d" });
    }
    return cells;
  }, [Y, M, D]);

  /* ---- QR (encode le code unique à 6 chiffres) ---- */
  const qr = useMemo(() => qrMatrix(guest.code || "000000"), [guest.code]);
  const [locked, setLocked] = useState(s.qrVerrouilleAvantJourJ);
  useEffect(() => {
    const jourJ = new Date(Y, M - 1, D, 0, 0);
    setLocked(s.qrVerrouilleAvantJourJ && new Date() < jourJ);
  }, [s.qrVerrouilleAvantJourJ, Y, M, D]);

  /* ---- Musique ---- */
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(true);
  const userMuted = useRef(false);
  const musicBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!s.medias.musique) return;
    const audio = new Audio(s.medias.musique);
    audio.loop = true;
    audio.volume = 0.55;
    audio.preload = "auto";
    audioRef.current = audio;
    const sync = () => setMuted(audio.paused);
    audio.addEventListener("play", sync);
    audio.addEventListener("pause", sync);
    const start = () => {
      if (!userMuted.current && audio.paused) audio.play().catch(() => {});
    };
    start(); // marche si le navigateur l'autorise
    // Sinon : au premier toucher / clic n'importe où (les téléphones exigent un geste)
    const onGesture = (e: Event) => {
      if (!musicBtn.current?.contains(e.target as Node)) start();
    };
    const evs = ["pointerup", "touchend", "click", "keydown"];
    evs.forEach((ev) => document.addEventListener(ev, onGesture, { passive: true }));
    return () => {
      evs.forEach((ev) => document.removeEventListener(ev, onGesture));
      audio.pause();
      audio.src = "";
    };
  }, [s.medias.musique]);
  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      userMuted.current = false;
      a.play().catch(() => {});
    } else {
      userMuted.current = true;
      a.pause();
    }
  };

  /* ---- Télécharger le pass (image PNG) ---- */
  const stdImg = useRef<HTMLImageElement>(null);
  async function downloadPass() {
    try {
      await document.fonts.ready;
    } catch {}
    const ff = (cls: string, fallback: string) => {
      const el = document.querySelector(`.inv ${cls}`);
      return el ? getComputedStyle(el).fontFamily : fallback;
    };
    const fCorm = ff(".names2", "Georgia, serif");
    const fCinzel = ff(".caps", "serif");
    const fScript = ff(".script", "cursive");
    const W = 900,
      H = 1400,
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d")!;
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1c0b05");
    bg.addColorStop(1, "#0c0604");
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);
    const gl = x.createRadialGradient(W * 0.7, 180, 10, W * 0.7, 180, 560);
    gl.addColorStop(0, "rgba(255,122,26,.45)");
    gl.addColorStop(1, "rgba(255,122,26,0)");
    x.fillStyle = gl;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(227,169,95,.6)";
    x.lineWidth = 2;
    x.strokeRect(28, 28, W - 56, H - 56);
    x.textAlign = "center";
    let y = 120;
    const img = stdImg.current;
    if (img && img.naturalWidth) {
      const iw = 420,
        ih = (iw * img.naturalHeight) / img.naturalWidth;
      try {
        x.drawImage(img, (W - iw) / 2, 70, iw, ih);
      } catch {}
      y = 70 + ih + 60;
    }
    x.fillStyle = "#f5e8da";
    x.font = `600 40px ${fCorm}`;
    x.fillText(couple.toUpperCase(), W / 2, y);
    y += 50;
    x.fillStyle = "#bfa08a";
    x.font = `26px ${fCinzel}`;
    x.fillText(`${pad(D)} / ${pad(M)} / ${Y}  ·  ${s.heure.replace(":", "h")}`, W / 2, y);
    y += 80;
    const size = 420,
      cell = size / qr.n,
      qx = (W - size) / 2,
      qy = y;
    x.fillStyle = "#f8efe2";
    x.beginPath();
    if (x.roundRect) x.roundRect(qx - 30, qy - 30, size + 60, size + 60, 24);
    else x.rect(qx - 30, qy - 30, size + 60, size + 60);
    x.fill();
    x.fillStyle = "#140905";
    for (let r = 0; r < qr.n; r++)
      for (let c = 0; c < qr.n; c++) if (qr.dark(r, c)) x.fillRect(qx + c * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
    y = qy + size + 100;
    x.fillStyle = "#e3a95f";
    x.font = `22px ${fCinzel}`;
    x.fillText("INVITÉ(E)", W / 2, y);
    y += 70;
    x.fillStyle = "#f6cf8e";
    x.font = `64px ${fScript}`;
    x.fillText(guest.name, W / 2, y);
    y += 60;
    x.fillStyle = "#f5e8da";
    x.font = `28px ${fCinzel}`;
    x.fillText(
      `${guest.places} PLACE${guest.places > 1 ? "S" : ""}  ·  CODE ${guest.code}${showTable ? `  ·  ${s.textes.tableLabel.toUpperCase()} ${guest.tableName!.toUpperCase()}` : ""}`,
      W / 2,
      y
    );
    cv.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `pass-${guest.name.replace(/\s+/g, "-")}.png`;
      a.click();
    });
  }

  const mapsHref =
    s.salle.lienMaps ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.salle.nom + ", " + s.salle.adresse)}`;

  return (
    <div className="inv">
      {/* ===================== ÉCRAN D'OUVERTURE ===================== */}
      <div id="intro" className={`${opening ? "opening" : ""} ${introHidden ? "hide" : ""}`}>
        <div className="intro-label caps">{s.textes.introLabel}</div>
        <div className="intro-guest script">{guest.name}</div>
        <div className="intro-places caps" style={{ marginBottom: 0 }}>
          {placesTxt}
        </div>
        <div className="env-wrap">
          <div className={`env ${opening ? "open" : ""}`}>
            <div className="env-back" />
            <div className="letter">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.medias.saveTheDate} alt="Save the date" />
            </div>
            <div className="env-front" />
            <svg className="env-lines" viewBox="0 0 290 190" preserveAspectRatio="none">
              <path d="M0 190 L120 92 M290 190 L170 92" />
            </svg>
            <div className="flap">
              <div className="tri" />
              <svg viewBox="0 0 290 118" preserveAspectRatio="none">
                <path d="M0 0 L145 118 L290 0" />
              </svg>
            </div>
            <div className="wax">
              <span>{`${s.mariee[0] ?? ""}&${s.marie[0] ?? ""}`}</span>
            </div>
          </div>
        </div>
      </div>

      {s.medias.musique && (
        <button
          id="musicBtn"
          ref={musicBtn}
          className={muted ? "muted" : ""}
          aria-label="Couper / remettre le son"
          onClick={toggleMusic}
        >
          <svg className="on" viewBox="0 0 24 24">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          </svg>
          <svg className="off" viewBox="0 0 24 24">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="m17 9 5 6M22 9l-5 6" />
          </svg>
        </button>
      )}

      <main className="card">
        <svg className="corner c-tl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-tr" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-bl" viewBox="0 0 46 46"><path d={CORNER} /></svg>
        <svg className="corner c-br" viewBox="0 0 46 46"><path d={CORNER} /></svg>

        {/* ===================== HERO ===================== */}
        <header className="hero">
          <div className="guest-bar">
            <div className="lbl caps">{s.textes.introLabel}</div>
            <div className="name script">{guest.name}</div>
            <div className="places caps">{placesTxt}</div>
            {showTable && <TableTag label={s.textes.tableLabel} name={guest.tableName!} />}
          </div>

          <div className="photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.medias.photo} alt="Les futurs mariés" />
            <div className="fade" />
          </div>
          <div className="photo-info">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={stdImg} className="std-img" src={s.medias.saveTheDate} alt="Save the date" crossOrigin="anonymous" />
            <div className="names2">{couple}</div>
            <div className="hr" style={{ margin: "12px auto 10px", width: "55%" }} dangerouslySetInnerHTML={{ __html: HEART }} />
            <div className="date2">{`${pad(D)}/${pad(M)}/${Y}`}</div>
            <div className="families-lbl script">{s.textes.familiesLbl}</div>
            <div className="families">Familles {s.familles}</div>
          </div>
        </header>

        {/* ===================== PETIT MESSAGE ===================== */}
        <section className="message">
          <div className="s-head">
            <div className="kicker caps">{s.textes.messageKicker}</div>
            <h2>{s.textes.messageTitre}</h2>
          </div>
          <div className="quote-mark">“</div>
          <p>{s.message}</p>
          <div className="verse">{s.verset}</div>
          <div className="sign script">{couple}</div>
        </section>

        <Orn />

        {/* ===================== CALENDRIER ===================== */}
        <section style={{ paddingTop: 20 }}>
          <div className="s-head">
            <div className="kicker caps">{s.textes.calKicker}</div>
            <h2>{s.textes.calTitre}</h2>
          </div>
          <div className="cal-box">
            <div className="cal-month">{MOIS[M - 1]}</div>
            <div className="cal-year">{Y}</div>
            <div className="cal-grid">
              {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                <div key={`dn${i}`} className="dn">
                  {d}
                </div>
              ))}
              {cal.map((c, i) =>
                c.d === D ? (
                  <div key={i} className={c.cls} dangerouslySetInnerHTML={{ __html: `${c.d}${HEART}` }} />
                ) : (
                  <div key={i} className={c.cls}>
                    {c.d ?? ""}
                  </div>
                )
              )}
            </div>
            <div className="cal-caption">
              <b>{`${JOURS[target.getDay()]} ${D} ${MOIS[M - 1]} ${Y}`}</b>
            </div>
          </div>
        </section>

        <Orn />

        {/* ===================== PROGRAMME ===================== */}
        <section style={{ paddingTop: 20 }}>
          <div className="s-head">
            <div className="kicker caps">{s.textes.progKicker}</div>
            <h2>{s.textes.progTitre}</h2>
          </div>
          <div className="timeline">
            {s.programme.map((p, i) => (
              <div className="tl" key={i}>
                <div className="tl-icon">
                  <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: PROGRAMME_ICONS[p.icone] || PROGRAMME_ICONS.alliances }} />
                </div>
                <div className="tl-body">
                  <div className="tl-time">{p.date ? `${formatDay(p.date)} · ${p.heure}` : p.heure}</div>
                  <div className="tl-title">{p.titre}</div>
                  <div className="tl-place">
                    {p.lieu}
                    {p.adresse && <small>{p.adresse}</small>}
                  </div>
                  {p.adresse && (
                    <a
                      className="tl-map"
                      target="_blank"
                      rel="noopener"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.lieu + ", " + p.adresse)}`}
                    >
                      <span dangerouslySetInnerHTML={{ __html: PIN }} style={{ display: "inline-flex" }} />
                      Google Maps
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <Orn />

        {/* ===================== SALLE ===================== */}
        <div className="venue">
          <div className="kicker caps">{s.textes.salleKicker}</div>
          <div className="venue-name">{s.salle.nom}</div>
          <div className="venue-addr">{s.salle.adresse}</div>
          <a className="maps-btn" href={mapsHref} target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24">
              <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" fill="#f4dfb3" stroke="#3a1a08" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M9 4v13.5M15 6.5V20" stroke="#3a1a08" strokeWidth="1.5" />
              <path d="M5 15c2-1 3-4 6-4s4 3 8-1" fill="none" stroke="#c0392b" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 2" />
            </svg>
            {s.textes.mapsBtn}
          </a>
        </div>

        <Orn />

        {/* ===================== PASS QR ===================== */}
        <div className="pass">
          <div className="pass-top">
            <div className="s-head" style={{ marginBottom: 10 }}>
              <div className="kicker caps">{s.textes.passKicker}</div>
              <h2>{s.textes.passTitre}</h2>
            </div>
            <p>{locked ? s.textes.qrMsgAvant : s.textes.qrMsgJourJ}</p>
            <div className={`qr-wrap ${locked ? "locked" : ""}`}>
              <div className="qr-frame">
                <svg viewBox={`0 0 ${qr.n} ${qr.n}`} shapeRendering="crispEdges">
                  <path d={qr.d} fill="#140905" />
                </svg>
              </div>
              <div className="qr-lock">
                <svg viewBox="0 0 24 24">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              </div>
            </div>
          </div>
          <div className="perfo" />
          <div className="pass-bottom">
            <div className="full">
              <span>Invité(e)</span>
              <b style={{ fontWeight: 500 }}>{guest.name}</b>
            </div>
            <div>
              <span>Places</span>
              <b style={{ fontWeight: 500 }}>{guest.places}</b>
            </div>
            <div>
              <span>Référence</span>
              <b className="ref" style={{ fontWeight: 500 }}>
                {guest.code}
              </b>
            </div>
            {showTable && (
              <div className="full">
                <span>{s.textes.tableLabel}</span>
                <b style={{ fontWeight: 500 }}>{guest.tableName}</b>
              </div>
            )}
          </div>
        </div>
        {!locked && (
          <div className="center" style={{ marginTop: 22 }}>
            <button className="btn" onClick={downloadPass}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
              </svg>
              {s.textes.telecharger}
            </button>
          </div>
        )}

        <footer>
          <div className="script">{couple}</div>
          <div className="tag caps">{s.hashtag}</div>
        </footer>
      </main>
    </div>
  );
}
