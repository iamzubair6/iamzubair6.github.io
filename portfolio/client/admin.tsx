import { Fragment } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Compass,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  Files,
  History,
  Images,
  Layers,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  MessagesSquare,
  PanelsTopLeft,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";
type Screen = "home" | "projects" | "edit" | "drafts" | "media" | "history";
import type { SiteData, ProjectData } from "../server/schema.ts";
type FormFields = Record<string, string | boolean>;
type ListValue = Array<string | FormFields>;
type Editable = FormFields | ListValue;
type Snapshot = {
  environment: string;
  site: SiteData;
  id: number;
  drafts: Record<string, { version: number; value: Editable }>;
  history: { id: number; created: number; note: string }[];
  bytes: number;
  files: Array<{ id: string; mime: string; size: number }>;
};
type Responses = {
  discard: { ok: true };
  state: Snapshot;
  media: { path: string };
  save: { version: number };
  publish: { ok: true };
  restore: { ok: true };
  "/auth/login": { ok: true };
  "/auth/logout": { ok: true };
};
const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
const field = (value: Editable | undefined, key: string) =>
  Array.isArray(value) ? value[Number(key)] : value?.[key];
import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";

async function api<K extends keyof Responses>(
  action: K,
  data?: object,
): Promise<Responses[K]> {
  const url = action.startsWith("/") ? action : "/api/admin/" + action;
  const response = await fetch(
    url,
    data
      ? {
          method: "POST",
          headers: {
            "X-Portfolio": "studio",
            "Content-Type":
              data instanceof Blob ? data.type : "application/json",
          },
          body: data instanceof Blob ? data : JSON.stringify(data),
        }
      : {},
  );
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Please retry");
  return body;
}
const sections: Record<string, string> = {
  pages: "Pages",
  sections: "Homepage sections",
  appearance: "Appearance",
  profile: "Profile & site",
  navigation: "Navigation",
  order: "Project order",
  experience: "Experience",
  quotes: "Recommendations",
};
const title = (key: string) =>
  key[0].toUpperCase() +
  key.slice(1).replace(/[A-Z]/g, (m) => " " + m.toLowerCase());
const long = [
  "body",
  "intro",
  "seoDescription",
  "workSeoDescription",
  "description",
  "about",
  "skills",
  "services",
  "challenge",
  "contribution",
  "decisions",
  "details",
  "testimonial",
  "stack",
];
const templates: Record<string, FormFields> = {
  pages: {
    slug: "",
    title: "",
    description: "",
    body: "",
    visible: true,
    seoTitle: "",
    seoDescription: "",
    noIndex: false,
  },
  navigation: { label: "All projects", target: "/work", visible: true },
  experience: { title: "", company: "", date: "", details: "" },
  quotes: { name: "", company: "", designation: "", testimonial: "" },
};
async function encode(file: File) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw Error("Canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.84),
  );
  if (!blob || blob.type !== "image/webp")
    throw Error("Use a browser with WebP export support.");
  return blob;
}
function Fields({
  value,
  set,
  upload,
  pages = [],
}: {
  pages?: SiteData["pages"];
  value: FormFields;
  set: (v: FormFields) => void;
  upload?: (file: File | undefined, key: string) => void;
}) {
  return (
    <div className="fields">
      {Object.entries(value).map(([k, v]) => {
        const label =
            (
              {
                alt: "Alternative text",
                live: "Live URL",
                source: "Repository URL",
                motion: "Enable 3D and scroll animation",
                description: "Description",
                stack: "Technology stack",
                notFound: "404 page heading",
                seoTitle: "Search title (optional)",
                seoDescription: "Search description (optional)",
                workSeoTitle: "Project index title (optional)",
                workSeoDescription: "Project index description (optional)",
                noIndex: "Keep public but exclude from search and sitemap",
              } as Record<string, string>
            )[k] || title(k),
          change = (next: string | boolean) => set({ ...value, [k]: next });
        if (k === "section") return <strong key={k}>{v}</strong>;
        const choices: Record<string, string[]> = {
          palette: ["Dusk", "Glacier", "Amber"],
          typography: ["Space Grotesk", "System", "Editorial"],
          motionSpeed: ["Slow", "Normal", "Fast"],
        };
        if (choices[k])
          return (
            <label key={k}>
              {label}
              <select
                value={String(v)}
                onChange={(e) => change(e.target.value)}
              >
                {choices[k].map((choice) => (
                  <option key={choice}>{choice}</option>
                ))}
              </select>
            </label>
          );
        if (k.startsWith("gallery"))
          return (
            <div key={k} className="media">
              {v && <img src={String(v)} alt="Gallery preview" />}
              <label>
                {label}
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  onChange={(e) => upload?.(e.target.files?.[0], k)}
                />
              </label>
              {v && (
                <button type="button" onClick={() => change("")}>
                  Clear image
                </button>
              )}
            </div>
          );
        if (k === "target")
          return (
            <label key={k}>
              Destination
              <select
                value={String(v)}
                onChange={(e) => change(e.target.value)}
              >
                {Object.entries({
                  "/#projects": "Selected work",
                  "/#about": "About",
                  "/#work": "Experience",
                  "#contact": "Contact",
                  "/": "Homepage",
                  "/work": "Project index",
                  ...Object.fromEntries(
                    pages.map((p) => [
                      "/p/" + p.slug,
                      p.title + (p.visible ? "" : " (hidden)"),
                    ]),
                  ),
                } satisfies Record<
                  SiteData["navigation"][number]["target"],
                  string
                >).map(([path, text]) => (
                  <option value={path} key={path}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          );
        if (typeof v === "boolean")
          return (
            <label key={k} className="check">
              <input
                type="checkbox"
                checked={v}
                onChange={(e) => change(e.target.checked)}
              />
              {label}
            </label>
          );
        if (k === "cover" || k === "resume")
          return (
            <div key={k} className="media">
              {k === "cover" ? (
                <img src={v} alt={String(value.alt)} />
              ) : (
                <a href={v} download>
                  Current résumé ↓
                </a>
              )}
              <label>
                Replace {label.toLowerCase()}
                <input
                  type="file"
                  accept={
                    k === "cover"
                      ? "image/jpeg,image/png,image/webp"
                      : "application/pdf"
                  }
                  onChange={(e) => upload?.(e.target.files?.[0], k)}
                />
              </label>
            </div>
          );
        return (
          <label key={k}>
            {label}
            {long.includes(k) ? (
              <textarea
                rows={k === "details" ? 8 : 4}
                maxLength={k.endsWith("eoDescription") ? 320 : undefined}
                value={v}
                onChange={(e) => change(e.target.value)}
              />
            ) : (
              <input
                maxLength={
                  k === "label" ? 18 : k.endsWith("eoTitle") ? 140 : undefined
                }
                value={v}
                onChange={(e) => change(e.target.value)}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
function List({
  value,
  set,
  entry,
  site,
}: {
  value: ListValue;
  set: (v: ListValue) => void;
  entry: string;
  site: SiteData;
}) {
  function move(i: number, j: number) {
    const next = [...value];
    next.splice(j, 0, ...next.splice(i, 1));
    set(next);
  }
  return (
    <div>
      {entry === "sections" && (
        <p>
          Move or hide sections between selected work and contact. Hidden
          sections retain their content.
        </p>
      )}
      {entry === "pages" && (
        <p>
          Use a lowercase URL ending after /p/. Publish a page before adding it
          to Navigation. Separate paragraphs with a blank line.
        </p>
      )}
      {entry === "navigation" && (
        <p>
          Up to six links. Hidden links stay here. Experience appears once a
          position is published.
        </p>
      )}
      {entry === "order" && (
        <p>The first visible project is featured on the homepage.</p>
      )}
      {value.map((v, i) => (
        <div key={i} className="listItem panel">
          <div className="bar">
            <strong>
              {typeof v === "string"
                ? site.projects[v]?.name
                : v.title || v.name || v.section || v.label || "#" + (i + 1)}
            </strong>
            <button disabled={!i} onClick={() => move(i, i - 1)}>
              ↑ Up
            </button>
            <button
              disabled={i === value.length - 1}
              onClick={() => move(i, i + 1)}
            >
              ↓ Down
            </button>
            {entry !== "order" && entry !== "sections" && (
              <button onClick={() => set(value.filter((_, j) => i !== j))}>
                Remove
              </button>
            )}
          </div>
          {typeof v !== "string" && (
            <Fields
              value={entry === "pages" ? { ...templates.pages, ...v } : v}
              pages={site.pages}
              set={(x) => set(value.map((row, j) => (i === j ? x : row)))}
            />
          )}
        </div>
      ))}
      {templates[entry] && (entry !== "navigation" || value.length < 6) && (
        <button onClick={() => set([...value, templates[entry]])}>
          Add item
        </button>
      )}
    </div>
  );
}
function Studio({ initial }: { initial: Snapshot }) {
  const [data, setData] = useState(initial),
    [entry, choose] = useState(initial.site.order[0] || "profile");
  const { site, id, drafts, history } = data;
  const [value, setValue] = useState<Editable | null>(null),
    [status, setStatus] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState<Screen>("home"),
    [menu, setMenu] = useState(false),
    [creating, setCreating] = useState(false),
    [duplicate, setDuplicate] = useState(false);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [group, setGroup] = useState(0);
  const [preview, setPreview] = useState(false),
    [narrow, setNarrow] = useState(false);
  const pending = useRef(false),
    sequence = useRef(0),
    saving = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout>>(),
    version = useRef(0);
  const draft = drafts[entry],
    project = !Object.hasOwn(sections, entry);
  const original = project
    ? site.projects[entry]
    : site[entry as Exclude<keyof SiteData, "projects">];
  const current: Editable = value ?? draft?.value ?? original;
  const projectData = project ? (current as ProjectData) : null;
  const firstPage =
    entry === "pages" && Array.isArray(current)
      ? current.find((p) => typeof p !== "string" && p.visible)
      : null;
  const path =
    firstPage && typeof firstPage !== "string"
      ? "/p/" + firstPage.slug
      : project && !projectData?.archived
        ? "/work/" + entry
        : "/";
  const keys = [
    ...new Set([
      ...site.order,
      ...Object.keys(drafts),
      ...Object.keys(sections),
      entry,
    ]),
  ];
  const previewURL = "/admin/preview/" + entry + path;
  const different = JSON.stringify(current) !== JSON.stringify(original);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  function select(k: string) {
    if (pending.current || busy) return;
    choose(k);
    setValue(null);
    setStatus("");
    setError("");
    setPage("edit");
    setCreating(false);
    setGroup(0);
    setMenu(false);
    setPreview(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function edit(next: Editable, target = entry) {
    if (!pending.current) version.current = drafts[target]?.version || 0;
    pending.current = true;
    setValue(next);
    setError("");
    setStatus("Saving…");
    const ticket = ++sequence.current;
    clearTimeout(timer.current);
    async function save() {
      if (ticket !== sequence.current) return;
      if (saving.current) {
        timer.current = setTimeout(save, 100);
        return;
      }
      saving.current = true;
      try {
        const saved = await api("save", {
          id,
          key: target,
          value: next,
          version: version.current,
        });
        version.current = saved.version;
        setData((old) => ({
          ...old,
          drafts: {
            ...old.drafts,
            [target]: { version: saved.version, value: next },
          },
        }));
        if (ticket === sequence.current) {
          pending.current = false;
          setStatus("Saved");
        }
      } catch (e) {
        if (ticket === sequence.current) {
          setError(message(e));
          setStatus("Unsaved");
        }
      } finally {
        saving.current = false;
      }
    }
    timer.current = setTimeout(save, 550);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function release(restore?: number) {
    if (
      restore &&
      !confirm(
        "Restore the entire site to release #" +
          restore +
          "? Your other drafts will stay private.",
      )
    )
      return;
    await run(async () => {
      await api(restore ? "restore" : "publish", {
        id,
        key: entry,
        version: draft?.version,
        restore,
      });
      const fresh = await api("state");
      setData(fresh);
      setValue(null);
      setStatus(restore ? "Restored" : "Published");
      setPreview(false);
      setPage("edit");
      setCreating(false);
      setGroup(0);
      setMenu(false);
      if (restore) choose("profile");
    });
  }
  function upload(file: File | undefined, field: string) {
    if (!file || Array.isArray(current)) return;
    run(async () => {
      const blob = field === "resume" ? file : await encode(file);
      if (blob.size > 1000000)
        throw Error("Compress this file to less than 1 MB.");
      const { path } = await api("media", blob);
      setData((prev) => ({
        ...prev,
        bytes: prev.bytes + blob.size,
        files: [
          { id: path.slice(7), mime: blob.type, size: blob.size },
          ...prev.files,
        ],
      }));
      edit({ ...current, [field]: path });
    });
  }
  function add(duplicate: boolean, slug: string, name: string, form: FormData) {
    if (!slug) return;
    if (
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
      keys.includes(slug) ||
      slug === "constructor" ||
      slug === "prototype" ||
      slug.length > 70
    ) {
      setError("Choose a unique lowercase URL ending.");
      return;
    }
    const item =
      duplicate && projectData
        ? {
            ...projectData,
            name,
            archived: false,
            seoTitle: "",
            seoDescription: "",
          }
        : {
            name,
            category: "Web application",
            role: "Frontend development",
            description: String(form.get("summary")),
            stack: String(form.get("tools")),
            alt: "ZR monogram over the water at dusk",
            cover: "/assets/dusk.webp",
            live: "",
            source: "",
            challenge: "",
            contribution: "",
            decisions: "",
            archived: false,
          };
    select(slug);
    edit(item, slug);
  }
  const locked = busy || pending.current;
  const label = (key: string) =>
    sections[key] ||
    String(field(drafts[key]?.value, "name") ?? "") ||
    site.projects[key]?.name ||
    key;
  const projectKeys = keys.filter(
    (k) => !Object.hasOwn(sections, k) && (site.projects[k] || drafts[k]),
  );
  const record = (k: string) =>
    (drafts[k]?.value ?? site.projects[k]) as ProjectData;
  const filtered = projectKeys.filter((k) => {
    const row = record(k);
    const matches = [row.name, row.category, row.stack, k]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());
    return (
      matches &&
      (filter === "All" ||
        (filter === "Drafts" && drafts[k]) ||
        (filter === "Published" &&
          site.projects[k] &&
          !site.projects[k].archived) ||
        (filter === "Archived" && row.archived))
    );
  });
  const visible = site.order.filter((k) => !site.projects[k].archived);
  function go(page: Screen) {
    if (locked) return;
    setPage(page);
    setMenu(false);
    setError("");
    setStatus("");
    setPreview(false);
    setCreating(false);
    window.scrollTo(0, 0);
  }
  function library() {
    const assets = new Map<
      string,
      { name: string; pdf: boolean; uses: string[]; size?: number }
    >();
    function include(
      path: string,
      name: string,
      pdf: boolean,
      usage?: string,
      size?: number,
    ) {
      const item = assets.get(path) ?? { name, pdf, uses: [] as string[] };
      if (usage && !item.uses.includes(usage)) item.uses.push(usage);
      assets.set(path, { ...item, size: size ?? item.size });
    }
    for (const p of Object.values(site.projects)) {
      include(p.cover, p.name, false, p.name);
      for (const src of [p.galleryOne, p.galleryTwo, p.galleryThree])
        if (src) include(src, p.name + " gallery", false, p.name);
    }
    include(site.profile.resume, "Résumé", true, "Profile");
    for (const [key, d] of Object.entries(drafts)) {
      const path = field(d.value, key === "profile" ? "resume" : "cover");
      if (typeof path === "string")
        include(path, label(key), key === "profile", "Draft · " + label(key));
    }
    for (const f of data.files)
      include(
        "/media/" + f.id,
        "Upload " + f.id.slice(0, 6),
        f.mime === "application/pdf",
        undefined,
        f.size,
      );
    return [...assets.entries()];
  }
  const assets = library();
  const draftKeys = Object.keys(drafts);
  const menus: Array<[string, LucideIcon, () => void, boolean]> = [
    ["Overview", LayoutDashboard, () => go("home"), page === "home"],
    [
      "Projects",
      Layers,
      () => go("projects"),
      page === "projects" ||
        (page === "edit" && (project || entry === "order")),
    ],
    [
      "Profile & site",
      PanelsTopLeft,
      () => select("profile"),
      page === "edit" && entry === "profile",
    ],
    [
      "Pages",
      FileText,
      () => select("pages"),
      page === "edit" && entry === "pages",
    ],
    [
      "Homepage sections",
      ListOrdered,
      () => select("sections"),
      page === "edit" && entry === "sections",
    ],
    [
      "Appearance",
      Star,
      () => select("appearance"),
      page === "edit" && entry === "appearance",
    ],
    [
      "Navigation",
      Compass,
      () => select("navigation"),
      page === "edit" && entry === "navigation",
    ],
    [
      "Experience",
      BriefcaseBusiness,
      () => select("experience"),
      page === "edit" && entry === "experience",
    ],
    [
      "Recommendations",
      MessagesSquare,
      () => select("quotes"),
      page === "edit" && entry === "quotes",
    ],
    ["Media library", Images, () => go("media"), page === "media"],
    ["Drafts", Files, () => go("drafts"), page === "drafts"],
    ["History", History, () => go("history"), page === "history"],
  ];
  const groups: Record<string, string[]> = project
    ? {
        Overview: ["name", "category", "role", "description", "stack"],
        "Case study": ["challenge", "contribution", "decisions"],
        Media: ["cover", "alt"],
        Gallery: [
          "galleryOne",
          "captionOne",
          "galleryTwo",
          "captionTwo",
          "galleryThree",
          "captionThree",
        ],
        Links: ["live", "source"],
        SEO: ["seoTitle", "seoDescription", "noIndex"],
        Visibility: ["archived"],
      }
    : entry === "appearance"
      ? { Style: ["palette", "typography", "motionSpeed"] }
      : {
          Homepage: [
            "name",
            "role",
            "intro",
            "workLabel",
            "contactLabel",
            "motion",
          ],
          About: ["about", "skills", "services", "resume", "resumeLabel"],
          Headings: [
            "workHeading",
            "aboutHeading",
            "experienceHeading",
            "contactHeading",
          ],
          Contact: ["email", "github", "linkedin", "facebook"],
          SEO: [
            "title",
            "description",
            "workSeoTitle",
            "workSeoDescription",
            "notFound",
          ],
        };
  const tab = Object.keys(groups)[group] ?? "Overview";
  const changeKeys = Object.keys({ ...original, ...current }).filter(
    (k) =>
      JSON.stringify(field(original, k)) !== JSON.stringify(field(current, k)),
  );
  const date = (ms: number) =>
    new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(ms);
  const draftList = (
    <div className="panel">
      {draftKeys.length ? (
        draftKeys.map((k) => (
          <button className="record" key={k} onClick={() => select(k)}>
            <Files />
            <strong>{label(k)}</strong>
            <small>{date(drafts[k].version)}</small>
            <ChevronRight />
          </button>
        ))
      ) : (
        <div className="empty">
          <CheckCircle2 />
          All changes published
        </div>
      )}
    </div>
  );
  const projectList = (list: string[]) => (
    <div className="panel">
      {list.map((k) => {
        const p = record(k);
        return (
          <button
            className="record"
            key={k}
            onClick={() => select(k)}
            aria-label={"Edit " + p.name}
          >
            <img
              src={
                p.cover.startsWith("/assets/") &&
                p.cover !== "/assets/dusk.webp"
                  ? p.cover + ".thumb.webp"
                  : p.cover
              }
              alt=""
              loading="lazy"
            />
            <span className="info">
              <strong>
                {p.name}
                {visible[0] === k && <Star aria-label="Featured" />}
              </strong>
              <small>{p.category}</small>
            </span>
            <span
              className={
                "badge " + (drafts[k] ? "draft" : p.archived ? "archive" : "")
              }
            >
              {drafts[k] ? "Draft" : p.archived ? "Archived" : "Published"}
            </span>
            <ChevronRight />
          </button>
        );
      })}
      {!list.length && <div className="empty">No matching projects</div>}
    </div>
  );
  const timeline = (all: boolean) => (
    <div className="panel">
      {history.slice(0, all ? history.length : 4).map((h) => (
        <div className="record" key={h.id}>
          <span className="revision">#{h.id}</span>
          <span className="info">
            <strong>{h.note}</strong>
            <small>{date(h.created)}</small>
          </span>
          {h.id === id ? (
            <span className="badge">Current</span>
          ) : all ? (
            <button disabled={locked} onClick={() => release(h.id)}>
              Restore
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
  const newButton = (
    <button
      className="primary"
      onClick={() => {
        setCreating(true);
        setDuplicate(false);
        setError("");
      }}
    >
      <Plus />
      New project
    </button>
  );
  function discard() {
    if (
      !draft ||
      !confirm(
        "Discard this draft? Your published version will stay unchanged.",
      )
    )
      return;
    run(async () => {
      await api("discard", { id, key: entry, version: draft.version });
      setData(await api("state"));
      setValue(null);
      choose("profile");
      setPage("drafts");
      setStatus("");
    });
  }
  const toolbar = (
    <div className="tools">
      <span role="status">
        {busy
          ? "Working…"
          : status || (draft ? "Saved" : original ? "Published" : "New")}
      </span>
      {status === "Published" && (
        <a href={path} target="_blank" rel="noreferrer">
          View ↗
        </a>
      )}
      <button
        disabled={locked || (!draft && !original)}
        onClick={() => {
          setPreview(!preview);
          window.scrollTo(0, 0);
        }}
      >
        {preview ? (
          <>
            <Pencil />
            Edit
          </>
        ) : (
          <>
            <Eye />
            Private preview
          </>
        )}
      </button>
      <button
        className="primary"
        disabled={locked || !draft || !different}
        onClick={() => release()}
      >
        Publish
      </button>
    </div>
  );
  return (
    <div className="workspace">
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <img src="/assets/favicon.svg" alt="" />
          Portfolio studio
        </div>
        <div className="side">
          {menus.map(([name, Icon, action, selected], i) => (
            <Fragment key={name}>
              {i === 1 && <small>Content</small>}
              {name === "Drafts" && <small>Publishing</small>}
              <button
                disabled={locked}
                aria-current={selected ? "page" : undefined}
                onClick={action}
              >
                <Icon />
                {name}
                {name === "Drafts" && (
                  <span aria-hidden="true">{draftKeys.length}</span>
                )}
              </button>
            </Fragment>
          ))}
        </div>
        <div className="account">
          <strong>{site.profile.name}</strong>
          <button
            disabled={locked}
            onClick={() =>
              run(async () => {
                await api("/auth/logout", {});
                location.reload();
              })
            }
          >
            <LogOut />
            Sign out
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="veil"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="desk">
        <div className="topline">
          <button
            className="hamburger"
            aria-label="Studio menu"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <span className="local">{data.environment}</span>
          <a href="/" target="_blank" rel="noreferrer">
            View site <ArrowUpRight />
          </a>
        </div>
        <div className="pad">
          {creating && (
            <form
              className="create panel"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                add(
                  duplicate,
                  String(form.get("slug")),
                  String(form.get("name")),
                  form,
                );
              }}
            >
              <h2>{duplicate ? "Duplicate project" : "New project"}</h2>
              <label>
                Project name
                <input
                  name="name"
                  defaultValue={duplicate ? projectData?.name + " copy" : ""}
                  required
                  maxLength={140}
                />
              </label>
              <label>
                URL ending
                <input
                  name="slug"
                  placeholder="my-project"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                />
              </label>
              {!duplicate && (
                <>
                  <label>
                    Short description
                    <textarea name="summary" required rows={3} />
                  </label>
                  <label>
                    Technology stack
                    <input name="tools" required />
                  </label>
                  <p>
                    The studio artwork will be used until you choose a project
                    cover in Media.
                  </p>
                </>
              )}
              <div className="tools">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setError("");
                  }}
                >
                  Cancel
                </button>
                <button className="primary">Create draft</button>
              </div>
            </form>
          )}
          {error && (
            <div className="warning" role="alert">
              {error}
              {pending.current && (
                <div className="tools">
                  <button onClick={() => edit(current)}>Retry save</button>
                  <button
                    onClick={() => {
                      if (confirm("Discard unsaved input and reload?")) {
                        pending.current = false;
                        location.reload();
                      }
                    }}
                  >
                    Reload saved
                  </button>
                </div>
              )}
            </div>
          )}
          {!creating && page === "home" && (
            <>
              <div className="bar heading">
                <h1>Overview</h1>
                {newButton}
              </div>
              <div className="summary">
                <button onClick={() => go("projects")}>
                  <Layers />
                  Published projects<strong>{visible.length}</strong>
                </button>
                <button onClick={() => go("drafts")}>
                  <Files />
                  Open drafts<strong>{draftKeys.length}</strong>
                </button>
                <button onClick={() => go("media")}>
                  <Images />
                  Media files<strong>{assets.length}</strong>
                </button>
              </div>
              <div className="columns">
                <div>
                  <div className="bar">
                    <h2>Projects</h2>
                    <button className="text" onClick={() => go("projects")}>
                      View all <ArrowRight />
                    </button>
                  </div>
                  {projectList(projectKeys.slice(0, 5))}
                </div>
                <div>
                  <div className="bar">
                    <h2>Drafts</h2>
                  </div>
                  {draftList}
                  <div className="bar">
                    <h2>Recent releases</h2>
                  </div>
                  {timeline(false)}
                </div>
              </div>
            </>
          )}
          {!creating && page === "projects" && (
            <>
              <div className="bar heading">
                <h1>Projects</h1>
                <button onClick={() => select("order")}>
                  <ListOrdered />
                  Reorder
                </button>
                {newButton}
              </div>
              <div className="filters">
                <label>
                  <Search />
                  <input
                    type="search"
                    placeholder="Search projects or technology"
                    aria-label="Search projects"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter status"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["All", "Published", "Drafts", "Archived"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              {projectList(filtered)}
            </>
          )}
          {page === "drafts" && (
            <>
              <div className="bar heading">
                <h1>Drafts</h1>
              </div>
              {draftList}
            </>
          )}
          {page === "media" && (
            <>
              <div className="bar heading">
                <h1>Media library</h1>
                <span>{(data.bytes / 1e6).toFixed(2)} / 100 MB uploaded</span>
              </div>
              <p>
                Replace covers in Projects and the résumé in Profile & site.
                Select a file to open it.
              </p>
              {data.bytes >= 80000000 && (
                <p className="warning">Storage is nearly full.</p>
              )}
              <div className="library">
                {assets.map(([path, item]) => (
                  <a
                    className="panel"
                    key={path}
                    href={path}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {item.pdf ? (
                      <FileText />
                    ) : (
                      <img src={path} alt={item.name} loading="lazy" />
                    )}
                    <strong>{item.name}</strong>
                    <small>
                      {item.size
                        ? Math.ceil(item.size / 1000) + " KB"
                        : "Bundled"}{" "}
                      · {item.uses.join(", ") || "Unused in current release"}
                    </small>
                  </a>
                ))}
              </div>
            </>
          )}
          {page === "history" && (
            <>
              <div className="bar heading">
                <h1>Release history</h1>
                <a href="/api/admin/export">
                  <Download />
                  Export content JSON
                </a>
              </div>
              <div className="panel backup">
                <h3>Backups</h3>
                <p>
                  Save published and archived content with its images and
                  résumé. Drafts, sign-in details and previous releases stay
                  private. Restoring creates a new release.
                </p>
                <button
                  disabled={locked}
                  onClick={() =>
                    run(async () => {
                      await (await import("./backup.ts")).download();
                    })
                  }
                >
                  <Download />
                  Download backup
                </button>
                <label>
                  Check and restore ZIP
                  <input
                    type="file"
                    accept=".zip"
                    disabled={locked}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      run(async () => {
                        if (
                          await (
                            await import("./backup.ts")
                          ).restore(
                            f,
                            id,
                            data.files.map((x) => x.id),
                          )
                        )
                          setData(await api("state"));
                      });
                    }}
                  />
                </label>
              </div>
              {timeline(true)}
            </>
          )}
          {!creating && page === "edit" && (
            <>
              <button
                className="text"
                disabled={locked}
                onClick={() => go(project ? "projects" : "home")}
              >
                <ArrowLeft />
                {project ? "Projects" : "Overview"}
              </button>
              <div className="bar heading">
                <h1>
                  {project
                    ? projectData?.name || "New project"
                    : sections[entry]}
                </h1>
                {toolbar}
              </div>
              {preview ? (
                <>
                  <div className="bar">
                    <button onClick={() => setNarrow(!narrow)}>
                      {narrow ? "Desktop width" : "Mobile width"}
                    </button>
                    <a href={previewURL} target="_blank" rel="noreferrer">
                      Open preview <ArrowUpRight />
                    </a>
                  </div>
                  {entry === "pages" && Array.isArray(current) && (
                    <div className="bar">
                      {current.map(
                        (p, i) =>
                          typeof p !== "string" &&
                          p.visible && (
                            <a
                              key={i}
                              target="_blank"
                              rel="noreferrer"
                              href={"/admin/preview/pages/p/" + p.slug}
                            >
                              {p.title} ↗
                            </a>
                          ),
                      )}
                    </div>
                  )}
                  {different && (
                    <details className="panel changes" open>
                      <summary>
                        Changes in this release ({changeKeys.length})
                      </summary>
                      {changeKeys.map((k) => (
                        <div className="diff" key={k}>
                          <strong>{title(k)}</strong>
                          <del>{JSON.stringify(field(original, k))}</del>
                          <ins>{JSON.stringify(field(current, k))}</ins>
                        </div>
                      ))}
                    </details>
                  )}
                  <div className="viewport">
                    <iframe
                      title="Private preview"
                      width={narrow ? 390 : 1280}
                      height="820"
                      src={previewURL}
                    />
                  </div>
                </>
              ) : (
                <div className="author">
                  <div>
                    {Array.isArray(current) ? (
                      <List
                        site={site}
                        entry={entry}
                        value={current}
                        set={edit}
                      />
                    ) : (
                      <>
                        <div className="tabs">
                          {Object.keys(groups).map((k, i) => (
                            <button
                              key={k}
                              aria-pressed={tab === k}
                              onClick={() => setGroup(i)}
                            >
                              {k}
                            </button>
                          ))}
                        </div>
                        <fieldset className="panel" disabled={busy}>
                          {tab === "SEO" && (
                            <p>
                              {project
                                ? "Leave the title and description blank to use the project details. The cover is your sharing image."
                                : "The first two fields control your homepage. The project index uses its own title and description."}
                            </p>
                          )}
                          <Fields
                            value={Object.fromEntries(
                              groups[tab].map((key) => [
                                key,
                                current[key] ??
                                  (key === "noIndex" ? false : ""),
                              ]),
                            )}
                            set={(patch) => edit({ ...current, ...patch })}
                            upload={upload}
                          />
                          {(tab === "Media" ||
                            (!project && tab === "About")) && (
                            <details className="picker">
                              <summary>Choose from library</summary>
                              <div className="library">
                                {assets
                                  .filter(([, item]) => item.pdf !== project)
                                  .map(([path, item]) => (
                                    <button
                                      key={path}
                                      onClick={() =>
                                        edit({
                                          ...current,
                                          [project ? "cover" : "resume"]: path,
                                        })
                                      }
                                    >
                                      {item.pdf ? (
                                        <FileText />
                                      ) : (
                                        <img src={path} alt="" />
                                      )}
                                      {item.name}
                                    </button>
                                  ))}
                              </div>
                            </details>
                          )}
                          {tab === "Visibility" && (
                            <p>
                              Archiving removes the project from the public site
                              when you publish. Clear the checkbox and publish
                              to restore it.
                            </p>
                          )}
                        </fieldset>
                      </>
                    )}
                  </div>
                  <div className="panel meta">
                    {projectData && (
                      <img src={projectData.cover} alt={projectData.alt} />
                    )}
                    <h3>{project ? "Project details" : "Publication"}</h3>
                    {project && <small>/work/{entry}</small>}
                    <div className="bar">
                      <span>Status</span>
                      <span
                        className={
                          "badge " + (draft || !original ? "draft" : "")
                        }
                      >
                        {draft || !original
                          ? "Draft"
                          : projectData?.archived
                            ? "Archived"
                            : "Published"}
                      </span>
                    </div>
                    {draft && <p>Saved {date(draft.version)}</p>}
                    {project && (
                      <button
                        disabled={locked}
                        onClick={() => {
                          setDuplicate(true);
                          setCreating(true);
                        }}
                      >
                        <Copy />
                        Duplicate
                      </button>
                    )}
                    {draft && (
                      <button disabled={locked} onClick={discard}>
                        <Trash2 />
                        Discard draft
                      </button>
                    )}
                    {!draft && !original && (
                      <button onClick={() => go("projects")}>Cancel</button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Login() {
  const [data, set] = useState<Snapshot | null>(),
    [error, fail] = useState("");
  async function start(key?: string) {
    try {
      if (key) await api("/auth/login", { key });
      set(await api("state"));
    } catch (e) {
      if (key || message(e) !== "Sign in to continue") fail(message(e));
      set(null);
    }
  }
  useEffect(() => {
    start();
  }, []);
  if (data === undefined) return <p>Opening studio…</p>;
  if (data) return <Studio initial={data} />;
  const github = document.getElementById("studio")?.dataset.github === "true";
  if (location.protocol === "https:")
    return (
      <div className="login">
        <b>ZR / OWNER ACCESS</b>
        <h1>Portfolio studio</h1>
        {github && (
          <a className="button primary" href="/auth/github">
            Sign in with GitHub ↗
          </a>
        )}
        <details open={!github}>
          <summary>Use a one-time sign-in code</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              start(String(new FormData(e.currentTarget).get("code")).trim());
            }}
          >
            <label>
              Sign-in code
              <input
                type="password"
                name="code"
                required
                autoComplete="one-time-code"
              />
            </label>
            <button className="primary">Sign in</button>
          </form>
        </details>
        <p role="alert">{error}</p>
      </div>
    );
  return (
    <form
      className="login"
      onSubmit={(e) => {
        e.preventDefault();
        start(String(new FormData(e.currentTarget).get("owner")).trim());
      }}
    >
      <b>LOCAL PREVIEW</b>
      <h1>Portfolio studio</h1>
      <p>Copy your local key from this project in Terminal.</p>
      <code>pbcopy &lt; .portfolio/owner-key</code>
      <label>
        Owner key
        <input
          type="password"
          name="owner"
          required
          autoComplete="current-password"
        />
      </label>
      <button className="primary">Sign in</button>
      <p role="alert">{error}</p>
    </form>
  );
}
createRoot(document.getElementById("studio")!).render(<Login />);
