import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Users,
  Stethoscope,
  Sparkles,
  ClipboardList,
  Layers,
  ShieldCheck,
  BarChart3,
  ChevronRight,
  Lock,
  FileCheck,
  FileText,
  History,
  User,
  ClipboardCheck,
} from "lucide-react";
import { Brand, DemoBanner, SearchBox } from "./components";
const steps = [
  {
    icon: FileText,
    title: "Bildiriş",
    text: "Pasiyent və ya həkim dərman, doza, başlanğıc vaxtı və simptomları strukturlaşdırılmış formada qeyd edir.",
  },
  {
    icon: Sparkles,
    title: "Normallaşdırma",
    text: "AI təkrarlanan bildirişləri və terminologiyanı uyğunlaşdırmağa kömək edir — qərar vermir.",
  },
  {
    icon: ClipboardCheck,
    title: "Ekspert baxışı",
    text: "İxtisaslı ekspertlər mümkün siqnalları qiymətləndirir və qərarı sənədləşdirir.",
  },
  {
    icon: BarChart3,
    title: "Aqreqat analitika",
    text: "Tədqiqatçılar yalnız icazəli, kiçik qrupları gizlədilmiş aqreqat məlumatları görür.",
  },
];
export function Landing() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  return (
    <>
      <DemoBanner />
      <header className="landing-nav">
        <Brand />
        <nav>
          <Link to="/app/drugs">Dərman axtarışı</Link>
          <a href="#how-it-works">Necə işləyir</a>
          <a href="#roles">Həkimlər üçün</a>
          <a href="#roles">Tədqiqatçılar üçün</a>
          <a href="#privacy">Məxfilik</a>
        </nav>
        <div className="actions">
          <Link to="/login">Daxil ol</Link>
          <Link className="btn small" to="/app/report">
            Reaksiya bildir
          </Link>
        </div>
      </header>
      <main>
        <section className="hero" id="hero">
          <div className="hero-rings" />
          <div className="hero-copy">
            <span className="eyebrow">Rəqəmsal farmakonəzarət platforması</span>
            <h1>
              Dərman təhlükəsizliyi
              <br />
              real istifadə şəraitində.
            </h1>
            <p>
              Rəsmi dərman təlimatlarını axtarın, şübhəli əlavə reaksiyaları
              strukturlaşdırılmış şəkildə bildirin. Bildirişlər ixtisaslı
              ekspertlər tərəfindən nəzərdən keçirilən sübuta çevrilir.
            </p>
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Dərman adı və ya təsiredici maddə, məs. amoksisillin"
              onSubmit={() =>
                navigate("/app/drugs?q=" + encodeURIComponent(query))
              }
            />
            <div className="hero-bottom">
              <Link className="btn outline-light small" to="/app/report">
                <ClipboardList size={15} />
                Şübhəli reaksiyanı bildirin
              </Link>
              <a href="tel:103">Təcili hallarda: 103</a>
            </div>
          </div>
          <div className="preview-card">
            <div className="preview-head">
              <div>
                <h3>Amoksisillin 500 mq</h3>
                <small>Kapsul · peroral · sintetik kataloq qeydi</small>
              </div>
              <span className="badge amber">DEMO</span>
            </div>
            {[
              {
                icon: BookOpen,
                label: "Rəsmi təlimat",
                sub: "Mənbə: nümunə · revizya 2026-03",
                tag: "RƏSMİ",
                tone: "mint",
              },
              {
                icon: User,
                label: "Pasiyent bildirişləri",
                sub: "42 bildiriş (demo) — risk göstəricisi deyil",
                tag: "PASİYENT",
                tone: "mint",
              },
              {
                icon: Stethoscope,
                label: "Həkim müşahidələri",
                sub: "9 müşahidə (demo)",
                tag: "HƏKİM",
                tone: "mint",
              },
              {
                icon: Sparkles,
                label: "AI tərəfindən seçilmiş mümkün siqnal",
                sub: "Ekspert qiymətləndirməsində",
                tag: "SİQNAL",
                tone: "orange",
              },
            ].map((item) => (
              <Link
                to="/app/drugs/amoxicillin"
                className="preview-row"
                key={item.tag}
              >
                <span className={"icon-tile " + item.tone}>
                  <item.icon size={22} />
                  <small>{item.tag}</small>
                </span>
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.sub}</small>
                </span>
                <ChevronRight size={15} />
              </Link>
            ))}
            <div className="preview-foot">
              Bildiriş sayı səbəb-nəticə əlaqəsini sübut etmir.
            </div>
          </div>
        </section>
        <section className="landing-section" id="how-it-works">
          <div className="section-heading">
            <span>Necə işləyir</span>
            <h2>Real müşahidədən nəzərdən keçirilmiş sübuta</h2>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <article key={s.title}>
                <div className="step-top">
                  <span className="icon-tile">
                    <s.icon size={24} />
                  </span>
                  <span>0{i + 1}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="roles" id="roles">
          <div>
            <span>Kimlər üçün?</span>
            <h2>Hər rol üçün ayrı, icazəyə əsaslanan iş sahəsi</h2>
            <p>
              Hər istifadəçi yalnız öz vəzifəsi üçün lazım olan məlumatı görür.
            </p>
          </div>
          <div className="role-list">
            {[
              [
                "Pasiyentlər",
                "Rəsmi təlimatları oxuyun, reaksiyanı bildirin, öz bildirişlərinizin statusunu izləyin.",
              ],
              [
                "Həkimlər",
                "Təyin edilmiş qeydlər üzrə klinik müşahidələri strukturlaşdırılmış formada daxil edin.",
              ],
              [
                "Ekspertlər",
                "Növbə, təkrar təklifləri və sübut əsasında siqnalları qiymətləndirin.",
              ],
              [
                "Əczaçılıq və tədqiqat",
                "Metodologiya və məhdudiyyətlərlə birlikdə yalnız aqreqat göstəricilər.",
              ],
            ].map(([title, txt], i) => (
              <Link key={title} to={i === 0 ? "/app/drugs" : "/login"}>
                {i === 0 ? (
                  <User size={26} />
                ) : i === 1 ? (
                  <Stethoscope size={26} />
                ) : i === 2 ? (
                  <ClipboardCheck size={26} />
                ) : (
                  <BarChart3 size={26} />
                )}
                <div>
                  <h3>{title}</h3>
                  <p>{txt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="landing-section trust" id="privacy">
          <div className="section-heading">
            <span>Etibar və məxfilik</span>
            <h2>Etibar dizayn mərhələsində qurulur, sonradan əlavə edilmir.</h2>
          </div>
          <div className="trust-grid">
            {[
              {
                icon: Lock,
                title: "Məlumatların minimallaşdırılması",
                text: "Yalnız zəruri məlumat toplanır; şəxsiyyət və klinik məzmun ayrı saxlanılır.",
              },
              {
                icon: FileCheck,
                title: "Mənbə şəffaflığı",
                text: "Rəsmi təlimat hər zaman mənbə və revizya tarixi ilə göstərilir.",
              },
              {
                icon: History,
                title: "Audit izi",
                text: "Giriş və qərarlar audit qeydlərində izlənilir. Bütövlük yoxlaması planlaşdırılır.",
              },
            ].map((t) => (
              <article key={t.title}>
                <t.icon size={25} />
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <span>
          © 2026 MEDSAFE · Konsept. Tənzimləyici orqan deyil, tibbi məsləhəti
          əvəz etmir.
        </span>
        <div>
          <Link to="/privacy">Məxfilik</Link>
          <Link to="/terms">İstifadə şərtləri</Link>
          <Link to="/login">CMS</Link>
        </div>
      </footer>
    </>
  );
}
