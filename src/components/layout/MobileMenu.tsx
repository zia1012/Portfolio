"use client";

import { useEffect, useRef, useState } from "react";
import { getLenis } from "@/lib/lenis";
import { uiText } from "@/lib/ui-text";
import { HomeLink } from "./HomeLink";

type MobileMenuProps = {
  links: { label: string; href: string }[];
  /** Label of the first item, a link to the top of the home page. */
  homeLabel: string;
};

const linkClass = "flex min-h-12 items-center rounded-md px-2 text-lg text-text hover:text-accent";

export function MobileMenu({ links, homeLabel }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const panelId = "mobile-menu";
  /** Undoes the scroll lock; set while the menu is open. */
  const unlockRef = useRef<(() => void) | null>(null);

  /** Lock page scroll behind the panel (Lenis, when the 3D scene runs, plus native scroll). */
  function lockScroll() {
    if (unlockRef.current) return;
    const lenis = getLenis();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    lenis?.stop();
    root.style.overflow = "hidden";
    unlockRef.current = () => {
      root.style.overflow = previousOverflow;
      lenis?.start();
    };
  }

  function unlockScroll() {
    unlockRef.current?.();
    unlockRef.current = null;
  }

  // Unlocks synchronously, so a link's own scroll (Lenis anchors, HomeLink) in the same
  // click is not swallowed by a stopped Lenis.
  function close() {
    unlockScroll();
    setOpen(false);
  }

  function toggle() {
    if (open) {
      close();
    } else {
      lockScroll();
      setOpen(true);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    }
    // A tap outside the menu (button + panel) closes it.
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    // Widening to md hides this menu (md:hidden), so close it rather than leave it open.
    const desktop = window.matchMedia("(min-width: 768px)");
    function onBreakpoint(event: MediaQueryListEvent) {
      if (event.matches) close();
    }

    // Move focus into the panel so keyboard and screen-reader users land on the links.
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
    // close only calls setOpen and the unlock ref, so it is stable enough to omit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Never leave the page locked if the menu unmounts while open.
  useEffect(() => unlockScroll, []);

  return (
    <div ref={rootRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? uiText.menuClose : uiText.menuOpen}
        onClick={toggle}
        className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-surface hover:text-accent"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <nav
        ref={panelRef}
        id={panelId}
        aria-label={uiText.mainNavLabel}
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-b border-border bg-background px-4 pb-4 shadow-lg"
      >
        <ul className="flex flex-col">
          <li>
            <HomeLink className={linkClass} onNavigate={close}>
              {homeLabel}
            </HomeLink>
          </li>
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} onClick={close} className={linkClass}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
