import React, { useEffect, useRef } from "react";

function GoldCursor() {
  const ref = useRef(null);
  useEffect(() => {
    if (
      window.matchMedia("(pointer:coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const el = ref.current;
    if (!el) return;
    let x = window.innerWidth / 2,
      y = window.innerHeight / 2,
      tx = x,
      ty = y,
      raf;
    const move = (e) => {
      tx = e.clientX;
      ty = e.clientY;
    };
    const over = (e) => {
      if (e.target.closest("a,button,.product-card,.category-card"))
        el.classList.add("big");
    };
    const out = (e) => {
      if (e.target.closest("a,button,.product-card,.category-card"))
        el.classList.remove("big");
    };
    const loop = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.left = x + "px";
      el.style.top = y + "px";
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", move);
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseout", out);
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", move);
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
    };
  }, []);
  return (
    <div className="gold-cursor" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <defs>
          <linearGradient id="dg" x1="0" x2="1">
            <stop offset="0" stopColor="#fff7da" />
            <stop offset=".18" stopColor="#f4dd9d" />
            <stop offset=".48" stopColor="#caa053" />
            <stop offset=".72" stopColor="#fff2cc" />
            <stop offset="1" stopColor="#a8741d" />
          </linearGradient>
          <linearGradient id="dg2" x1="0" x2="1">
            <stop offset="0" stopColor="#fffdf3" />
            <stop offset="1" stopColor="#e4c778" />
          </linearGradient>
        </defs>
        <path
          d="M14 24 L25 12 H39 L50 24 L32 51 Z"
          fill="url(#dg)"
          stroke="#9e6b1f"
          strokeWidth="2.2"
        />
        <path
          d="M25 12 L32 24 L39 12"
          fill="none"
          stroke="#fff9ea"
          strokeWidth="2"
          opacity=".95"
        />
        <path
          d="M14 24 H50"
          fill="none"
          stroke="#fff7de"
          strokeWidth="2"
          opacity=".9"
        />
        <path
          d="M14 24 L32 51 L50 24"
          fill="none"
          stroke="#f4ddaa"
          strokeWidth="2"
          opacity=".9"
        />
        <path
          d="M25 12 L14 24 L32 24 L50 24 L39 12"
          fill="none"
          stroke="#fffefa"
          strokeWidth="1.4"
          opacity=".95"
        />
        <circle cx="43" cy="16" r="3.2" fill="url(#dg2)" opacity=".95" />
        <path
          d="M43 10.2 L44.2 14.8 L48.8 16 L44.2 17.2 L43 21.8 L41.8 17.2 L37.2 16 L41.8 14.8 Z"
          fill="#fff7de"
          opacity=".9"
        />
      </svg>
    </div>
  );
}

export default GoldCursor;
