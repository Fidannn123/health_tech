import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Search,
  ChevronRight,
  Pill,
  TriangleAlert,
  RefreshCw,
} from "lucide-react";
import type { Drug } from "./api";
export function Brand({ cms = false }: { cms?: boolean }) {
  return (
    <Link to="/" className="brand">
      <ShieldCheck size={26} />
      <b>MEDSAFE</b>
      {cms && <span className="badge">CMS</span>}
    </Link>
  );
}
export function DemoBanner() {
  return (
    <div className="demo-banner">
      Kataloq mənbəyi: pharma.az · bildirişlər demo rejimindədir · real hesabat
      göndərilmir
    </div>
  );
}
export function Badge({
  children,
  tone = "mint",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Dərman adı və ya təsiredici maddə",
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
}) {
  return (
    <form
      className="search-box"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <Search size={18} />
      <input
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {onSubmit && (
        <button className="btn small" type="submit">
          Axtar
        </button>
      )}
    </form>
  );
}
export function DrugRow({ drug }: { drug: Drug }) {
  return (
    <Link className="drug-row" to={"/app/drugs/" + drug.id}>
      <span className="icon-tile">
        <Pill size={25} />
      </span>
      <span className="drug-row-copy">
        <strong>{drug.name}</strong>
        <small>
          {drug.source === "pharma.az"
            ? drug.manufacturer
            : `${drug.form} · ${drug.substance}`}
        </small>
        <Badge
          tone={
            drug.source === "pharma.az" || drug.status === "Dərc edilib"
              ? "mint"
              : "amber"
          }
        >
          {drug.source === "pharma.az" ? "Mənbə: pharma.az" : drug.status}
        </Badge>
      </span>
      <ChevronRight size={18} />
    </Link>
  );
}
export function Urgent() {
  return (
    <div className="notice danger">
      <TriangleAlert size={20} />
      <div>
        <strong>Təcili simptomlar?</strong>
        <p>
          Tənəffüs çətinliyi, üz və ya boğaz şişkinliyi zamanı dərhal{" "}
          <a href="tel:103">103-ə zəng edin.</a>
        </p>
      </div>
    </div>
  );
}
export function Empty({
  title = "Qeyd yoxdur",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Search size={32} />
      <h2>{title}</h2>
      <p>{children || "Yeni məlumat əlavə edildikdə burada görünəcək."}</p>
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <RefreshCw size={22} className="spin" /> Yüklənir…
    </div>
  );
}
export function ErrorBox({
  error,
  retry,
}: {
  error: string;
  retry?: () => void;
}) {
  return (
    <div className="notice danger" role="alert">
      <TriangleAlert size={20} />
      <div>
        {error}
        {retry && (
          <button className="text-btn" onClick={retry}>
            Yenidən cəhd et
          </button>
        )}
      </div>
    </div>
  );
}
export function useLoad<T>(
  loader: () => Promise<T>,
  deps: unknown[] = [],
  keepPrevious = false,
) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    setError("");
    if (!keepPrevious) setData(undefined);
    loader()
      .then((v) => {
        if (alive) setData(v);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [...deps, version]);
  return { data, error, reload: () => setVersion((v) => v + 1), setData };
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Modal({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = ref.current!;
    const focusables = () =>
      Array.from(
        root.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]",
        ),
      );
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key !== "Tab") return;
      const list = focusables(),
        first = list[0],
        last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Qeyd redaktəsi"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
