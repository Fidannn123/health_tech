import { BookOpen, ExternalLink } from "lucide-react";
import type { Drug } from "./api";
import { Badge } from "./components";

export function SourceDrugInfo({
  drug: d,
  retry,
}: {
  drug: Drug;
  retry: () => void;
}) {
  const fields = [
    ["BPA / təsiredici maddə", d.substance],
    ["Buraxılış forması və qablaşdırma", d.form],
    ["İstehsalçı firma", d.manufacturer],
    ["Ərizəçi firma", d.applicant],
    ["Buraxılış qaydası", d.dispensing],
    ["ATC", d.atc],
    ["Dərmanın tipi", d.drug_type],
    ["Qeydiyyat vəsiqəsinin nömrəsi", d.registration_number],
    ["Vəsiqənin verilmə tarixi", d.registration_issued],
    ["Qeydiyyat müddətinin bitmə tarixi", d.registration_expires],
    ["Vəsiqəyə düzəliş tarixi", d.registration_amended],
  ];
  return (
    <>
      <div className="source-strip">
        <BookOpen size={17} />
        <strong>pharma.az · AEM</strong>
        <span>
          Alınıb:{" "}
          {d.imported_at
            ? new Date(d.imported_at).toLocaleDateString("az-AZ")
            : "—"}
        </span>
      </div>
      <div className="panel-body source-drug-info">
        <Badge>Mənbədən alınmış kataloq qeydi</Badge>
        <dl>
          {fields
            .filter(([, v]) => v)
            .map(([label, value]) => (
              <div className="source-field" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        {!d.detail_loaded && (
          <div className="notice amber">
            <div>
              <p>
                {d.detail_error ||
                  "Bu qeyd kataloq indeksindən alınıb. Ətraflı məlumat üçün mənbə kartını açın."}
              </p>
              <button className="text-btn" onClick={retry}>
                Ətraflı məlumatı yenidən yüklə
              </button>
            </div>
          </div>
        )}
        <div className="actions source-actions">
          {d.leaflet_url && (
            <a
              className="btn"
              href={d.leaflet_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <BookOpen size={18} />
              İçlik vərəqini aç (PDF)
            </a>
          )}
          <a
            className="btn secondary"
            href={d.source_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={17} />
            pharma.az-da orijinal qeyd
          </a>
        </div>
        <p className="muted">
          Qeyd mənbədən alındığı tarixə aiddir. Dərc olunmuş məlumatı və
          qeydiyyatın aktual vəziyyətini orijinal mənbədə yoxlayın. Təlimatın
          mətni burada yaradılmır və dəyişdirilmir.
        </p>
      </div>
    </>
  );
}
