import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Search,
  ClipboardList,
  Bell,
  Stethoscope,
  Sparkles,
  BarChart3,
  Settings,
  User,
  Plus,
  BookOpen,
  ChevronLeft,
  LogOut,
} from "lucide-react";
import {
  api,
  download,
  ensurePatient,
  getAuth,
  saveAuth,
  type Drug,
  type CatalogPage,
  type Report,
} from "./api";
import {
  Badge,
  Brand,
  DemoBanner,
  DrugRow,
  Empty,
  ErrorBox,
  Loading,
  SearchBox,
  Urgent,
  useLoad,
} from "./components";
import { SourceDrugInfo } from "./SourceDrugInfo";
const patientNav = [
  ["/app/drugs", "Dərman axtarışı", Search],
  ["/app/report", "Reaksiya bildir", ClipboardList],
  ["/app/reports", "Bildirişlərim", Bell],
  ["/app/profile", "Profil və məxfilik", User],
] as const;
export function PatientShell() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav>
          {patientNav.map(([url, label, Icon]) => (
            <NavLink key={url} to={url}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          <div className="nav-divider" />
          <Link to="/cms/observations">
            <Stethoscope size={18} />
            Klinik müşahidələr
          </Link>
          <Link to="/cms/signals">
            <Sparkles size={18} />
            Ekspert növbəsi
          </Link>
          <Link to="/cms/analytics">
            <BarChart3 size={18} />
            Aqreqat analitika
          </Link>
          <Link to="/cms">
            <Settings size={18} />
            İdarəetmə
          </Link>
        </nav>
        <div className="persona">
          <small>DEMO PERSONA</small>
          <strong>Pasiyent (sintetik)</strong>
        </div>
      </aside>
      <div className="app-main">
        <DemoBanner />
        <header className="app-topbar">
          <Link to="/app/drugs">Dərman axtarışı</Link>
          <span className="topbar-note">
            pharma.az kataloqu · demo bildirişlər
          </span>
          <Link to="/app/profile" className="avatar" aria-label="Profil">
            P
          </Link>
        </header>
        <div className="app-content">
          <Outlet />
        </div>
      </div>
      <nav className="bottom-nav">
        {patientNav.map(([url, label, Icon]) => (
          <NavLink to={url} key={url}>
            <Icon size={21} />
            <span>
              {label
                .replace("Dərman axtarışı", "Dərmanlar")
                .replace("Profil və məxfilik", "Profil")}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
export function Drugs() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [form, setForm] = useState("");
  const [offset, setOffset] = useState(0);
  const { data, error, reload } = useLoad(
    () =>
      api<CatalogPage>(
        "/catalog?limit=30&offset=" +
          offset +
          "&q=" +
          encodeURIComponent(query) +
          "&form=" +
          encodeURIComponent(form),
      ),
    [query, form, offset],
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dərmanlar</h1>
          <p>Dərman kataloqu · mənbə: pharma.az</p>
        </div>
        <Link
          className="btn round"
          aria-label="Reaksiya bildir"
          to="/app/report"
        >
          <Plus />
        </Link>
      </div>
      <SearchBox
        placeholder="Dərman adı və ya istehsalçı"
        value={query}
        onChange={(v) => {
          setOffset(0);
          setParams(v ? { q: v } : {});
        }}
      />
      <div className="filters">
        {(data?.source === "pharma.az" ? [""] : ["", "Kapsul", "Tablet"]).map(
          (f) => (
            <button
              className={"chip " + (form === f ? "selected" : "")}
              onClick={() => {
                setOffset(0);
                setForm(f);
              }}
              key={f}
            >
              {f || "Hamısı"}
            </button>
          ),
        )}
      </div>
      <Link to="/app/report" className="report-banner">
        <ClipboardList size={25} />
        <span>
          <strong>Reaksiya hiss etdiniz?</strong>
          <small>Şübhəli reaksiyanı bildirin · 4 addım</small>
        </span>
        <Plus size={20} />
      </Link>
      <div className="section-label">
        {data?.total || 0} nəticə ·{" "}
        {data?.source === "pharma.az" ? "pharma.az kataloqu" : "demo kataloq"}
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length ? (
        <div className="drug-list">
          {data.items.map((d) => (
            <DrugRow drug={d} key={d.id} />
          ))}
        </div>
      ) : (
        <Empty title="Heç nə tapılmadı">
          Yazılışı yoxlayın və ya təsiredici maddə ilə axtarın.
          <button
            className="text-btn"
            onClick={() => {
              setParams({});
              setForm("");
            }}
          >
            Axtarışı təmizlə
          </button>
        </Empty>
      )}
      {data && data.total > 30 && (
        <div className="pagination">
          <button
            className="btn secondary small"
            disabled={offset === 0}
            onClick={() => {
              setOffset(Math.max(0, offset - 30));
              window.scrollTo(0, 0);
            }}
          >
            Əvvəlki
          </button>
          <span>
            {offset + 1}–{Math.min(offset + 30, data.total)} / {data.total}
          </span>
          <button
            className="btn secondary small"
            disabled={offset + 30 >= data.total}
            onClick={() => {
              setOffset(offset + 30);
              window.scrollTo(0, 0);
            }}
          >
            Növbəti
          </button>
        </div>
      )}
      <p className="muted demo-note">
        Kataloq: pharma.az · fərqli qeydiyyatlar ayrı qeydlərdir
      </p>
    </>
  );
}
export function DrugDetail() {
  const { id } = useParams();
  const [tab, setTab] = useState(0);
  const {
    data: d,
    error,
    reload,
  } = useLoad(() => api<Drug>("/drugs/" + id), [id]);
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!d) return <Loading />;
  return (
    <>
      <Link className="back-link" to="/app/drugs">
        <ChevronLeft size={17} />
        Dərman axtarışı
      </Link>
      <div className="detail-grid">
        <div>
          <div className="page-heading drug-heading">
            <div>
              <div className="badges">
                <Badge tone={d.source === "pharma.az" ? "mint" : "amber"}>
                  {d.source === "pharma.az"
                    ? "Mənbə: pharma.az"
                    : "Sintetik kataloq qeydi"}
                </Badge>
                <Badge>{d.category}</Badge>
              </div>
              <h1>{d.name}</h1>
              <p>
                {d.source === "pharma.az"
                  ? d.manufacturer
                  : `${d.form} · ${d.route} · Təsiredici maddə: ${d.substance}`}
              </p>
            </div>
            <Link className="btn small" to={"/app/report?drug=" + d.id}>
              <ClipboardList size={16} />
              Reaksiya bildir
            </Link>
          </div>
          <div className="tabs">
            {[
              "Rəsmi təlimat",
              "Pasiyent bildirişləri",
              "Həkim müşahidələri",
              "Mümkün siqnallar",
            ].map((t, i) => (
              <button
                key={t}
                className={tab === i ? "active" : ""}
                onClick={() => setTab(i)}
              >
                {t}
              </button>
            ))}
          </div>
          <section className="panel official-card">
            {tab === 0 && d.source === "pharma.az" ? (
              <SourceDrugInfo drug={d} retry={reload} />
            ) : tab === 0 ? (
              <>
                <div className="source-strip">
                  <BookOpen size={16} />
                  <strong>Rəsmi təlimat</strong>
                  <span>Mənbə: Nümunə mənbə (demo)</span>
                  <span>Revizya: {d.revision}</span>
                </div>
                <div className="panel-body">
                  <h3>Göstərişlər</h3>
                  <p>
                    Təlimatda göstərilən göstərişlər — dəqiq mətn rəsmi mənbədən
                    götürülməlidir.
                  </p>
                  <h3>Əks-göstərişlər</h3>
                  <p>
                    Bu sintetik kataloq qeydində təsdiqlənmiş rəsmi təlimat
                    yoxdur.
                  </p>
                  <h3>Təlimatda qeyd olunan əlavə təsirlər</h3>
                  {d.id === "amoxicillin" ? (
                    <ul className="teal-list">
                      <li>Mədə-bağırsaq pozuntuları (nümunə)</li>
                      <li>Dəri səpgisi (nümunə)</li>
                      <li>Allergik reaksiyalar (nümunə)</li>
                    </ul>
                  ) : (
                    <p>Rəsmi mənbə qoşulduqdan sonra göstəriləcək.</p>
                  )}
                  <div className="notice mint">
                    <BookOpen size={20} />
                    <p>
                      Bu məlumat maarifləndirici xarakter daşıyır. Dərmanı
                      dayandırmazdan və ya dozanı dəyişməzdən əvvəl həkiminizlə
                      məsləhətləşin.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="panel-body">
                <h2>
                  {
                    [
                      "",
                      "Pasiyent bildirişləri",
                      "Həkim müşahidələri",
                      "Mümkün siqnallar",
                    ][tab]
                  }
                </h2>
                <div className="notice amber">
                  {tab === 3 && d.id === "amoxicillin"
                    ? "Ekspert qiymətləndirməsində · səbəb-nəticə əlaqəsi təsdiqlənməyib."
                    : "Yalnız sintetik nümunələr. Fərdi bildirişlər və şəxsi məlumat açıq göstərilmir."}
                </div>
                <p>
                  {tab === 3 && d.id === "amoxicillin"
                    ? "SIG-0042 (demo) · Gecikmiş dəri reaksiyalarının bildiriş qruplaşması."
                    : "Bildiriş sayı risk göstəricisi deyil. Bu məlumat klinik nəticə çıxarmaq üçün istifadə edilmir."}
                </p>
              </div>
            )}
          </section>
        </div>
        <aside className="detail-aside">
          <section className="panel panel-body">
            <h3>
              <UsersIcon />
              Real dünya müşahidələri
            </h3>
            <div className="stat-pair">
              <div>
                <b>{d.id === "amoxicillin" ? "42" : "—"}</b>
                <span>Pasiyent bildirişi</span>
              </div>
              <div>
                <b>{d.id === "amoxicillin" ? "9" : "—"}</b>
                <span>Həkim müşahidəsi</span>
              </div>
            </div>
            {d.id === "amoxicillin" ? (
              <>
                <p className="muted">
                  Ən çox bildirilən simptomlar (bildirişlərin payı, n=42, demo)
                </p>
                {[
                  ["Dəri səpgisi", 38],
                  ["Ürəkbulanma", 26],
                  ["İshal", 19],
                  ["Digər", 17],
                ].map(([label, n]) => (
                  <div className="symptom-bar" key={label}>
                    <div>
                      <span>{label}</span>
                      <span>{n}%</span>
                    </div>
                    <progress value={n} max="100" />
                  </div>
                ))}
              </>
            ) : (
              <p className="muted">Bu dərman üçün müşahidə nümunəsi yoxdur.</p>
            )}
            <small>Paylar yayılma tezliyi və ya fərdi risk deyil.</small>
          </section>
          {d.id === "amoxicillin" && (
            <section className="panel panel-body">
              <h3>
                <Sparkles size={18} />
                Mümkün siqnal
              </h3>
              <Badge tone="amber">Ekspert qiymətləndirməsində</Badge>
              <p>
                AI tərəfindən seçilmiş mümkün siqnal: gecikmiş dəri
                reaksiyalarının bildiriş qruplaşması. Səbəb-nəticə əlaqəsi
                təsdiqlənməyib.
              </p>
              <small>SIG-0042 (demo)</small>
            </section>
          )}
          <Urgent />
        </aside>
      </div>
    </>
  );
}
function UsersIcon() {
  return <User size={18} />;
}
export function Reports() {
  const [filter, setFilter] = useState("");
  const { data, error, reload } = useLoad(async () => {
    await ensurePatient();
    return api<Report[]>("/reports");
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Bildirişlərim</h1>
          <p>Şəxsi məlumat yalnız sizə görünür</p>
        </div>
        <Link className="btn small" to="/app/report">
          <Plus size={18} />
          Reaksiya bildir
        </Link>
      </div>
      <div className="filters">
        {["", "Ekspert baxışında", "Bağlanıb"].map((f) => (
          <button
            key={f}
            className={"chip " + (filter === f ? "selected" : "")}
            onClick={() => setFilter(f)}
          >
            {f || "Hamısı"}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorBox error={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : !data.filter((r) => !filter || r.status === filter).length ? (
        <Empty title="Bildiriş yoxdur">
          <Link className="text-btn" to="/app/report">
            İlk reaksiyanı bildirin
          </Link>
        </Empty>
      ) : (
        <div className="reports-list">
          {data
            .filter((r) => !filter || r.status === filter)
            .map((r) => (
              <Link
                to={"/app/reports/" + r.id}
                key={r.id}
                className="panel report-row"
              >
                <small>{r.id} · demo</small>
                <h3>{r.drug_name}</h3>
                <p>
                  {r.symptoms.join(", ")} · {r.onset_at}
                </p>
                <Badge tone={r.status === "Bağlanıb" ? "mint" : "amber"}>
                  {r.status}
                </Badge>
              </Link>
            ))}
        </div>
      )}
    </>
  );
}
export function ReportDetail() {
  const { id } = useParams();
  const { data, error } = useLoad(async () => {
    await ensurePatient();
    const [report, timeline] = await Promise.all([
      api<Report>("/reports/" + id),
      api<{ action: string; created_at: string }[]>(
        "/reports/" + id + "/timeline",
      ),
    ]);
    return { report, timeline };
  }, [id]);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const r = data.report;
  return (
    <div className="narrow">
      <Link className="back-link" to="/app/reports">
        <ChevronLeft size={18} />
        Bildirişlərim
      </Link>
      <h1>{r.drug_name}</h1>
      <p className="muted">{r.id} · demo</p>
      <Badge>{r.status}</Badge>
      <section className="panel panel-body timeline">
        {data.timeline.map((t, i) => (
          <div className="timeline-row" key={i}>
            <span className="timeline-dot" />
            <div>
              <strong>{t.action}</strong>
              <small>{new Date(t.created_at).toLocaleString("az-AZ")}</small>
            </div>
          </div>
        ))}
      </section>
      <section className="panel panel-body">
        <h3>Bildiriş detalı</h3>
        <dl>
          <dt>Simptomlar</dt>
          <dd>{r.symptoms.join(", ")}</dd>
          <dt>Başlanğıc</dt>
          <dd>{r.onset_at}</dd>
          <dt>Ciddilik</dt>
          <dd>{r.severity}</dd>
          <dt>Nəticə</dt>
          <dd>{r.outcome}</dd>
          <dt>Doza</dt>
          <dd>{r.dose}</dd>
        </dl>
      </section>
      <Urgent />
    </div>
  );
}
export function Profile() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="narrow">
      <h1>Profil və məxfilik</h1>
      <section className="panel panel-body">
        <div className="profile-head">
          <span className="avatar large">P</span>
          <div>
            <h2>Pasiyent (demo)</h2>
            <p>Sintetik demo hesab · şəxsi məlumat tələb olunmur</p>
          </div>
        </div>
        <div className="settings-row">
          <span>Dil</span>
          <strong>Azərbaycan</strong>
        </div>
        <div className="settings-row">
          <span>Mühit</span>
          <Badge>Demo</Badge>
        </div>
        <button
          className="settings-row"
          onClick={async () => {
            try {
              await ensurePatient();
              download("medsafe-data.json", await api("/me/export"));
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Məlumatımı yüklə
          <ChevronLeft className="rotate" size={18} />
        </button>
        <Link className="settings-row" to="/privacy">
          Məxfilik bildirişi
          <ChevronLeft className="rotate" size={18} />
        </Link>
        <button
          className="settings-row"
          onClick={async () => {
            if (getAuth())
              await api("/auth/logout", { method: "POST" }).catch(() => {});
            saveAuth(null);
            navigate("/");
          }}
        >
          <span>
            <LogOut size={16} />
            Çıxış
          </span>
        </button>
        <button
          className="text-btn danger-text"
          onClick={() => setConfirm(true)}
        >
          Demo hesabı sil
        </button>
        {confirm && (
          <div className="notice danger">
            <div>
              <p>
                Hesabınız və bildirişləriniz silinəcək. Bu əməliyyat geri
                qaytarılmır.
              </p>
              <button
                className="btn danger-btn"
                onClick={async () => {
                  try {
                    await ensurePatient();
                    await api("/me", { method: "DELETE" });
                    saveAuth(null);
                    navigate("/");
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Silməni təsdiqlə
              </button>
              <button className="text-btn" onClick={() => setConfirm(false)}>
                Ləğv et
              </button>
            </div>
          </div>
        )}
        {error && <ErrorBox error={error} />}
      </section>
    </div>
  );
}
