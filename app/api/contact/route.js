import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TO = "kingenchiato@gmail.com";
const hits = new Map();

function clean(value, max) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 3) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (clean(body.company, 200)) {
    return NextResponse.json({ ok: true });
  }

  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || "unknown";
  if (limited(ip)) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 160);
  const project = clean(body.kind, 120);
  const scale = clean(body.budget, 120);
  const message = clean(body.message, 4000);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!name || !emailOk || message.length < 4) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const fields = new URLSearchParams({
    _domain: "araki-hideki-portfolio",
    _to: TO,
    _subject: `Portfolio inquiry from ${name}`,
    _replyto: email,
    _template: "table",
    name,
    email,
    Project: project,
    Scale: scale,
    message
  });

  try {
    const response = await fetch("https://api.formsubmit.cc/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      body: fields
    });
    const text = await response.text();
    let payload = {};
    try {
      payload = JSON.parse(text);
    } catch {
      payload = {};
    }
    const success =
      response.ok &&
      (payload.success === true || payload.success === "true" || /thank you/i.test(text));
    if (!success) {
      console.error("contact delivery failed", response.status, payload.error || payload.message || text.slice(0, 180));
      return NextResponse.json({ ok: false }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("contact delivery failed", error);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
