import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
} from "react-router-dom";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource/figtree/700.css";
import "@fontsource/figtree/800.css";
import "@fontsource/inter/latin-ext-400.css";
import "@fontsource/inter/latin-ext-500.css";
import "@fontsource/inter/latin-ext-600.css";
import "@fontsource/inter/latin-ext-700.css";
import "@fontsource/inter/latin-ext-800.css";
import "./styles.css";
import { Landing } from "./Landing";
import {
  PatientShell,
  Drugs,
  DrugDetail,
  Reports,
  ReportDetail,
  Profile,
} from "./Patient";
import { ReportForm } from "./ReportForm";
import {
  CmsShell,
  Login,
  Dashboard,
  CmsDrugs,
  CmsReports,
  CmsReportDetail,
  CmsResource,
  CmsAudit,
  CmsUsers,
} from "./Cms";
import { Brand } from "./components";
function Legal({ terms = false }: { terms?: boolean }) {
  return (
    <main className="legal-page">
      <Brand />
      <h1>{terms ? "İstifadə şərtləri" : "Məxfilik bildirişi"}</h1>
      <p>
        MEDSAFE dərman kataloqunu pharma.az açıq mənbəyindən alır. Mənbə və
        alınma tarixi hər kartda göstərilir. Bildirişlər demo rejimindədir;
        tibbi məsləhət verilmir.
      </p>
      <h2>Məlumatların istifadəsi</h2>
      <p>
        Bildirişlər yalnız bu serverin SQLite bazasında saxlanılır. Xarici
        qurumlara, AI xidmətlərinə və tənzimləyici orqanlara göndərilmir. Ad,
        telefon və şəxsiyyət məlumatını sərbəst mətnə daxil etməyin.
      </p>
      <h2>Giriş və silinmə</h2>
      <p>
        Demo hesabınıza giriş açarı brauzerinizdə saxlanılır. Açardan çıxış
        etdikdə və ya brauzer yaddaşını təmizlədikdə hesaba giriş itə bilər.
        Profil bölməsində məlumatınızı yükləyə və demo hesabı silə bilərsiniz.
      </p>
      <h2>Demo məhdudiyyətləri</h2>
      <p>
        Kataloq və orijinal PDF keçidləri pharma.az-dan alınır. SMS, 2FA, push
        və tənzimləyiciyə bildiriş ötürülməsi qoşulmayıb. Real bildiriş
        istifadəsindən əvvəl klinik məzmun, saxlama siyasəti və təhlükəsizlik
        ayrıca hazırlanmalıdır.
      </p>
      <Link className="btn" to="/app/profile">
        Profil və məxfilik
      </Link>
    </main>
  );
}
function App() {
  const [, setVersion] = useState(0);
  const location = useLocation();
  useEffect(() => {
    const onAuth = () => setVersion((v) => v + 1);
    window.addEventListener("auth-change", onAuth);
    return () => window.removeEventListener("auth-change", onAuth);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/privacy" element={<Legal />} />
      <Route path="/terms" element={<Legal terms />} />
      <Route path="/app" element={<PatientShell />}>
        <Route index element={<Navigate to="drugs" replace />} />
        <Route path="drugs" element={<Drugs />} />
        <Route path="drugs/:id" element={<DrugDetail />} />
        <Route path="report" element={<ReportForm />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/:id" element={<ReportDetail />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="/cms" element={<CmsShell />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="analytics" element={<Dashboard analyticsOnly />} />
        <Route path="drugs" element={<CmsDrugs />} />
        <Route path="reports" element={<CmsReports />} />
        <Route path="reports/:id" element={<CmsReportDetail />} />
        <Route path="audit" element={<CmsAudit />} />
        <Route path="users" element={<CmsUsers />} />
        <Route path=":section" element={<CmsResource />} />
      </Route>
      <Route
        path="*"
        element={
          <main className="empty">
            <h1>Səhifə tapılmadı</h1>
            <Link className="btn" to="/">
              Ana səhifə
            </Link>
          </main>
        }
      />
    </Routes>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
