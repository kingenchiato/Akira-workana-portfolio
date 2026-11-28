"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PRIMARY = [
  { href: "/#profile", label: "About" },
  { href: "/projects", label: "Work" },
  { href: "/#skills", label: "Skills" },
  { href: "/#reviews", label: "Clients" },
  { href: "/#services", label: "Services" }
];

const MENU = [
  ...PRIMARY,
  { href: "/#journey", label: "Journey" },
  { href: "/#faq", label: "FAQ" },
  { href: "https://github.com/kingenchiato", label: "GitHub", external: true }
];

function BrandMark() {
  return (
    <Link href="/" className="brand-mark">
      <span className="monogram" aria-hidden="true">
        AH
      </span>
      <span>
        <span>Araki Hideki</span>
        <small>荒木 秀樹</small>
      </span>
    </Link>
  );
}

function MenuLink({ item, pathname, onNavigate }) {
  if (item.external) {
    return (
      <a role="menuitem" href={item.href} target="_blank" rel="noreferrer" onClick={onNavigate}>
        {item.label}
      </a>
    );
  }
  const current = item.href === "/projects" && pathname === "/projects";
  return (
    <Link role="menuitem" href={item.href} aria-current={current ? "page" : undefined} onClick={onNavigate}>
      {item.label}
    </Link>
  );
}

export default function Shell({ children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="field">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="topbar">
        <BrandMark />
        <nav className="nav-links" aria-label="Sections">
          {PRIMARY.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === "/projects" && pathname === "/projects" ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="top-actions">
          <a className="github-quiet" href="https://github.com/kingenchiato" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className="btn-solid" href="/#contact">
            Contact
          </a>
          <div className="corner-menu" ref={rootRef}>
            <button
              type="button"
              className={open ? "menu-trigger is-open" : "menu-trigger"}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              <i aria-hidden="true" />
              <i aria-hidden="true" />
              <i aria-hidden="true" />
            </button>
            <div id="site-menu" className={open ? "menu-panel is-open" : "menu-panel"} role="menu" aria-hidden={!open}>
              <p>Index</p>
              {MENU.map((item) => (
                <MenuLink key={item.href} item={item} pathname={pathname} onNavigate={() => setOpen(false)} />
              ))}
            </div>
          </div>
        </div>
      </header>
      <div id="content">{children}</div>
    </div>
  );
}
