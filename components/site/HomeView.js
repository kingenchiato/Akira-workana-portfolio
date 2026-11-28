"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import FlagIcon from "../FlagIcon";
import { SKILL_GROUP_IDS, skillGroupMeta } from "../../lib/siteCopy";

const PHOTOS = [
  { src: "/photo/4.png", alt: "Araki Hideki on a call with a client", focus: "30% 42%", zoom: "1.18" },
  { src: "/photo/1.png", alt: "Araki Hideki beside a business automation diagram", focus: "22% 36%", zoom: "1.12" },
  { src: "/photo/3.png", alt: "Araki Hideki at work", focus: "34% 42%", zoom: "1.08" },
  { src: "/photo/2.png", alt: "Araki Hideki", focus: "50% 16%", zoom: "1.72" }
];

const REACH = { "10+": 1, "5-10": 0.68, "3-5": 0.4 };

function reach(years) {
  return REACH[years] ?? REACH["5-10"];
}

function yearChip(years) {
  if (years === "10+") return "10+";
  if (years === "3-5") return "3–5";
  return "5–10";
}

function Stars() {
  return (
    <span className="stars" aria-label="Rated 5 out of 5">
      {Array.from({ length: 5 }, (_, index) => (
        <svg key={index} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 1.7 12.5 7l5.8.5-4.4 3.8 1.4 5.6L10 14.1 4.7 16.9l1.4-5.6L1.7 7.5 7.5 7z" />
        </svg>
      ))}
    </span>
  );
}

function SkillRegister({ items }) {
  const meta = skillGroupMeta("en");
  const byId = new Map(items.map((skill) => [skill.id, skill]));
  const families = SKILL_GROUP_IDS.map((ids, index) => ({
    name: meta[index][0],
    note: meta[index][1],
    skills: ids.map((id) => byId.get(id)).filter(Boolean)
  })).filter((family) => family.skills.length);

  return (
    <div className="register">
      {families.map((family) => (
        <section key={family.name}>
          <h3>{family.name}</h3>
          <p>{family.note}</p>
          <ul>
            {family.skills.map((skill) => (
              <li key={skill.id}>
                <span>{skill.name}</span>
                <span className="tenure" title={skill.label} data-years={skill.years}>
                  <i style={{ "--w": reach(skill.years) }} />
                </span>
                <em>{yearChip(skill.years)}</em>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Shot({ item }) {
  return (
    <Link href={`/projects?work=${item.id}`} className="shot">
      <span className="shot-frame">
        <img src={item.image} alt="" />
      </span>
      <em className={item.origin === "International" ? "is-world" : "is-japan"}>{item.origin}</em>
      <strong>{item.title}</strong>
      <span>{item.summary}</span>
    </Link>
  );
}

export default function HomeView({ data }) {
  const [photo, setPhoto] = useState(0);
  const [visibleNotes, setVisibleNotes] = useState(4);
  const restartReel = useRef(() => {});
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    kind: data.contact.form.kinds[0],
    budget: data.contact.form.budgets[0],
    message: "",
    company: ""
  });

  useEffect(() => {
    let timer = 0;
    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        setPhoto((index) => (index + 1) % PHOTOS.length);
      }, 6400);
    };
    restartReel.current = start;
    start();
    const onShow = () => {
      if (document.visibilityState === "visible") start();
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", start);
    return () => {
      window.clearInterval(timer);
      restartReel.current = () => {};
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", start);
    };
  }, []);

  useEffect(() => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
    const visitKey = `ah_visit_sent:${today}`;
    const alreadySent = window.sessionStorage.getItem(visitKey) === "1";
    const knownVisitor = alreadySent || window.localStorage.getItem("ah_vid") === "1";
    const knownDay = alreadySent || window.localStorage.getItem("ah_day") === today;
    window.sessionStorage.setItem(visitKey, "1");
    const controller = new AbortController();
    fetch("/api/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "visit", knownVisitor, knownDay: knownDay ? today : "" }),
      signal: controller.signal
    })
      .then((response) => response.json())
      .then(() => {
        window.localStorage.setItem("ah_vid", "1");
        window.localStorage.setItem("ah_day", today);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const stepPhoto = (delta) => {
    setPhoto((index) => (index + PHOTOS.length + delta) % PHOTOS.length);
    restartReel.current();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
    if (!form.name.trim() || !emailOk || form.message.trim().length < 4) {
      setNote(data.contact.form.invalid);
      return;
    }
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      kind: form.kind,
      budget: form.budget,
      message: form.message.trim(),
      company: form.company
    };
    setSending(true);
    setNote("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        setNote(data.contact.form.failed);
        return;
      }
      setForm({
        name: "",
        email: "",
        kind: data.contact.form.kinds[0],
        budget: data.contact.form.budgets[0],
        message: "",
        company: ""
      });
      setNote(data.contact.form.sent);
    } catch {
      setNote(data.contact.form.failed);
    } finally {
      setSending(false);
    }
  };

  const shot = PHOTOS[photo];
  const [family, ...givenParts] = data.hero.name.split(" ");
  const given = givenParts.join(" ");
  const lead = data.preview[0];
  const rest = data.preview.slice(1, 7);
  const notes = data.reviews.slice(0, visibleNotes);
  const moreNotes = data.reviews.length > 4;

  return (
    <main>
      <section className="hero" id="fv">
        <div className="hero-copy">
          <p className="kicker">{data.hero.kicker}</p>
          <h1 className="serif">
            <span>{family}</span>
            <em>{given}</em>
          </h1>
          <p className="kana">{data.hero.sub}</p>
          <p className="role">{data.hero.role}</p>
          <p className="lede">{data.hero.body}</p>
          <ul className="pills">
            {data.hero.pills.map((pill) => (
              <li key={pill}>{pill}</li>
            ))}
          </ul>
          <div className="hero-actions">
            <a className="btn-solid" href="#contact">
              {data.hero.contact}
            </a>
            <a className="btn-line" href="#selected">
              {data.hero.work}
            </a>
            <a className="btn-line" href="https://github.com/kingenchiato" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
          <ul className="proof">
            {data.profile.stats.map(([value, label]) => (
              <li key={value}>
                <strong>{value}</strong>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <figure className="plate">
          <img key={shot.src} src={shot.src} alt={shot.alt} style={{ "--focus": shot.focus, "--zoom": shot.zoom }} />
          <p className="plate-brand">{data.hero.brand}</p>
          <div className="plate-ui">
            <button type="button" className="portrait-arrow" onClick={() => stepPhoto(-1)} aria-label={data.hero.prev}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 6.5 9 12l5.5 5.5" />
              </svg>
            </button>
            <div className="dots" role="tablist" aria-label="Photos">
              {PHOTOS.map((item, index) => (
                <button
                  key={item.src}
                  type="button"
                  role="tab"
                  aria-selected={index === photo}
                  aria-label={`Show photo ${index + 1}`}
                  className={index === photo ? "is-on" : ""}
                  onClick={() => {
                    setPhoto(index);
                    restartReel.current();
                  }}
                />
              ))}
            </div>
            <span className="plate-index">
              {String(photo + 1).padStart(2, "0")} / {String(PHOTOS.length).padStart(2, "0")}
            </span>
            <button type="button" className="portrait-arrow" onClick={() => stepPhoto(1)} aria-label={data.hero.next}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9.5 6.5 15 12l-5.5 5.5" />
              </svg>
            </button>
          </div>
        </figure>
      </section>

      <section className="chapter" id="selected">
        <div className="section-head">
          <p className="kicker">{data.projects.kicker}</p>
          <h2 className="serif">{data.projects.title}</h2>
          <p>{data.projects.lead}</p>
        </div>
        {lead ? (
          <Link href={`/projects?work=${lead.id}`} className="case-lead">
            <span className="shot-frame">
              <img src={lead.image} alt="" />
            </span>
            <div>
              <em className={lead.origin === "International" ? "is-world" : "is-japan"}>{lead.origin}</em>
              <strong>{lead.title}</strong>
              <span>{lead.summary}</span>
              <b>{data.projects.open}</b>
            </div>
          </Link>
        ) : null}
        <div className="case-grid">
          {rest.map((item) => (
            <Shot key={item.id} item={item} />
          ))}
        </div>
        <p className="preview-more">
          <Link href="/projects">All projects</Link>
        </p>
      </section>

      <section className="chapter" id="reviews">
        <div className="section-head">
          <p className="kicker">{data.voices.kicker}</p>
          <h2 className="serif">{data.voices.title}</h2>
          <p>{data.voices.lead}</p>
        </div>
        <div className="reviews">
          {notes.map((review) => (
            <article key={review.id} className="review">
              <Stars />
              <blockquote>{review.quote}</blockquote>
              <p className="review-project">{review.project}</p>
              <footer>
                <span className="review-face">
                  <img
                    src={review.photo}
                    alt=""
                    onError={(event) => {
                      if (event.currentTarget.dataset.fallback === "1") return;
                      event.currentTarget.dataset.fallback = "1";
                      event.currentTarget.src = review.face;
                    }}
                  />
                  <span className="review-flag">
                    <FlagIcon code={review.flag} />
                  </span>
                </span>
                <div>
                  <strong>{review.name}</strong>
                  <em>
                    {review.country}
                    <span> · {review.ago}</span>
                  </em>
                </div>
                <p className="review-price">
                  <span>Approximate fee</span>
                  <strong>{review.price.replace("Approx. ", "")}</strong>
                </p>
              </footer>
              <dl className="review-stats">
                <div>
                  <dt>Posted</dt>
                  <dd>{review.posted}</dd>
                </div>
                <div>
                  <dt>Entrusted</dt>
                  <dd>{review.entrusted}</dd>
                </div>
                <div>
                  <dt>Completed</dt>
                  <dd>{review.completed}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
        {moreNotes ? (
          <p className="preview-more">
            <button type="button" onClick={() => setVisibleNotes((count) => (count > 4 ? 4 : data.reviews.length))}>
              {visibleNotes > 4 ? data.voices.less : data.voices.more}
            </button>
          </p>
        ) : null}
      </section>

      <section className="chapter" id="profile">
        <div className="section-head">
          <p className="kicker">{data.profile.kicker}</p>
          <h2 className="serif">{data.profile.title}</h2>
        </div>
        <div className="split">
          <div className="prose">
            <p className="lead-line">{data.profile.lead}</p>
            <p>{data.profile.more}</p>
            {data.profile.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <aside className="facts">
            <ul className="stat-list">
              {data.profile.stats.map(([value, label]) => (
                <li key={value}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <div className="fact-block">
              <p className="kicker">{data.profile.workTitle}</p>
              <h3>{data.profile.workRole}</h3>
              <p>
                {data.profile.workCompany}
                <br />
                {data.profile.workDates}
              </p>
              <p>{data.profile.workBody}</p>
            </div>
            <div className="fact-block">
              <p className="kicker">{data.profile.langTitle}</p>
              <ul className="langs">
                {data.profile.langs.map((lang) => (
                  <li key={lang.name}>
                    <span>{lang.name}</span>
                    <span>{lang.level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
        <div className="approach">
          <p className="kicker">{data.profile.approachKicker}</p>
          {data.profile.approach.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </section>

      <section className="chapter" id="journey">
        <div className="section-head">
          <p className="kicker">{data.journey.kicker}</p>
          <h2 className="serif">{data.journey.title}</h2>
          <p>{data.journey.lead}</p>
        </div>
        <ol className="timeline">
          {data.journey.items.map(([period, label, title, body], index) => (
            <li key={period}>
              <div className="when">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{period}</strong>
              </div>
              <article>
                <p className="kicker">{label}</p>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            </li>
          ))}
        </ol>
      </section>

      <section className="chapter" id="skills">
        <div className="section-head">
          <p className="kicker">{data.skills.kicker}</p>
          <h2 className="serif">{data.skills.title}</h2>
          <p>{data.skills.lead}</p>
        </div>
        <SkillRegister items={data.skills.items} />
        <ul className="legend">
          <li>
            <i data-years="10+" /> 10+ years
          </li>
          <li>
            <i data-years="5-10" /> 5–10 years
          </li>
          <li>
            <i data-years="3-5" /> 3–5 years
          </li>
        </ul>
        <p className="quiet">{data.skills.note}</p>
      </section>

      <section className="chapter" id="services">
        <div className="section-head">
          <p className="kicker">{data.services.kicker}</p>
          <h2 className="serif">{data.services.title}</h2>
        </div>
        <ol className="services">
          {data.services.items.map(([num, title, body, points, tag]) => (
            <li key={num}>
              <span>{num}</span>
              <h3>{title}</h3>
              <p>{body}</p>
              <ul>
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <em>{tag}</em>
            </li>
          ))}
        </ol>
      </section>

      <section className="chapter" id="faq">
        <div className="section-head">
          <p className="kicker">{data.faq.kicker}</p>
          <h2 className="serif">{data.faq.title}</h2>
        </div>
        <div className="faq">
          {data.faq.items.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <p className="quiet">{data.faq.aside}</p>
      </section>

      <section className="commission" id="contact">
        <div className="commission-grid">
          <div className="section-head">
            <p className="kicker">{data.contact.kicker}</p>
            <h2 className="serif">{data.contact.title}</h2>
            <p>{data.contact.body}</p>
            <ul className="pills">
              {data.contact.chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
          </div>
          <form className="inquiry" onSubmit={submit}>
            <label className="hp" aria-hidden="true">
              Company
              <input
                tabIndex={-1}
                autoComplete="off"
                value={form.company}
                onChange={(event) => setForm({ ...form, company: event.target.value })}
              />
            </label>
            <label>
              {data.contact.form.name}
              <input
                value={form.name}
                autoComplete="name"
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder={data.contact.form.namePh}
              />
            </label>
            <label>
              {data.contact.form.email}
              <input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder={data.contact.form.emailPh}
              />
            </label>
            <label>
              {data.contact.form.kind}
              <select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })}>
                {data.contact.form.kinds.map((kind) => (
                  <option key={kind}>{kind}</option>
                ))}
              </select>
            </label>
            <label>
              {data.contact.form.budget}
              <select value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })}>
                {data.contact.form.budgets.map((budget) => (
                  <option key={budget}>{budget}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              {data.contact.form.message}
              <textarea
                rows={5}
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
                placeholder={data.contact.form.messagePh}
              />
            </label>
            <div className="wide form-foot">
              <button type="submit" disabled={sending}>
                {sending ? data.contact.form.sending : data.contact.form.submit}
              </button>
              <p role="status">{note || data.contact.form.hint}</p>
            </div>
          </form>
        </div>
        <footer className="colophon">
          <p>{data.footer.blurb}</p>
          <a href="https://github.com/kingenchiato" target="_blank" rel="noreferrer">
            github.com/kingenchiato
          </a>
          <p>{data.footer.rights}</p>
        </footer>
      </section>
    </main>
  );
}
