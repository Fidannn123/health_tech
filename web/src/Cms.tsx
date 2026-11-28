import { useState, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  LayoutDashboard,
  Pill,
  Database,
  Inbox,
  Stethoscope,
  Sparkles,
  BarChart3,
  Users,
  Building2,
  FileText,
  Languages,
  ShieldCheck,
  History,
  Plug,
  Settings,
  LogOut,
  Plus,
  Download,
  ChevronRight,
  X,
} from "lucide-react";
import {
  api,
  download,
  getAuth,
  saveAuth,
  type Auth,
  type Drug,
  type CatalogPage,
  type RecordItem,
  type Report,
} from "./api";
import {
  Badge,
  Brand,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Modal,
  SearchBox,
  useLoad,
} from "./components";
export const cmsNav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["drugs", "Dərman kataloqu", Pill],
  ["sources", "Mənbələr", Database],
  ["reports", "Bildirişlər", Inbox],
  ["observations", "Həkim müşahidələri", Stethoscope],
  ["signals", "Siqnallar", Sparkles],
  ["analytics", "Analitika", BarChart3],
  ["users", "İstifadəçilər", Users],
  ["organizations", "Təşkilatlar", Building2],
  ["content", "Məzmun", FileText],
  ["translations", "Tərcümələr", Languages],
  ["privacy", "Məxfilik", ShieldCheck],
  ["audit", "Audit jurnalı", History],
  ["integrations", "İnteqrasiyalar", Plug],
  ["system", "Sistem", Settings],
] as const;
const allowed: Record<string, string[]> = {
  admin: cmsNav.map((n) => n[0]),
  doctor: ["observations"],
  expert: [
    "dashboard",
    "sources",
    "reports",
    "observations",
    "signals",
    "analytics",
  ],
  analyst: ["analytics"],
};
export function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const auth = await api<Auth>("/auth/demo", {
        method: "POST",
        body: JSON.stringify({ role, password }),
      });
      saveAuth(auth);
      navigate(
        role === "patient"
          ? "/app/drugs"
          : role === "doctor"
            ? "/cms/observations"
            : role === "analyst"
              ? "/cms/analytics"
              : "/cms",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <Brand cms />
      <form className="login-card panel" onSubmit={submit}>
        <span className="icon-tile">
          <ShieldCheck size={29} />
        </span>
        <h1>Daxil olun</h1>
        <p>Demo iş sahəsi. Bütün girişlər audit jurnalına yazılır.</p>
        <Field label="Rol">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {[
              ["admin", "Sistem administratoru"],
              ["expert", "Ekspert"],
              ["doctor", "Həkim"],
              ["analyst", "Analitik"],
              ["patient", "Pasiyent"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        {role !== "patient" && (
          <Field label="Demo şifrə">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>
        )}
        <div className="notice mint">
          Lokal demo şifrə: <code>medsafe-demo</code>. SMS və 2FA xidməti
          qoşulmayıb.
        </div>
        {error && <ErrorBox error={error} />}
        <button className="btn full" disabled={busy}>
          {busy ? "Yoxlanılır…" : "Daxil ol"}
        </button>
        <Link to="/app/drugs" className="text-btn">
          Hesabsız davam et
        </Link>
      </form>
    </main>
  );
}
export function CmsShell() {
  const auth = getAuth();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  if (!auth || auth.role === "patient") return <Navigate to="/login" replace />;
  return (
    <div className="app-shell cms-shell">
      <aside className="sidebar">
        <Brand cms />
        <nav>
          {cmsNav
            .filter((n) => allowed[auth.role]?.includes(n[0]))
            .map(([path, label, Icon]) => (
              <NavLink to={"/cms/" + path} key={path}>
                <Icon size={17} />
                {label}
              </NavLink>
            ))}
        </nav>
        <div className="persona">
          <strong>
            {auth.role === "admin" ? "Admin (demo)" : auth.role + " (demo)"}
          </strong>
          <button
            className="text-btn"
            onClick={async () => {
              await api("/auth/logout", { method: "POST" }).catch(() => {});
              saveAuth(null);
              navigate("/login");
            }}
          >
            <LogOut size={15} />
            Çıxış
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="cms-topbar">
          <SearchBox
            placeholder="Axtar: dərman və ya təsiredici maddə…"
            value={query}
            onChange={setQuery}
            onSubmit={() =>
              navigate("/cms/drugs?q=" + encodeURIComponent(query))
            }
          />
          <div className="actions">
            <Badge tone="amber">Demo mühit</Badge>
            <span className="avatar">{auth.role[0].toUpperCase()}</span>
            <div className="user-label">
              <strong>
                {auth.role === "admin" ? "Admin (demo)" : auth.role}
              </strong>
              <small>Sintetik iş sahəsi</small>
            </div>
          </div>
        </header>
        <div className="cms-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
export function Permission() {
  return (
    <div className="empty">
      <ShieldCheck size={40} />
      <h1>Bu bölməyə girişiniz yoxdur</h1>
      <p>Giriş lazımdırsa, administratora müraciət edin.</p>
      <Link className="btn" to="/login">
        Girişə qayıt
      </Link>
    </div>
  );
}
interface Analytics {
  total: number;
  pending: number;
  by_status: Record<string, number>;
  by_drug: Record<string, number | null>;
  suppression_threshold: number;
}
export function Dashboard({
  analyticsOnly = false,
}: {
  analyticsOnly?: boolean;
}) {
  const { data, error, reload } = useLoad(async () => {
    const stats = await api<Analytics>("/analytics");
    const reports = analyticsOnly ? [] : await api<Report[]>("/reports");
    return { stats, reports };
  }, [analyticsOnly]);
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Loading />;
  const { stats, reports } = data;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{analyticsOnly ? "Aqreqat analitika" : "Dashboard"}</h1>
          <p>Lokal demo məlumat · bütün göstəricilər bazadan hesablanır</p>
        </div>
        <button
          className="btn secondary small"
          onClick={() => download("medsafe-analytics.json", stats)}
        >
          <Download size={16} />
          Hesabat ixracı
        </button>
      </div>
      <div className="stats-grid">
        {[
          ["Yeni bildirişlər", stats.total, "Bütün sintetik bildirişlər"],
          ["Baxılmamış", stats.pending, "Açıq bildirişlər"],
          ["Bağlanıb", stats.by_status["Bağlanıb"], "Ekspert baxışından sonra"],
          ["Məxfilik həddi", "n < 5", "Kiçik qruplar gizlədilir"],
        ].map(([t, n, sub]) => (
          <div className="panel stat-card" key={t}>
            <span>{t}</span>
            <strong>{n}</strong>
            <small>{sub}</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-title">
            <h3>
              {analyticsOnly ? "Dərman üzrə bildirişlər" : "Son bildirişlər"}
            </h3>
            {!analyticsOnly && (
              <Link to="/cms/reports">
                Hamısına bax
                <ChevronRight size={15} />
              </Link>
            )}
          </div>
          {analyticsOnly ? (
            <div className="panel-body">
              {Object.entries(stats.by_drug).length ? (
                Object.entries(stats.by_drug).map(([name, n]) => (
                  <div className="settings-row" key={name}>
                    <span>{name}</span>
                    <Badge tone={n === null ? "amber" : "mint"}>
                      {n === null ? "Gizlədilib (n < 5)" : n}
                    </Badge>
                  </div>
                ))
              ) : (
                <Empty />
              )}
              <div className="notice amber">
                Paylar bildirişlərə nisbətdir, insidens və ya fərdi risk deyil.
              </div>
            </div>
          ) : reports.length ? (
            <ReportTable reports={reports.slice(0, 6)} />
          ) : (
            <Empty title="Hələ bildiriş yoxdur">
              Pasiyent tətbiqində göndərilən bildirişlər burada görünəcək.
            </Empty>
          )}
          <div className="panel-body">
            <h3>Status üzrə bildirişlər</h3>
            <div className="chart">
              {Object.entries(stats.by_status).map(([label, n]) => (
                <div className="chart-col" key={label}>
                  <span>{n}</span>
                  <div style={{ height: Math.max(3, Math.min(160, n * 20)) }} />
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <small className="muted">
              Bildiriş sayı, insidens deyil. Yalnız lokal demo məlumat.
            </small>
          </div>
        </div>
        <section className="panel panel-body">
          <h3>Sistem</h3>
          {[
            ["SQLite saxlama", "Aktiv"],
            ["Rəsmi mənbə", "Qoşulmayıb"],
            ["AI normallaşdırma", "Qoşulmayıb"],
            ["AEM inteqrasiyası", "Planlaşdırılır"],
          ].map(([t, s]) => (
            <div className="system-item" key={t}>
              <span>{t}</span>
              <Badge tone={s === "Aktiv" ? "mint" : "amber"}>{s}</Badge>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
function ReportTable({ reports }: { reports: Report[] }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Dərman</th>
            <th>Ciddilik</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id}>
              <td>
                <Link to={"/cms/reports/" + r.id}>{r.id}</Link>
              </td>
              <td>{r.drug_name}</td>
              <td>{r.severity}</td>
              <td>
                <Badge tone={r.status === "Bağlanıb" ? "mint" : "amber"}>
                  {r.status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function CmsReports() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const { data, error, reload } = useLoad(() => api<Report[]>("/reports"));
  const rows = data?.filter(
    (r) =>
      (!status || r.status === status) &&
      `${r.id} ${r.drug_name} ${r.symptoms.join(" ")}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Bildirişlər</h1>
          <p>Ekspert növbəsi · {data?.length || 0} sintetik bildiriş</p>
        </div>
      </div>
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Dərman və ya bildiriş ID"
        />
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {[
            "",
            "Yeni",
            "Ekspert baxışında",
            "Əlavə məlumat tələb olunur",
            "Bağlanıb",
          ].map((s) => (
            <option value={s} key={s}>
              {s || "Bütün statuslar"}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : rows?.length ? (
        <div className="panel">
          <ReportTable reports={rows} />
        </div>
      ) : (
        <Empty title="Bildiriş tapılmadı" />
      )}
    </>
  );
}
export function CmsReportDetail() {
  const { id } = useParams();
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const { data, error, reload } = useLoad(
    () => api<Report>("/reports/" + id),
    [id],
  );
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <div className="page-heading">
        <div>
          <Link className="back-link" to="/cms/reports">
            Bildirişlər
          </Link>
          <h1>{data.id}</h1>
          <p>Sintetik bildiriş · səbəb-nəticə əlaqəsi təsdiqlənməyib</p>
        </div>
        <Badge tone="amber">{data.status}</Badge>
      </div>
      <div className="dashboard-grid">
        <section className="panel panel-body">
          <h2>{data.drug_name}</h2>
          <dl>
            {[
              ["Simptomlar", data.symptoms.join(", ")],
              ["Doza", data.dose],
              ["Başlama", data.started_at],
              ["Simptom başlanğıcı", data.onset_at],
              ["Ciddilik", data.severity],
              ["Nəticə", data.outcome],
              ["Digər dərmanlar", data.other_drugs || "Yoxdur"],
              ["Əlavə məlumat", data.notes || "—"],
            ].map(([k, v]) => (
              <div className="dl-row" key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <form
          className="panel panel-body"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            setSaveError("");
            try {
              await api("/reports/" + id, {
                method: "PATCH",
                body: JSON.stringify({ status: status || data.status }),
              });
              setSaved(true);
              reload();
            } catch (e) {
              setSaveError((e as Error).message);
            } finally {
              setSaving(false);
            }
          }}
        >
          <h3>Ekspert baxışı</h3>
          <Field label="Status">
            <select
              value={status || data.status}
              onChange={(e) => {
                setStatus(e.target.value);
                setSaved(false);
              }}
            >
              {[
                "Yeni",
                "Ekspert baxışında",
                "Əlavə məlumat tələb olunur",
                "Bağlanıb",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <div className="notice amber">
            Qərar audit jurnalına yazılır. Status pasiyent tətbiqində yenilənir.
          </div>
          {saveError && <ErrorBox error={saveError} />}
          <button className="btn full" disabled={saving}>
            {saving ? "Saxlanılır…" : "Statusu saxla"}
          </button>
          {saved && (
            <p role="status" className="saved">
              Yadda saxlanıldı
            </p>
          )}
        </form>
      </div>
    </>
  );
}
export function CmsDrugs() {
  const [q, setQ] = useState(
    new URLSearchParams(location.search).get("q") || "",
  );
  const [editing, setEditing] = useState<Drug | Partial<Drug> | null>(null);
  const [offset, setOffset] = useState(0);
  const { data, error, reload } = useLoad(
    () =>
      api<CatalogPage>(
        "/catalog?limit=30&offset=" + offset + "&q=" + encodeURIComponent(q),
      ),
    [q, offset],
  );
  const rows = data?.items;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dərman kataloqu</h1>
          <p>
            {data?.total || 0} qeyd ·{" "}
            {data?.source === "pharma.az"
              ? "pharma.az kataloqu"
              : "demo kataloq"}
          </p>
        </div>
        {getAuth()?.role === "admin" && (
          <button
            className="btn small"
            onClick={() =>
              setEditing({
                form: "Tablet",
                route: "peroral",
                status: "Qaralama",
                revision: "2026-11-28",
              })
            }
          >
            <Plus size={17} />
            Yeni dərman
          </button>
        )}
      </div>
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={(v) => {
            setOffset(0);
            setQ(v);
          }}
          placeholder="Ad, maddə və ya ATC kodu"
        />
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : !rows?.length ? (
        <Empty />
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Dərman",
                  "Təsiredici maddə",
                  "Forma",
                  "ATC",
                  "Təlimat revizyası",
                  "Status",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td>
                    <button
                      className="text-btn table-link"
                      onClick={() =>
                        d.source === "pharma.az"
                          ? window.open(
                              "/app/drugs/" + d.id,
                              "_blank",
                              "noopener,noreferrer",
                            )
                          : setEditing(d)
                      }
                    >
                      {d.name}
                    </button>
                  </td>
                  <td className="description-cell">
                    {d.substance || "Mənbə kartında"}
                  </td>
                  <td className="description-cell">
                    {d.form || "Mənbə kartında"}
                  </td>
                  <td>{d.atc}</td>
                  <td>{d.revision}</td>
                  <td>
                    <Badge tone={d.status === "Dərc edilib" ? "mint" : "amber"}>
                      {d.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="table-foot">
            {offset + 1}–{offset + rows.length} / {data.total} ·{" "}
            {data.source === "pharma.az" ? "pharma.az" : "demo"}
          </div>
        </div>
      )}
      {!!data && data.total > 30 && (
        <div className="pagination">
          <button
            className="btn secondary small"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - 30))}
          >
            Əvvəlki
          </button>
          <span>
            {offset + 1}–{Math.min(offset + 30, data.total)} / {data.total}
          </span>
          <button
            className="btn secondary small"
            disabled={offset + 30 >= data.total}
            onClick={() => setOffset(offset + 30)}
          >
            Növbəti
          </button>
        </div>
      )}
      {editing && (
        <DrugEditor
          item={editing}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
function DrugEditor({
  item,
  close,
  saved,
}: {
  item: Partial<Drug>;
  close: () => void;
  saved: () => void;
}) {
  const [form, setForm] = useState(item);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const admin = getAuth()?.role === "admin";
  return (
    <Modal onClose={close}>
      <form
        className="modal panel"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await api("/drugs" + (item.id ? "/" + item.id : ""), {
              method: item.id ? "PUT" : "POST",
              body: JSON.stringify(form),
            });
            saved();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="page-heading">
          <h2>{item.id ? "Dərman redaktəsi" : "Yeni dərman"}</h2>
          <button
            className="icon-button"
            aria-label="Bağla"
            type="button"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {[
          ["name", "Dərman adı"],
          ["substance", "Təsiredici maddə"],
          ["atc", "ATC kodu"],
          ["category", "ATC qrupu"],
          ["revision", "Təlimat revizyası"],
        ].map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              required
              disabled={!admin}
              type={key === "revision" ? "date" : "text"}
              value={String(form[key as keyof Drug] || "")}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </Field>
        ))}
        <Field label="Forma">
          <select
            disabled={!admin}
            value={form.form}
            onChange={(e) => setForm({ ...form, form: e.target.value })}
          >
            {["Tablet", "Kapsul", "Məhlul"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            disabled={!admin}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {[
              "Dərc edilib",
              "Qaralama",
              "Mənbə yenilənir",
              "Revizya köhnədir",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        {error && <ErrorBox error={error} />}
        <div className="actions">
          {admin && (
            <button className="btn" disabled={busy}>
              {busy ? "Saxlanılır…" : "Yadda saxla"}
            </button>
          )}
          <button type="button" className="btn secondary" onClick={close}>
            Bağla
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function CmsResource() {
  const { section = "sources" } = useParams();
  const title = cmsNav.find((n) => n[0] === section)?.[1] || section;
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Partial<RecordItem> | null>(null);
  const { data, error, reload } = useLoad(
    () => api<RecordItem[]>("/cms/" + section),
    [section],
  );
  const role = getAuth()?.role;
  const editable =
    role === "admin" ||
    (role === "expert" && ["signals", "observations"].includes(section));
  const canCreate =
    (role === "admin" && !["system", "integrations"].includes(section)) ||
    (role === "doctor" && section === "observations");
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>Sintetik demo məlumat · {data?.length || 0} qeyd</p>
        </div>
        {canCreate && (
          <button
            className="btn small"
            onClick={() =>
              setEditing({
                name: "",
                type: section === "observations" ? "Klinik müşahidə" : "Qeyd",
                status: "Qaralama",
                detail: "",
              })
            }
          >
            <Plus size={17} />
            Yeni qeyd
          </button>
        )}
      </div>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Ad və ya qeyd ID" />
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Qeyd</th>
                <th>Növ</th>
                <th>Status</th>
                <th>Məlumat</th>
              </tr>
            </thead>
            <tbody>
              {data
                .filter((r) =>
                  `${r.name} ${r.id}`.toLowerCase().includes(q.toLowerCase()),
                )
                .map((r) => (
                  <tr key={r.id}>
                    <td>
                      <button
                        className="text-btn table-link"
                        onClick={() => setEditing(r)}
                      >
                        {r.name}
                      </button>
                      <small>{r.id}</small>
                    </td>
                    <td>{r.type}</td>
                    <td>
                      <Badge
                        tone={
                          ["Aktiv", "Dərc edilib"].includes(r.status)
                            ? "mint"
                            : "amber"
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="description-cell">{r.detail}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!data.length && <Empty />}
        </div>
      )}
      {section === "integrations" && (
        <div className="notice amber">
          Xarici xidmətlər qoşulmayıb. Status redaktəsi real inteqrasiya
          yaratmır.
        </div>
      )}
      {editing && (
        <RecordEditor
          key={section}
          item={editing}
          section={section}
          editable={editing.id ? editable : !!canCreate}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
function RecordEditor({
  item,
  section,
  editable,
  close,
  saved,
}: {
  item: Partial<RecordItem>;
  section: string;
  editable: boolean;
  close: () => void;
  saved: () => void;
}) {
  const [form, setForm] = useState(item);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={close}>
      <form
        className="modal panel"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await api("/cms/" + section + (item.id ? "/" + item.id : ""), {
              method: item.id ? "PUT" : "POST",
              body: JSON.stringify(form),
            });
            saved();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="page-heading">
          <h2>{item.id || "Yeni qeyd"}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Bağla"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {[
          ["name", "Ad"],
          ["type", "Növ"],
          ["status", "Status"],
          ["detail", "Məzmun / qeyd"],
        ].map(([key, label]) => (
          <Field key={key} label={label}>
            {key === "detail" ? (
              <textarea
                disabled={!editable}
                rows={6}
                maxLength={5000}
                value={form.detail || ""}
                onChange={(e) => setForm({ ...form, detail: e.target.value })}
              />
            ) : (
              <input
                disabled={!editable}
                required
                maxLength={key === "name" ? 250 : 100}
                value={form[key as keyof RecordItem] || ""}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            )}
          </Field>
        ))}
        {section === "observations" && (
          <div className="notice amber">
            Pasiyentin adını və ya identifikatorunu yazmayın.
          </div>
        )}
        {error && <ErrorBox error={error} />}
        <div className="actions">
          {editable && (
            <button className="btn" disabled={busy}>
              {busy ? "Saxlanılır…" : "Yadda saxla"}
            </button>
          )}
          <button type="button" className="btn secondary" onClick={close}>
            Bağla
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function CmsAudit() {
  const [q, setQ] = useState("");
  const { data, error } = useLoad(() =>
    api<
      {
        id: number;
        actor: string;
        action: string;
        reference: string;
        created_at: string;
      }[]
    >("/audit"),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Audit jurnalı</h1>
          <p>Yalnız əlavə olunan qeydlər · hərəkət və istinad</p>
        </div>
        <button
          className="btn secondary small"
          disabled={!data}
          onClick={() => download("medsafe-audit.json", data)}
        >
          <Download size={17} />
          İxrac
        </button>
      </div>
      <div className="toolbar">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="İstifadəçi, hərəkət və ya qeyd ID"
        />
      </div>
      {error ? (
        <ErrorBox error={error} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Vaxt</th>
                <th>İstifadəçi</th>
                <th>Hərəkət</th>
                <th>Qeyd</th>
              </tr>
            </thead>
            <tbody>
              {data
                .filter((r) =>
                  `${r.actor} ${r.action} ${r.reference}`
                    .toLowerCase()
                    .includes(q.toLowerCase()),
                )
                .map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.created_at).toLocaleString("az-AZ")}</td>
                    <td>{r.actor}</td>
                    <td>{r.action}</td>
                    <td>{r.reference}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="notice amber">
        Bütövlük yoxlaması planlaşdırılır. Bu lokal demo jurnal kriptoqrafik
        olaraq dəyişməz deyil.
      </div>
    </>
  );
}
export function CmsUsers() {
  const { data, error } = useLoad(() =>
    api<{ id: string; name: string; role: string; status: string }[]>("/users"),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>İstifadəçilər</h1>
          <p>Demo rolları · icazələr server tərəfində yoxlanılır</p>
        </div>
      </div>
      {error ? (
        <ErrorBox error={error} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>İstifadəçi</th>
                <th>Rol</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.role}</td>
                  <td>
                    <Badge>{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="notice amber">
        Bu versiyada SMS, 2FA və əməkdaş dəvətləri qoşulmayıb. Demo rolları
        yalnız lokal sınaq üçündür.
      </div>
    </>
  );
}
