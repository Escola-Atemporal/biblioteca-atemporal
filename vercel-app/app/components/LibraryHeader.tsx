"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { THEMATIC_LOGIN, THEMATIC_PATH } from "../../lib/learning-progress";
import BrandLogo from "./BrandLogo";

type Props = {
  publicPage?: boolean;
  current?: boolean;
  account?: boolean;
  children?: ReactNode;
};

export default function LibraryHeader({ publicPage, current, account, children }: Props) {
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = header.current;
    if (!element || !window.ResizeObserver) return;
    const root = document.documentElement;
    const index = element.closest("main")?.querySelector<HTMLElement>(".learning-nav");
    // A wrapped toolbar must leave room for reading and for the lesson index.
    const measure = () => {
      const height = Math.ceil(element.getBoundingClientRect().height);
      const indexHeight = index?.offsetHeight ?? 0;
      const pin = height <= window.innerHeight / 5 && height + indexHeight <= window.innerHeight / 3;
      element.toggleAttribute("data-pinned", pin);
      root.style.setProperty("--library-header-height", pin ? height + "px" : "0px");
      if (index) root.style.setProperty("--library-index-height", indexHeight + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (index) observer.observe(index);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--library-header-height");
      root.style.removeProperty("--library-index-height");
    };
  }, []);

  return (
    <header ref={header} className={"topbar library-header" + (account ? " login-atm-topbar" : "")}>
      <BrandLogo />
      <Link className="thematic-shortcut" href={publicPage ? THEMATIC_LOGIN : THEMATIC_PATH}
        aria-current={current ? "page" : undefined} prefetch={false}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5" />
        </svg>
        Trilhas temáticas
      </Link>
      {children}
    </header>
  );
}
