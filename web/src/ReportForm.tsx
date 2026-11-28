import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { api, ensurePatient, type Drug, type Report } from "./api";
import { ErrorBox, Field, Loading, Urgent, useLoad } from "./components";
const symptoms = [
  "Dəri səpgisi",
  "Qaşınma",
  "Ürəkbulanma",
  "İshal",
  "Tənəffüs çətinliyi",
  "Digər",
];
export function ReportForm() {
  const [params] = useSearchParams();
  const [step, setStep] = useState(1);
  const [drugId, setDrugId] = useState(params.get("drug") || "");
  const [drugQuery, setDrugQuery] = useState("");
  const [selectedDrug, setSelectedDrug] = useState<Drug>();
  const [dose, setDose] = useState("");
  const [start, setStart] = useState("");
  const [onset, setOnset] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [severity, setSeverity] = useState("Ciddi deyil");
  const [outcome, setOutcome] = useState("Bilmirəm");
  const [others, setOthers] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Report>();
  const {
    data: drugs,
    error: loadError,
    reload,
  } = useLoad(
    async () => {
      const rows = await api<Drug[]>(
        "/drugs?limit=30&q=" + encodeURIComponent(drugQuery),
      );
      const requested = params.get("drug");
      if (requested && !rows.some((d) => d.id === requested))
        rows.unshift(await api<Drug>("/drugs/" + requested));
      return rows;
    },
    [drugQuery],
    true,
  );
  const drug = selectedDrug || drugs?.find((d) => d.id === drugId);
  const today = new Date().toLocaleDateString("sv-SE");
  async function next() {
    setError("");
    if (step === 1 && (!drug || !dose.trim() || !start)) {
      setError("Dərman, doza və başlama tarixini daxil edin");
      return;
    }
    if (step === 1 && start > today) {
      setError("Gələcək tarix seçilə bilməz");
      return;
    }
    if (step === 2 && (!selected.length || !onset)) {
      setError("Ən azı bir simptom və başlanğıc tarixini seçin");
      return;
    }
    if (step === 2 && (onset < start || onset > today)) {
      setError(
        "Simptom tarixi qəbulun başlanğıcı ilə bu gün arasında olmalıdır",
      );
      return;
    }
    if (step === 2 && selected.includes("Digər") && !notes.trim()) {
      setError("Digər simptomu təsvir edin");
      return;
    }
    if (step < 4) {
      setStep(step + 1);
      return;
    }
    if (!consent) {
      setError("Göndərmək üçün razılığınızı təsdiqləyin");
      return;
    }
    setBusy(true);
    try {
      await ensurePatient();
      const r = await api<Report>("/reports", {
        method: "POST",
        body: JSON.stringify({
          drug_id: drugId,
          dose,
          started_at: start,
          onset_at: onset,
          symptoms: selected,
          severity,
          outcome,
          other_drugs: others,
          notes,
          consent,
        }),
      });
      setResult(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loadError) return <ErrorBox error={loadError} retry={reload} />;
  if (!drugs) return <Loading />;
  if (result)
    return (
      <div className="narrow success-screen">
        <span className="success-icon">
          <CheckCircle2 size={45} />
        </span>
        <h1>Bildirişiniz qəbul edildi</h1>
        <p className="muted">{result.id} · demo</p>
        <p>
          Ekspert baxışından sonra status yenilənəcək. Bu, dərmanın reaksiyaya
          səbəb olduğunu təsdiq etmir.
        </p>
        <section className="panel panel-body">
          <h3>Sonra nə olur?</h3>
          {[
            "Bildiriş yoxlanılır və kodlaşdırılır",
            "Ekspert digər bildirişlərlə birlikdə qiymətləndirir",
            "Statusu “Bildirişlərim”də izləyin",
          ].map((t) => (
            <p className="success-step" key={t}>
              <Check size={18} />
              {t}
            </p>
          ))}
        </section>
        <Urgent />
        <Link className="btn full" to={"/app/reports/" + result.id}>
          Bildirişin statusuna bax
        </Link>
        <Link className="text-btn" to="/app/drugs">
          Ana səhifəyə qayıt
        </Link>
      </div>
    );
  return (
    <div className="narrow report-form">
      <div className="wizard-nav">
        <button
          className="icon-button"
          aria-label="Geri"
          onClick={() => (step > 1 ? setStep(step - 1) : history.back())}
        >
          <ChevronLeft />
        </button>
        <span>Addım {step} / 4</span>
        <ShieldCheck size={22} />
      </div>
      <div className="progress-steps">
        {[1, 2, 3, 4].map((s) => (
          <span className={s <= step ? "active" : ""} key={s} />
        ))}
      </div>
      <h1>
        {
          [
            "",
            "Hansı dərman?",
            "Nə hiss etdiniz?",
            "Nə qədər ciddi idi?",
            "Yoxlayın və göndərin",
          ][step]
        }
      </h1>
      <p className="muted">
        {step === 1
          ? "Dərman və doza haqqında məlumat"
          : drug?.name + " · sintetik bildiriş"}
      </p>
      <div className="panel panel-body wizard-body">
        {step === 1 ? (
          <>
            <Field label="Dərman axtarışı">
              <input
                aria-label="Bildiriş üçün dərman axtar"
                placeholder="Dərman adı və ya istehsalçı"
                value={drugQuery}
                onChange={(e) => setDrugQuery(e.target.value)}
              />
            </Field>
            <Field label="Dərman *">
              <select
                value={drugId}
                onChange={(e) => {
                  setDrugId(e.target.value);
                  setSelectedDrug(drugs.find((d) => d.id === e.target.value));
                }}
              >
                <option value="">Dərman seçin</option>
                {selectedDrug &&
                  !drugs.some((d) => d.id === selectedDrug.id) && (
                    <option value={selectedDrug.id}>{selectedDrug.name}</option>
                  )}
                {drugs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Doza və qəbul tezliyi *">
              <input
                placeholder="Məs. 500 mq · gündə 3"
                value={dose}
                maxLength={120}
                onChange={(e) => setDose(e.target.value)}
              />
            </Field>
            <Field label="Qəbula başlama tarixi *">
              <input
                type="date"
                max={today}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </Field>
          </>
        ) : step === 2 ? (
          <>
            <fieldset>
              <legend>Simptomlar *</legend>
              <div className="symptom-chips">
                {symptoms.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={selected.includes(s)}
                    className={
                      "chip " + (selected.includes(s) ? "selected" : "")
                    }
                    onClick={() =>
                      setSelected((prev) =>
                        prev.includes(s)
                          ? prev.filter((x) => x !== s)
                          : [...prev, s],
                      )
                    }
                  >
                    {selected.includes(s) && <Check size={15} />} {s}
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label="Simptomların başlanğıcı *">
              <input
                type="date"
                min={start}
                max={today}
                value={onset}
                onChange={(e) => setOnset(e.target.value)}
              />
            </Field>
            <Field
              label={
                selected.includes("Digər")
                  ? "Digər simptomun təsviri *"
                  : "Əlavə məlumat (istəyə bağlı)"
              }
            >
              <textarea
                placeholder="Şəxsi məlumat yazmayın"
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <Urgent />
          </>
        ) : step === 3 ? (
          <>
            <fieldset>
              <legend>Ciddilik *</legend>
              {[
                "Ciddi deyil",
                "Həkimə müraciət",
                "Xəstəxanaya yerləşdirmə",
              ].map((s, i) => (
                <label className="radio-row" key={s}>
                  <input
                    type="radio"
                    name="severity"
                    value={s}
                    checked={severity === s}
                    onChange={() => setSeverity(s)}
                  />
                  <span>
                    {
                      [
                        "Gündəlik həyata təsir etmədi",
                        "Həkimə müraciət etdim",
                        "Xəstəxanaya yerləşdirildim",
                      ][i]
                    }
                  </span>
                </label>
              ))}
            </fieldset>
            <Field label="Eyni vaxtda qəbul etdiyiniz dərmanlar">
              <textarea
                maxLength={500}
                placeholder="Yoxdur"
                value={others}
                onChange={(e) => setOthers(e.target.value)}
              />
            </Field>
            <Field label="Nəticə">
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
              >
                {["Sağalır", "Sağalıb", "Bilmirəm"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          </>
        ) : (
          <>
            <dl>
              <dt>Dərman</dt>
              <dd>{drug?.name}</dd>
              <dt>Doza</dt>
              <dd>{dose}</dd>
              <dt>Başlama</dt>
              <dd>{start}</dd>
              <dt>Simptomlar</dt>
              <dd>{selected.join(", ")}</dd>
              <dt>Başlanğıc</dt>
              <dd>{onset}</dd>
              <dt>Ciddilik</dt>
              <dd>{severity}</dd>
              <dt>Nəticə</dt>
              <dd>{outcome}</dd>
              {others && (
                <>
                  <dt>Digər dərmanlar</dt>
                  <dd>{others}</dd>
                </>
              )}
            </dl>
            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                Məlumatımın psevdonimləşdirilmiş şəkildə ekspert baxışı üçün
                istifadəsinə razıyam.{" "}
                <Link to="/privacy" target="_blank">
                  Məxfilik bildirişi
                </Link>
              </span>
            </label>
            <div className="notice amber">
              Demo rejimi: bildiriş yalnız lokal bazada saxlanılır, xarici
              quruma göndərilmir.
            </div>
          </>
        )}
        {error && <ErrorBox error={error} />}
      </div>
      <div className="wizard-actions">
        <button className="btn full" disabled={busy} onClick={next}>
          {busy ? "Göndərilir…" : step === 4 ? "Razıyam və göndər" : "Davam et"}
        </button>
      </div>
    </div>
  );
}
