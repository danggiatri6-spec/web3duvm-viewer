import { useEffect, useMemo, useRef, useState } from "react";
import { WorldCanvas } from "./engine/WorldCanvas";
import type { WorldSummary } from "./types";

type SpaceCard = Pick<WorldSummary, "id" | "title" | "description" | "visibility" | "status"> & { category: string };
type WorldDetail = WorldSummary & { createdAt?: string };

const demoSpaces: SpaceCard[] = [
  { id: "demo-creator-plaza", title: "Creator Plaza", category: "Community", status: "draft", visibility: "public", description: "A shared meeting place for the WORLD community." },
  { id: "demo-digital-atelier", title: "Digital Atelier", category: "Showcase", status: "draft", visibility: "public", description: "A studio for original digital experiences." },
  { id: "demo-world-gallery", title: "World Gallery", category: "Discovery", status: "draft", visibility: "public", description: "A curated collection of creator-built spaces." },
];

const creators = [
  { name: "Studio North", handle: "@studionorth", focus: "Spatial design", initials: "SN" },
  { name: "Forma Lab", handle: "@formalab", focus: "3D experiences", initials: "FL" },
  { name: "Mira Works", handle: "@miraworks", focus: "Digital art", initials: "MW" },
];

const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;

export default function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [spaces, setSpaces] = useState<SpaceCard[]>(demoSpaces);
  const [apiState, setApiState] = useState<"demo" | "loading" | "connected" | "error">(apiBase ? "loading" : "demo");
  const [selectedSpace, setSelectedSpace] = useState<SpaceCard | null>(null);
  const [worldDetail, setWorldDetail] = useState<WorldDetail | null>(null);
  const [detailState, setDetailState] = useState<"idle" | "loading" | "loaded" | "error">("idle");
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [enteredPreview, setEnteredPreview] = useState(false);
  const immersiveDialogRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!apiBase) return;
    const controller = new AbortController();
    fetch(`${apiBase.replace(/\/$/, "")}/api/v1/worlds?visibility=public`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`World API returned ${response.status}`);
        return response.json() as Promise<{ data: WorldSummary[] }>;
      })
      .then((payload) => {
        setSpaces(payload.data.map((world) => ({
          id: world.id,
          title: world.title,
          description: world.description,
          visibility: world.visibility,
          status: world.status,
          category: "Community",
        })));
        setApiState("connected");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setApiState("error");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!enteredPreview) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    immersiveDialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setEnteredPreview(false); };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [enteredPreview]);

  useEffect(() => {
    if (!selectedSpace || !apiBase || selectedSpace.id.startsWith("demo-")) {
      setWorldDetail(null);
      setDetailState("idle");
      return;
    }
    const controller = new AbortController();
    setDetailState("loading");
    fetch(`${apiBase.replace(/\/$/, "")}/api/v1/worlds/${encodeURIComponent(selectedSpace.id)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`World detail returned ${response.status}`);
        return response.json() as Promise<WorldDetail>;
      })
      .then((detail) => {
        setWorldDetail(detail);
        setDetailState("loaded");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setDetailState("error");
      });
    return () => controller.abort();
  }, [selectedSpace]);

  const filteredSpaces = useMemo(() => spaces.filter((space) => {
    const matchesQuery = `${space.title} ${space.description ?? ""}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All" || space.category === category);
  }), [spaces, query, category]);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="WORLD home">WORLD<span>.</span></a>
        <nav aria-label="Main navigation"><a href="#discover">Discover</a><a href="#creators">Creators</a><a href="#about">About</a></nav>
        <a className="connect" href="/creator">Creator access</a>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">A universe built by creators</p>
          <h1>Step into<br /><em>new worlds.</em></h1>
          <p className="intro">Discover immersive 3D spaces, meet their creators, and explore a universe that grows with its community.</p>
          <a className="primary" href="#discover">Explore WORLD <span>↗</span></a>
        </div>
        <div className="scene-frame" aria-label="Interactive 3D preview">
          <WorldCanvas />
          <div className="scene-label"><span className="live-dot" /> 3D PREVIEW <small>WORLD / 001</small></div>
        </div>
      </section>
      <section className="discover" id="discover" aria-busy={apiState === "loading"}>
        <div className="section-heading">
          <div><p className="eyebrow">THE UNIVERSE</p><h2>Places to explore</h2></div>
          <span className="muted">{apiState === "connected" ? "Live world catalogue" : apiState === "loading" ? "Connecting to WORLD API…" : apiState === "error" ? "API unavailable" : "Preview catalogue"}</span>
        </div>
        <div className="discovery-tools">
          <label className="search-label" htmlFor="space-search">Search spaces</label>
          <input id="space-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or description" />
          <div className="filters" aria-label="Filter by category">
            {["All", "Community", "Showcase", "Discovery"].map((item) => <button type="button" key={item} className={category === item ? "filter active" : "filter"} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}
          </div>
        </div>
        {apiState === "error" && <p className="api-notice" role="status">Could not load live worlds. Check VITE_API_BASE_URL and the API service.</p>}
        <p className="muted" role="status">{filteredSpaces.length} {filteredSpaces.length === 1 ? "world" : "worlds"} shown</p>
        <div className="space-grid" aria-live="polite">
          {filteredSpaces.map((space, index) => (
            <button className="space-card space-card-button" type="button" key={space.id} onClick={() => setSelectedSpace(space)} aria-label={`View ${space.title}`}>
              <div className={`card-art art-${index % 3 + 1}`}><span>{String(index + 1).padStart(2, "0")}</span></div>
              <div className="card-meta"><div><h3>{space.title}</h3><p>{space.category}</p></div><span className="coming">{space.status}</span></div>
              <p className="card-description">{space.description}</p>
            </button>
          ))}
          {filteredSpaces.length === 0 && <p className="empty-state">No public worlds match this search yet.</p>}
        </div>
      </section>
      {enteredPreview && selectedSpace && (
        <section ref={immersiveDialogRef} tabIndex={-1} className="immersive-preview" role="dialog" aria-modal="true" aria-label={`${selectedSpace.title} world preview`}>
          <div className="immersive-toolbar"><div><strong>{selectedSpace.title}</strong><span>WORLD PREVIEW · ASSETS NOT CONNECTED</span></div><button type="button" className="filter" onClick={() => setEnteredPreview(false)}>Exit preview ×</button></div>
          <div className="immersive-canvas"><WorldCanvas /></div>
        </section>
      )}
      {selectedSpace && !enteredPreview && (
        <section className="world-detail" aria-labelledby="world-detail-title" aria-busy={detailState === "loading"}>
          <div className="section-heading">
            <div><p className="eyebrow">WORLD / DETAIL</p><h2 id="world-detail-title">{selectedSpace.title}</h2></div>
            <div className="detail-actions"><button type="button" className="filter" onClick={() => setPreviewExpanded(false)}>Reset preview</button><button type="button" className="filter" onClick={() => setSelectedSpace(null)}>Close detail ×</button></div>
          </div>
          <div className="world-detail-layout">
            <div className={previewExpanded ? "world-detail-preview is-expanded" : "world-detail-preview"}><WorldCanvas /><span>3D SCENE PREVIEW · WORLD ASSET VIEWER NOT CONNECTED</span></div>
            <div className="world-detail-copy">
              <p>{worldDetail?.description ?? selectedSpace.description ?? "No description provided."}</p>
              <div className="preview-controls"><button type="button" className="primary preview-entry" onClick={() => setPreviewExpanded((expanded) => !expanded)} aria-pressed={previewExpanded}>{previewExpanded ? "Exit expanded preview" : "Expand preview"} <span>↗</span></button><button type="button" className="filter" onClick={() => setEnteredPreview(true)}>Enter world preview</button></div>
              <dl><div><dt>Status</dt><dd>{worldDetail?.status ?? selectedSpace.status}</dd></div><div><dt>Visibility</dt><dd>{worldDetail?.visibility ?? selectedSpace.visibility}</dd></div><div><dt>Creator</dt><dd>{worldDetail?.creatorId ?? "Creator profile unavailable"}</dd></div></dl>
              {detailState === "loading" && <p role="status">Loading world details…</p>}
              {detailState === "error" && <p role="status">Could not retrieve additional world details. Showing catalogue information.</p>}
              {detailState === "loaded" && <p role="status">World details loaded from the API.</p>}
              {selectedSpace.id.startsWith("demo-") && <p className="muted">This is a preview entry, not a published world.</p>}
            </div>
          </div>
        </section>
      )}
      <section className="creator-section" id="creators">
        <div className="section-heading"><div><p className="eyebrow">THE PEOPLE BEHIND THE WORLDS</p><h2>Meet the creators</h2></div><span className="muted">Creator profiles are coming soon</span></div>
        <div className="creator-grid">
          {creators.map((creator) => <article className="creator-card" key={creator.handle}><div className="creator-avatar" aria-hidden="true">{creator.initials}</div><div><h3>{creator.name}</h3><p>{creator.handle}</p><span>{creator.focus}</span></div></article>)}
        </div>
      </section>
      <section className="creator-cta" id="creator-studio">
        <div><p className="eyebrow">MAKE SOMETHING THAT LASTS</p><h2>Your world starts here.</h2><p>Build a space, share your perspective, and bring your community together.</p></div>
        <a className="primary" href="/creator">Open Creator Studio <span>↗</span></a>
      </section>
      <footer id="about"><span className="brand">WORLD<span>.</span></span><span>Built for imagination.</span></footer>
    </main>
  );
}
