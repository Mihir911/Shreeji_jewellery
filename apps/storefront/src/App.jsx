import React, { useEffect, useRef, useState } from "react";
import {
  enquiryLink,
  productEnquiryLink,
  whatsappLink,
} from "./utils/enquiry.js";
import { loadSelections, saveSelections } from "./utils/storage.js";
export function selectProducts(products, params) {
  const q = (params.get("q") || "").toLowerCase();
  return products
    .filter(
      (p) =>
        [p.name, p.description, p.sku].join(" ").toLowerCase().includes(q) &&
        (!params.get("category") || p.category === params.get("category")) &&
        (!params.get("collection") ||
          p.collections.includes(params.get("collection"))) &&
        (!params.get("material") || p.material === params.get("material")),
    )
    .sort((a, b) => {
      switch (params.get("sort")) {
        case "new":
          return b.createdAt.localeCompare(a.createdAt);
        case "featured":
          return (
            (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
            a.name.localeCompare(b.name)
          );
        case "low":
        case "high":
          return a.price === null
            ? b.price === null
              ? 0
              : 1
            : b.price === null
              ? -1
              : (a.price - b.price) * (params.get("sort") === "high" ? -1 : 1);
        default:
          return a.name.localeCompare(b.name);
      }
    });
}
const price = (p) =>
  p.price === null
    ? "Price on enquiry"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(p.price);
function Hero({ banners }) {
  const [index, setIndex] = useState(0);
  const imgRef = useRef(null);
  useEffect(() => {
    if (
      banners.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % banners.length),
      6500,
    );
    return () => clearInterval(timer);
  }, [banners.length]);
  useEffect(() => {
    if (imgRef.current) imgRef.current.style.transform = "";
  }, [index]);
  useEffect(() => {
    if (
      window.matchMedia("(pointer:coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const move = (e) => {
      const el = imgRef.current;
      if (!el || window.innerWidth <= 900) return;
      const dx = (e.clientX / window.innerWidth - 0.5) * 10;
      const dy = (e.clientY / window.innerHeight - 0.5) * 10;
      el.style.transform = `scale(1.04) translate(${dx}px,${dy}px)`;
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  if (!banners.length)
    return (
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow light">AURELIA • JEWELLERY DISCOVERY</div>
          <h1>
            Made for now.
            <br />
            Kept for always.
          </h1>
          <p>Discover your next treasured piece.</p>
          <div className="hero-cta">
            <a className="btn cream" href="/shop/">
              Explore the catalogue
            </a>
            <a className="btn ghost" href="/contact/">
              Book an appointment
            </a>
          </div>
        </div>
        <div className="scroll-ring" aria-hidden="true" />
      </section>
    );
  const b = banners[index];
  return (
    <section className="hero">
      <Image
        key={b.id}
        image={b.image}
        eager
        className="hero-parallax"
        imgRef={imgRef}
      />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="eyebrow light">{b.eyebrow}</div>
        <h1>{b.title}</h1>
        <p>{b.subtitle}</p>
        <div className="hero-cta">
          <a className="btn cream" href={b.path}>
            {b.cta}
          </a>
          <a className="btn ghost" href="/contact/">
            Book an appointment
          </a>
        </div>
        <form className="hero-search" action="/shop/">
          <input
            aria-label="Search jewellery"
            name="q"
            placeholder="Search rings, earrings, necklaces..."
          />
          <button type="submit">Search</button>
        </form>
        {banners.length > 1 && (
          <div className="hero-dots" aria-label="Banner selection">
            {banners.map((x, i) => (
              <button
                key={x.id}
                aria-label={"Show banner " + (i + 1)}
                className={index === i ? "on" : ""}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="scroll-ring" aria-hidden="true" />
    </section>
  );
}
function Reviews({ reviews, demo }) {
  const [index, setIndex] = useState(0);
  const [perView, setPerView] = useState(3);
  useEffect(() => {
    const resize = () =>
      setPerView(
        window.innerWidth <= 650 ? 1 : window.innerWidth <= 1050 ? 2 : 3,
      );
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const max = Math.max(0, reviews.length - perView);
  useEffect(() => setIndex((i) => Math.min(i, max)), [max]);
  useEffect(() => {
    if (
      reviews.length <= perView ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setIndex((i) => (i >= max ? 0 : i + 1)),
      4800,
    );
    return () => clearInterval(timer);
  }, [max, perView, reviews.length]);
  if (!reviews.length) return null;
  return (
    <>
      <div className="review-track-wrap">
        <div
          className="review-track"
          style={{
            "--per": perView,
            transform: `translateX(calc(-${index} * ((100% + 18px) / var(--per))))`,
          }}
        >
          {reviews.map((r) => (
            <article className="review-card" key={r.id || r.name}>
              <div className="stars" aria-label="Five star rating">
                {"★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}
              </div>
              <p>“{r.text}”</p>
              <b>{r.name}</b>
              <small>
                {r.city}
                {demo ? " · Demo review" : ""}
              </small>
            </article>
          ))}
        </div>
      </div>
      <div className="review-controls">
        <button
          onClick={() => setIndex((i) => (i <= 0 ? max : i - 1))}
          aria-label="Previous review"
          type="button"
        >
          ←
        </button>
        <button
          onClick={() => setIndex((i) => (i >= max ? 0 : i + 1))}
          aria-label="Next review"
          type="button"
        >
          →
        </button>
      </div>
    </>
  );
}
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#f9f1de"/><stop offset="1" stop-color="#d3b178"/></linearGradient></defs><rect width="100%" height="100%" fill="#efe4d2"/><circle cx="450" cy="450" r="250" fill="url(#g)" opacity=".18"/><path d="M250 360 L380 220 H520 L650 360 L450 650 Z" fill="url(#g)" stroke="#b4873f" stroke-width="16"/><path d="M380 220 L450 360 L520 220 M250 360 L450 650 L650 360 M250 360 H650" fill="none" stroke="#fff7e9" stroke-width="12" stroke-linecap="round" opacity=".95"/><text x="50%" y="775" text-anchor="middle" font-family="Georgia" font-size="56" fill="#7c6340">Aurelia Fine Jewellery</text></svg>`,
  );
export function Image({ image, eager = false, className, imgRef }) {
  const responsive = (w) =>
    image.url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${w}/`);
  return image ? (
    <img
      ref={imgRef}
      className={className}
      src={responsive(800)}
      srcSet={[400, 800, 1200]
        .map((w) => responsive(w) + " " + w + "w")
        .join(", ")}
      sizes="(max-width:650px) 90vw, (max-width:1050px) 45vw, 25vw"
      alt={image.alt}
      width="800"
      height="1000"
      loading={eager ? "eager" : "lazy"}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.srcset = "";
        e.currentTarget.src = PLACEHOLDER_IMG;
      }}
    />
  ) : null;
}
function GoldCursor() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(pointer:coarse)").matches) return;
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
function Card({ p, categories, wishlist, wish }) {
  return (
    <article className="product-card reveal">
      <a className="product-image" href={"/products/" + p.slug + "/"}>
        <Image image={p.images[0]} />
        <span className="product-badge">
          {p.badge || p.demoBadge || (p.newArrival ? "New" : "Aurelia")}
        </span>
        <span className="quick">View product</span>
      </a>
      <div className="product-info">
        <small className="meta">
          {[
            categories.find((c) => c.id === p.category)?.name,
            p.material,
            p.purity,
          ]
            .filter(Boolean)
            .join(" • ")}
        </small>
        <h3>
          <a href={"/products/" + p.slug + "/"}>{p.name}</a>
        </h3>
        <p>
          {price(p)}
          {typeof p.oldPrice === "number" && p.oldPrice > (p.price ?? 0) && (
            <s className="old">{price({ ...p, price: p.oldPrice })}</s>
          )}
        </p>
        <button
          className="save-piece"
          aria-pressed={wishlist.includes(p.id)}
          onClick={() => wish(p)}
        >
          {wishlist.includes(p.id) ? "♥ Saved" : "♡ Save"}
        </button>
        <a className="add" href={"/products/" + p.slug + "/"}>
          Choose & enquire
        </a>
      </div>
    </article>
  );
}
function Grid({ list, categories, wishlist, wish }) {
  return list.length ? (
    <div className="product-grid">
      {list.map((p) => (
        <Card
          key={p.id}
          p={p}
          categories={categories}
          wishlist={wishlist}
          wish={wish}
        />
      ))}
    </div>
  ) : (
    <p className="empty">No pieces to show yet. Please check back soon.</p>
  );
}
export default function App({ catalog, path = "/", site = "", number = "" }) {
  const { products, categories, collections, homepage } = catalog;
  const [wishlist, setWishlist] = useState([]),
    [basket, setBasket] = useState([]),
    [notice, setNotice] = useState(""),
    [query, setQuery] = useState(""),
    [limit, setLimit] = useState(12),
    [variant, setVariant] = useState(""),
    [photo, setPhoto] = useState(0),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [searchText, setSearchText] = useState(""),
    [scrolled, setScrolled] = useState(false),
    [loading, setLoading] = useState(true),
    [ai, setAi] = useState(false),
    [aiInput, setAiInput] = useState(""),
    [aiLog, setAiLog] = useState([]);
  useEffect(() => {
    if (catalog.demo) {
      const meta = document.createElement("meta");
      meta.name = "robots";
      meta.content = "noindex, nofollow";
      document.head.appendChild(meta);
    }
    let store;
    try {
      store = window.localStorage;
    } catch {}
    const saved = loadSelections(store, products);
    setWishlist(saved.wishlist);
    setBasket(saved.basket);
    setNotice(saved.notice);
    const change = () => {
      setQuery(window.location.search);
      setLimit(12);
    };
    change();
    window.addEventListener("popstate", change);
    return () => window.removeEventListener("popstate", change);
  }, []);
  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(() => setLoading(false), reduce ? 0 : 900);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const close = (e) => {
      if (e.key !== "Escape") return;
      if (menu) {
        setMenu(false);
        document.querySelector(".mobile-trigger")?.focus();
      }
      setSearch(false);
      setAi(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const nodes = document.querySelectorAll(
      ".reveal:not(.seen),.reveal-left:not(.seen),.reveal-right:not(.seen)",
    );
    if (reduce) {
      nodes.forEach((n) => n.classList.add("seen"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("seen");
            obs.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    nodes.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i % 4, 3) * 0.07 + "s";
      obs.observe(el);
    });
    return () => obs.disconnect();
  }, [query, path, limit, catalog]);
  useEffect(() => {
    document.body.classList.toggle("lock", search || menu);
    return () => document.body.classList.remove("lock");
  }, [search, menu]);
  function persist(w, b) {
    setWishlist(w);
    setBasket(b);
    let storage;
    try {
      storage = window.localStorage;
    } catch {}
    setNotice(saveSelections(storage, w, b));
  }
  function wish(p) {
    try {
      persist(
        wishlist.includes(p.id)
          ? wishlist.filter((id) => id !== p.id)
          : [...wishlist, p.id],
        basket,
      );
    } catch {
      setNotice("Storage is unavailable.");
    }
  }
  function add(p) {
    if (p.variants.length && !variant)
      return setNotice("Choose a variant first.");
    const row = { id: p.id, variant: p.variants.length ? variant : null };
    if (!basket.some((x) => x.id === row.id && x.variant === row.variant))
      try {
        persist(wishlist, [...basket, row]);
        setNotice("Added to your enquiry basket.");
      } catch {
        setNotice("Could not save this selection.");
      }
  }
  function enquire(items) {
    if (catalog.demo) {
      const lines = items.map((x) => {
        const p = products.find((p) => p.id === x.id);
        if (p.variants.length && !x.variant) return "Choose a variant first.";
        return p.name + " · " + p.sku + (x.variant ? " · " + x.variant : "");
      });
      setNotice(
        "DEMO ENQUIRY PREVIEW — " +
          lines.join(" / ") +
          ". No message was sent. Add the real business number for live enquiries.",
      );
      return;
    }
    try {
      const url = enquiryLink(items, products, number, site);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setNotice(e.message);
    }
  }
  function enquireProduct(p) {
    if (p.variants.length && !variant)
      return setNotice("Choose a variant first.");
    const direct = productEnquiryLink(
      p,
      number,
      site,
      p.variants.find((v) => v.id === variant)?.label,
    );
    if (direct) {
      window.open(direct, "_blank", "noopener,noreferrer");
      return;
    }
    enquire([{ id: p.id, variant: variant || null }]);
  }
  function askAI(e) {
    e.preventDefault();
    const raw = aiInput.trim();
    if (!raw) return;
    const q = raw.toLowerCase();
    let rec = [];
    const budget = q.match(/(?:under|below|budget|less than)\s*₹?\s*([\d,]+)/i);
    if (budget) {
      const limit = Number(budget[1].replace(/,/g, ""));
      rec = products
        .filter((p) => typeof p.price === "number" && p.price <= limit)
        .sort((a, b) => b.price - a.price);
    }
    if (!rec.length) {
      const term = [
        "ring",
        "earring",
        "necklace",
        "bracelet",
        "pendant",
        "bangle",
        "mangalsutra",
      ].find((t) => q.includes(t));
      if (term)
        rec = products.filter((p) =>
          (
            categories.find((c) => c.id === p.category)?.name ||
            p.category ||
            ""
          )
            .toLowerCase()
            .includes(term),
        );
    }
    if (!rec.length && /gift|birthday|anniversary|wedding/.test(q))
      rec = [...products].sort(
        (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
      );
    if (!rec.length) rec = products.slice(0, 3);
    const answer = rec.length
      ? "I recommend " +
        rec
          .slice(0, 3)
          .map((p) => p.name + " (" + price(p) + ")")
          .join(", ") +
        "."
      : "The catalogue is being prepared. Please ask us on WhatsApp for current designs.";
    setAiLog((log) => [...log, { q: raw, a: answer }]);
    setAiInput("");
  }
  const product = path.startsWith("/products/")
    ? products.find((p) => path === "/products/" + p.slug + "/")
    : null;
  const waHref =
    (product &&
      productEnquiryLink(
        product,
        number,
        site,
        product.variants.find((v) => v.id === variant)?.label,
      )) ||
    whatsappLink(number, "Hi Aurelia, I need help choosing jewellery.") ||
    "/contact/";
  const category = categories.find(
    (c) => path === "/categories/" + c.slug + "/",
  );
  const collection = collections.find(
    (c) => path === "/collections/" + c.slug + "/",
  );
  let content;
  if (path === "/")
    content = (
      <>
        <Hero banners={homepage.banners} />
        {categories.length > 0 && (
          <section className="section">
            <div className="section-title reveal">
              <div className="eyebrow">Shop by categories</div>
              <h2>Find your perfect sparkle.</h2>
              <p>
                Explore contemporary fine-jewellery silhouettes across every
                category.
              </p>
            </div>
            <div className="category-grid">
              {categories.map((c) => (
                <a
                  className="category-card reveal"
                  key={c.id}
                  href={"/categories/" + c.slug + "/"}
                >
                  <figure>
                    <Image image={c.image} />
                  </figure>
                  <div>
                    <h3>{c.name}</h3>
                    <span>Explore →</span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}
        {products.some((p) => p.newArrival) && (
          <section className="section alt">
            <div className="section-head reveal">
              <div>
                <div className="eyebrow">Latest introductions</div>
                <h2>New light, new icons.</h2>
              </div>
              <a className="text-link" href="/shop/?sort=new">
                View all new arrivals →
              </a>
            </div>
            <Grid
              list={products.filter((p) => p.newArrival).slice(0, 8)}
              categories={categories}
              wishlist={wishlist}
              wish={wish}
            />
          </section>
        )}
        <section className="editorial">
          {homepage.editorial.image && (
            <div className="editorial-img reveal-left">
              <Image image={homepage.editorial.image} className="reveal-left" />
            </div>
          )}
          <div className="editorial-copy reveal-right">
            <div className="eyebrow light">Our collections</div>
            <h2>{homepage.editorial.title}</h2>
            <p>{homepage.editorial.description}</p>
            <a className="btn cream" href="/collections/">
              Explore collections
            </a>
          </div>
        </section>
        {products.some((p) => p.featured) && (
          <section className="section">
            <div className="section-head reveal">
              <div>
                <div className="eyebrow">Featured designs</div>
                <h2>Chosen for your story.</h2>
              </div>
            </div>
            <Grid
              list={products.filter((p) => p.featured).slice(0, 8)}
              categories={categories}
              wishlist={wishlist}
              wish={wish}
            />
          </section>
        )}
        {products.some((p) => p.trending) && (
          <section className="section alt">
            <div className="section-head reveal">
              <div>
                <div className="eyebrow">The trending edit</div>
                <h2>In the spotlight.</h2>
              </div>
              <a className="text-link" href="/shop/">
                Discover all pieces →
              </a>
            </div>
            <Grid
              list={products.filter((p) => p.trending).slice(0, 4)}
              categories={categories}
              wishlist={wishlist}
              wish={wish}
            />
          </section>
        )}
        <section className="section alt">
          <div className="section-title reveal">
            <div className="eyebrow">The Aurelia experience</div>
            <h2>A little help, beautifully done.</h2>
          </div>
          <div className="promise-grid reveal">
            {[
              ["◇", "Discover designs"],
              ["♡", "Save favourites"],
              ["↗", "Share a piece"],
              ["✧", "Choose your style"],
              ["∞", "Curated collections"],
              ["→", "Enquire on WhatsApp"],
            ].map(([icon, title]) => (
              <div key={title}>
                <b>{icon}</b>
                <span>{title}</span>
              </div>
            ))}
          </div>
        </section>
        {catalog.demo && (
          <>
            <section className="section">
              <div className="section-title reveal">
                <div className="eyebrow">Extraordinary gifts</div>
                <h2>For every beautiful beginning.</h2>
              </div>
              <div className="gift-grid">
                {[
                  "Birthday",
                  "Anniversary",
                  "Milestone",
                  "Wedding",
                  "New Beginnings",
                ].map((name, i) => (
                  <a
                    key={name}
                    className="gift-card reveal"
                    href="/collections/"
                    style={{
                      backgroundImage: "url(" + products[i].images[0].url + ")",
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  >
                    <span>{name}</span>
                  </a>
                ))}
              </div>
            </section>
          </>
        )}
        {homepage.reviews?.length > 0 && (
          <section className="reviews">
            <div className="section-title reveal">
              <div className="eyebrow light">
                {catalog.demo
                  ? "Sample testimonials · demo only"
                  : "Customer notes"}
              </div>
              <h2>People love the experience.</h2>
              {catalog.demo && (
                <p>
                  Original layout preview. These are example reviews, not
                  verified customer testimonials.
                </p>
              )}
            </div>
            <Reviews reviews={homepage.reviews} demo={catalog.demo} />
          </section>
        )}
        {collections.length > 0 && (
          <section className="section">
            <div className="section-title reveal">
              <div className="eyebrow">Signature edits</div>
              <h2>Stories to discover.</h2>
            </div>
            <div className="mosaic">
              {collections.slice(0, 5).map((c) => (
                <a
                  className="reveal"
                  key={c.id}
                  href={"/collections/" + c.slug + "/"}
                >
                  <Image image={c.image} />
                  <span>{c.name}</span>
                </a>
              ))}
            </div>
          </section>
        )}
      </>
    );
  else if (product)
    content = (
      <section className="section">
        <nav aria-label="Breadcrumb">
          <a href="/shop/">Jewellery</a> /{" "}
          <a
            href={
              "/categories/" +
              categories.find((c) => c.id === product.category).slug +
              "/"
            }
          >
            {categories.find((c) => c.id === product.category).name}
          </a>{" "}
          / {product.name}
        </nav>
        <div className="detail">
          <div>
            <Image image={product.images[photo] || product.images[0]} eager />
            <div className="thumbnails">
              {product.images.map((i, index) => (
                <button
                  key={i.url + index}
                  aria-label={"View image " + (index + 1)}
                  aria-pressed={photo === index}
                  onClick={() => setPhoto(index)}
                >
                  <Image image={i} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <small>{product.sku}</small>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <p>{price(product)}</p>
            <dl>
              {["material", "plating", "purity"]
                .filter((k) => product[k])
                .map((k) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{product[k]}</dd>
                  </React.Fragment>
                ))}
              {product.gemstones.length > 0 && (
                <>
                  <dt>Gemstones</dt>
                  <dd>{product.gemstones.join(", ")}</dd>
                </>
              )}
            </dl>
            {product.variants.length > 0 && (
              <label>
                Choose a variant
                <select
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                >
                  <option value="">Select an option</option>
                  {product.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="actions">
              <button onClick={() => wish(product)}>♡ Save piece</button>
              <button onClick={() => add(product)}>Add to enquiry</button>
              <button className="btn" onClick={() => enquireProduct(product)}>
                Enquire on WhatsApp
              </button>
              <button
                onClick={async () => {
                  const url = new URL(path, site || window.location.origin)
                    .href;
                  try {
                    if (navigator.share)
                      await navigator.share({ title: product.name, url });
                    else await navigator.clipboard.writeText(url);
                    setNotice("Product link ready to share: " + url);
                  } catch {
                    setNotice("Copy this link: " + url);
                  }
                }}
              >
                Share / copy link
              </button>
            </div>
          </div>
        </div>
        <h2>You may also like.</h2>
        <Grid
          list={products
            .filter(
              (p) => p.id !== product.id && p.category === product.category,
            )
            .slice(0, 4)}
          categories={categories}
          wishlist={wishlist}
          wish={wish}
        />
      </section>
    );
  else if (path === "/shop/" || category || collection) {
    const params = new URLSearchParams(query);
    if (category) params.set("category", category.id);
    if (collection) params.set("collection", collection.id);
    const list = selectProducts(products, params);
    const setParam = (key, value) => {
      const next = new URLSearchParams(query);
      if (value) next.set(key, value);
      else next.delete(key);
      const search = next.toString();
      window.history.pushState({}, "", path + (search ? "?" + search : ""));
      setQuery(search ? "?" + search : "");
      setLimit(12);
    };
    content = (
      <>
        <section className="pagehero reveal">
          <div className="eyebrow">
            {category
              ? "Category"
              : collection
                ? "Collection"
                : "Fine jewellery"}
          </div>
          <h1>{category?.name || collection?.name || "Shop."}</h1>
          <p>
            {category?.description ||
              collection?.description ||
              "Browse the complete catalogue with category filters, sorting and enquiry selections."}
          </p>
        </section>
        <section className="section">
          <div className="shop-tools">
            <div className="filters" aria-label="Filter by category">
              {[{ id: "", name: "All" }, ...categories].map((c) => (
                <button
                  key={c.id || "all"}
                  type="button"
                  className={
                    "filter" +
                    ((params.get("category") || "") === c.id ? " on" : "")
                  }
                  aria-pressed={(params.get("category") || "") === c.id}
                  onClick={() => setParam("category", c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <form
            key={query}
            className="tools"
            onSubmit={(e) => {
              e.preventDefault();
              const p = new URLSearchParams(new FormData(e.currentTarget));
              const search = p.toString();
              window.history.pushState(
                {},
                "",
                path + (search ? "?" + search : ""),
              );
              setQuery(search ? "?" + search : "");
              setLimit(12);
            }}
          >
            <label>
              Search
              <input
                name="q"
                defaultValue={params.get("q") || ""}
                placeholder="Name or product code"
              />
            </label>
            {params.get("category") && (
              <input
                type="hidden"
                name="category"
                value={params.get("category")}
              />
            )}
            {[
              ["collection", collections],
              [
                "material",
                [
                  ...new Set(products.map((p) => p.material).filter(Boolean)),
                ].map((n) => ({ id: n, name: n })),
              ],
            ]
              .filter(([, options]) => options.length)
              .map(([key, options]) => (
                <label key={key}>
                  {key}
                  <select name={key} defaultValue={params.get(key) || ""}>
                    <option value="">All</option>
                    {options.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            <label>
              Sort
              <select
                name="sort"
                defaultValue={params.get("sort") || "featured"}
              >
                <option value="featured">Featured</option>
                <option value="name">Name A–Z</option>
                <option value="new">Newest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
            <button type="submit">Apply</button>
          </form>
          <p aria-live="polite">{list.length} pieces</p>
          <Grid
            list={list.slice(0, limit)}
            categories={categories}
            wishlist={wishlist}
            wish={wish}
          />
          {limit < list.length && (
            <button
              className="btn"
              style={{ marginTop: 28 }}
              onClick={() => setLimit(limit + 12)}
            >
              Discover more
            </button>
          )}
        </section>
      </>
    );
  } else if (path === "/collections/")
    content = (
      <>
        <section className="pagehero reveal">
          <div className="eyebrow">Signature edits</div>
          <h1>Collections.</h1>
          <p>
            Curated stories built around proposals, gifting, celebrations and
            effortless everyday jewellery.
          </p>
        </section>
        <section className="section">
          {collections.length ? (
            <div className="mosaic">
              {collections.map((c) => (
                <a
                  className="reveal"
                  key={c.id}
                  href={"/collections/" + c.slug + "/"}
                >
                  <Image image={c.image} />
                  <span>{c.name}</span>
                </a>
              ))}
            </div>
          ) : (
            <p>Our collections are being prepared.</p>
          )}
        </section>
        {products.length > 0 && (
          <section className="section alt">
            <div className="section-head reveal">
              <div>
                <div className="eyebrow">The full edit</div>
                <h2>Discover every piece.</h2>
              </div>
              <a className="text-link" href="/shop/">
                Shop all →
              </a>
            </div>
            <Grid
              list={products.slice(0, 8)}
              categories={categories}
              wishlist={wishlist}
              wish={wish}
            />
          </section>
        )}
      </>
    );
  else if (path === "/wishlist/")
    content = (
      <section className="section">
        <h1>Your favourites.</h1>
        <Grid
          list={products.filter((p) => wishlist.includes(p.id))}
          categories={categories}
          wishlist={wishlist}
          wish={wish}
        />
      </section>
    );
  else if (path === "/enquiry/")
    content = (
      <section className="section">
        <h1>A little closer.</h1>
        <p>
          Your enquiry basket. The owner will confirm prices and purchasing
          details on WhatsApp.
        </p>
        {basket.map((x, i) => {
          const p = products.find((p) => p.id === x.id);
          return (
            p && (
              <article className="basket-row" key={x.id + ":" + x.variant}>
                <a className="basket-image" href={"/products/" + p.slug + "/"}>
                  <Image image={p.images[0]} />
                </a>
                <a href={"/products/" + p.slug + "/"}>{p.name}</a>
                {p.variants.length > 0 && (
                  <label>
                    Variant for {p.name}
                    <select
                      value={x.variant || ""}
                      onChange={(e) => {
                        const next = basket.map((item, j) =>
                          j === i ? { ...item, variant: e.target.value } : item,
                        );
                        if (
                          new Set(
                            next.map((item) => item.id + ":" + item.variant),
                          ).size !== next.length
                        )
                          return setNotice(
                            "That variant is already in your basket.",
                          );
                        persist(wishlist, next);
                      }}
                    >
                      {p.variants.map((v) => (
                        <option value={v.id} key={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  onClick={() => {
                    try {
                      persist(
                        wishlist,
                        basket.filter((_, j) => i !== j),
                      );
                    } catch {
                      setNotice("Storage unavailable.");
                    }
                  }}
                >
                  Remove
                </button>
              </article>
            )
          );
        })}
        {basket.length ? (
          <button className="btn" onClick={() => enquire(basket)}>
            Send combined WhatsApp enquiry
          </button>
        ) : (
          <p>Your enquiry basket is empty.</p>
        )}
      </section>
    );
  else if (path === "/about/")
    content = (
      <>
        <section className="pagehero reveal">
          <div className="eyebrow">Our story</div>
          <h1>Made to be remembered.</h1>
        </section>
        <section className="section">
          <div className="about-grid">
            <Image image={homepage.editorial.image} className="reveal-left" />
            <div className="about-copy reveal-right">
              <div className="eyebrow">A modern jewellery house</div>
              <h2>Precision, warmth and everyday elegance.</h2>
              <p>
                Aurelia brings together contemporary silhouettes, thoughtful
                detailing and a considered jewellery discovery experience.
              </p>
              <p>{homepage.editorial.description}</p>
              <a className="btn" href="/shop/">
                Discover jewellery
              </a>
              <div className="numbers">
                <div className="number">
                  <b>01</b>
                  <span>Discover curated designs</span>
                </div>
                <div className="number">
                  <b>02</b>
                  <span>Save your favourites</span>
                </div>
                <div className="number">
                  <b>03</b>
                  <span>Enquire on WhatsApp</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  else if (path === "/contact/")
    content = (
      <>
        <section className="pagehero reveal">
          <div className="eyebrow">Private concierge</div>
          <h1>Talk to us.</h1>
          <p>
            Need help choosing a gift, engagement ring or complete look? Start
            here.
          </p>
        </section>
        <section className="section">
          <div className="contact-grid">
            <aside className="contact-card reveal-left">
              <div className="eyebrow light">WhatsApp support</div>
              <h2>A little help, beautifully done.</h2>
              <p>
                Discuss sizes, styles, current prices and purchasing details
                directly.
              </p>
              <a className="btn cream" href="/enquiry/">
                Review your enquiry
              </a>
            </aside>
            <form
              className="form reveal-right"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const message =
                  "Hello Aurelia! I would like help with " +
                  data.get("occasion") +
                  ".\n\n" +
                  data.get("message");
                if (catalog.demo)
                  return setNotice(
                    "DEMO MESSAGE PREVIEW — " + message + " (not sent)",
                  );
                if (!/^[1-9]\d{7,14}$/.test(number || ""))
                  return setNotice("WhatsApp contact is not configured yet.");
                window.open(
                  "https://wa.me/" +
                    number +
                    "?text=" +
                    encodeURIComponent(message),
                  "_blank",
                  "noopener,noreferrer",
                );
              }}
            >
              <label className="full">
                I am looking for
                <select name="occasion">
                  <option>Engagement Ring</option>
                  <option>Gift</option>
                  <option>Wedding Jewellery</option>
                  <option>Everyday Jewellery</option>
                </select>
              </label>
              <label className="full">
                How can we help?
                <textarea
                  name="message"
                  required
                  maxLength={2000}
                  placeholder="Tell us your occasion, style preference or questions"
                />
              </label>
              <p className="full">
                This message opens in WhatsApp. No personal information is
                stored on the website.
              </p>
              <button className="btn full" type="submit">
                Continue on WhatsApp
              </button>
            </form>
          </div>
        </section>
      </>
    );
  else
    content = (
      <section className="section">
        <h1>Piece not found.</h1>
        <p>This page may have moved or is no longer published.</p>
        <a className="btn" href="/shop/">
          Explore the catalogue
        </a>
      </section>
    );
  return (
    <>
      <GoldCursor />
      <div
        className={loading ? "loader" : "loader hide"}
        aria-hidden={!loading}
      >
        <div className="loader-inner">
          <div className="loader-logo">
            AUREL<i>IA</i>
          </div>
          <div className="loader-line" />
        </div>
      </div>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="announce">
        <div className="marquee">
          {[0, 1].map((i) => (
            <React.Fragment key={i}>
              <span>Aurelia fine jewellery</span>
              <span>Discover your next treasured piece</span>
              <span>Save your favourites</span>
              <span>WhatsApp styling enquiries</span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <header className={"header" + (scrolled ? " scrolled" : "")}>
        <nav className="nav" aria-label="Main">
          {[
            ["/", "Home"],
            ["/shop/", "Shop"],
            ["/collections/", "Collections"],
            ["/about/", "Our story"],
            ["/contact/", "Contact"],
          ].map(([href, label]) => {
            const active =
              href === "/"
                ? path === "/"
                : path.startsWith(href) ||
                  (href === "/shop/" && !!category) ||
                  (href === "/collections/" && !!collection);
            return (
              <a
                key={href}
                href={href}
                className={active ? "on" : ""}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </a>
            );
          })}
        </nav>
        <a className="logo" href="/">
          AUREL<i>IA</i>
        </a>
        <div className="header-actions">
          <button
            className="iconbtn"
            type="button"
            aria-label="Search jewellery"
            onClick={() => setSearch(true)}
          >
            ⌕
          </button>
          <a className="iconbtn" href="/wishlist/" aria-label="Wishlist">
            ♡ <span className="count">{wishlist.length}</span>
          </a>
          <a className="iconbtn" href="/enquiry/" aria-label="Enquiry basket">
            ♧<span className="count">{basket.length}</span>
          </a>
          <button
            className="iconbtn mobile-trigger"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            Menu
          </button>
        </div>
      </header>
      <div
        className={"screen" + (menu ? " on" : "")}
        onClick={() => setMenu(false)}
        aria-hidden="true"
      />
      <aside
        className={"mobile-menu" + (menu ? " on" : "")}
        aria-label="Mobile menu"
        aria-hidden={!menu}
      >
        <div className="mobile-menu-head">
          <a className="logo" href="/" onClick={() => setMenu(false)}>
            AUREL<i>IA</i>
          </a>
          <button
            className="iconbtn"
            type="button"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            ×
          </button>
        </div>
        <button
          className="mobile-link"
          type="button"
          onClick={() => {
            setMenu(false);
            setSearch(true);
          }}
        >
          Search
        </button>
        {[
          ["/", "Home"],
          ["/shop/", "Shop"],
          ["/collections/", "Collections"],
          ["/about/", "Our story"],
          ["/contact/", "Contact"],
          ["/wishlist/", "Favourites"],
          ["/enquiry/", "Enquiry basket"],
        ].map(([href, label]) => (
          <a key={href} href={href} onClick={() => setMenu(false)}>
            {label}
          </a>
        ))}
      </aside>
      {search && (
        <div
          className="search-modal on"
          role="dialog"
          aria-modal="true"
          aria-label="Search jewellery"
        >
          <div className="search-card">
            <div className="search-top">
              <h3>Find your piece.</h3>
              <button
                className="iconbtn"
                type="button"
                aria-label="Close search"
                onClick={() => setSearch(false)}
              >
                ×
              </button>
            </div>
            <div className="searchbar">
              <input
                autoFocus
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Rings, earrings, necklaces, product code..."
                aria-label="Search products"
              />
              <a className="btn" href="/shop/" onClick={() => setSearch(false)}>
                Browse all
              </a>
            </div>
            {searchText.trim() ? (
              <div className="search-results">
                {products
                  .filter((p) =>
                    (p.name + " " + p.sku + " " + (p.material || ""))
                      .toLowerCase()
                      .includes(searchText.trim().toLowerCase()),
                  )
                  .slice(0, 6)
                  .map((p) => (
                    <a
                      className="search-result"
                      key={p.id}
                      href={"/products/" + p.slug + "/"}
                      onClick={() => setSearch(false)}
                    >
                      <Image image={p.images[0]} />
                      <div>
                        <h4>{p.name}</h4>
                        <small>{p.sku}</small>
                      </div>
                    </a>
                  ))}
                {!products.some((p) =>
                  (p.name + " " + p.sku + " " + (p.material || ""))
                    .toLowerCase()
                    .includes(searchText.trim().toLowerCase()),
                ) && <p className="search-empty">No matching pieces yet.</p>}
              </div>
            ) : (
              <p className="search-empty">
                Start typing to search the demo catalogue by name, material or
                product code.
              </p>
            )}
          </div>
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
      <main id="main">{content}</main>
      <footer className="footer">
        <div className="footer-grid">
          <div>
            <a className="logo" href="/">
              AUREL<i>IA</i>
            </a>
            <p>Jewellery to discover. Details to discuss.</p>
          </div>
          <div>
            <h3>Discover</h3>
            <a href="/shop/">All jewellery</a>
            <a href="/collections/">Collections</a>
          </div>
          <div>
            <h3>Your selection</h3>
            <a href="/wishlist/">Favourites</a>
            <a href="/enquiry/">Enquiry basket</a>
          </div>
          <div>
            <h3>Let’s talk</h3>
            <a href="/contact/">Contact</a>
            <a href={waHref} className="footer-talk">
              WhatsApp
            </a>
            <button
              type="button"
              className="footer-talk"
              onClick={() => setAi(!ai)}
            >
              AI Stylist
            </button>
            <p>Purchasing enquiries through WhatsApp.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Aurelia Fine Jewellery</span>
          <span>Discover · Save · Enquire</span>
        </div>
      </footer>
      <a
        className="wa-fab"
        href={waHref}
        target={waHref.startsWith("https:") ? "_blank" : undefined}
        rel={waHref.startsWith("https:") ? "noopener noreferrer" : undefined}
      >
        <span className="fab-icon">💬</span>
        <span>WhatsApp</span>
      </a>
      <button
        className="ai-fab"
        type="button"
        aria-expanded={ai}
        onClick={() => setAi(!ai)}
      >
        <span className="fab-icon">✦</span>
        <span>AI Stylist</span>
      </button>
      {ai && (
        <div
          className="ai-box on"
          role="dialog"
          aria-label="Aurelia AI Stylist"
        >
          <div className="ai-head">
            <b>Aurelia AI Stylist</b>
            <button
              className="iconbtn"
              type="button"
              aria-label="Close AI stylist"
              onClick={() => setAi(false)}
            >
              ×
            </button>
          </div>
          <div className="ai-log">
            <p>
              <b>AI:</b> Tell me your budget, jewellery type or occasion and
              I’ll shortlist products.
            </p>
            {aiLog.map((m, i) => (
              <React.Fragment key={i}>
                <p>
                  <b>You:</b> {m.q}
                </p>
                <p>
                  <b>AI:</b> {m.a}
                </p>
              </React.Fragment>
            ))}
          </div>
          <form className="ai-input" onSubmit={askAI}>
            <input
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Try: ring under 60000"
              aria-label="Message the AI stylist"
            />
            <button type="submit" aria-label="Ask AI stylist">
              →
            </button>
          </form>
        </div>
      )}
    </>
  );
}
