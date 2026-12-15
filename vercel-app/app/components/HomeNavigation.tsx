"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { THEMATIC_LOGIN } from "../../lib/learning-progress";

export default function HomeNavigation() {
  const [enhanced, setEnhanced] = useState(false);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => setEnhanced(true), []);

  return <nav className="home-navigation" aria-label="Navegação principal" data-enhanced={enhanced}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (open && event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }}>
    <button className="home-menu-trigger" ref={trigger} type="button" aria-expanded={open}
      aria-controls="home-navigation-links" onClick={() => setOpen(!open)}>Menu <span aria-hidden="true">{open ? "−" : "+"}</span></button>
    <div id="home-navigation-links" data-open={open} onClick={() => setOpen(false)}>
      <Link href={THEMATIC_LOGIN} prefetch={false}>Trilhas temáticas</Link>
      <Link href="#trilhas">Jornadas</Link>
      <Link href="#fontes">Referências</Link>
      <Link href="/arquivos">Arquivos</Link>
      <a href="https://escolaatemporal.com.br/" target="_blank" rel="noopener noreferrer">A Escola ↗</a>
    </div>
    <Link href="/entrar" className="nav-login">Entrar</Link>
  </nav>;
}
