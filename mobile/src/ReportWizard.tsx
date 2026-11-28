import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Check, CheckCircle2 } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DateField } from "./DateField";
import { initSession, request, type Drug, type Report } from "./api";
import { Back, Info, type Go } from "./screens";
import {
  Button,
  Card,
  Chip,
  ErrorNotice,
  Input,
  Loading,
  T,
  Urgent,
  colors,
  s,
} from "./ui";
const SYMPTOMS = [
  "Dəri səpgisi",
  "Qaşınma",
  "Ürəkbulanma",
  "İshal",
  "Tənəffüs çətinliyi",
  "Digər",
];
const DRAFT = "medsafe.report-draft.v1";
type Draft = {
  drug_id: string;
  dose: string;
  started_at: string;
  onset_at: string;
  symptoms: string[];
  severity: string;
  outcome: string;
  other_drugs: string;
  notes: string;
  consent: boolean;
};
export function ReportWizard({ drug, go }: { drug?: Drug; go: Go }) {
  const [step, setStep] = useState(1);
  const [drugs, setDrugs] = useState<Drug[]>();
  const [drugQuery, setDrugQuery] = useState("");
  const [chosenDrug, setChosenDrug] = useState<Drug | undefined>(drug);
  const [form, setForm] = useState<Draft>({
    drug_id: drug?.id || "",
    dose: "",
    started_at: "",
    onset_at: "",
    symptoms: [],
    severity: "Ciddi deyil",
    outcome: "Bilmirəm",
    other_drugs: "",
    notes: "",
    consent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Report>();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    Promise.all([request<Drug[]>("/drugs"), AsyncStorage.getItem(DRAFT)])
      .then(async ([items, draft]) => {
        setDrugs(
          drug && !items.some((d) => d.id === drug.id)
            ? [drug, ...items]
            : items,
        );
        if (draft && !drug) {
          try {
            const saved = JSON.parse(draft);
            setForm({ ...saved, consent: false });
            if (saved.drug_id)
              setChosenDrug(await request<Drug>("/drugs/" + saved.drug_id));
          } catch {}
        }
        setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const timer = setTimeout(() => {
      request<Drug[]>("/drugs?limit=30&q=" + encodeURIComponent(drugQuery))
        .then((items) => {
          if (live) setDrugs(items);
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [drugQuery, loaded]);
  useEffect(() => {
    if (!loaded || result) return;
    const timeout = setTimeout(() => {
      AsyncStorage.setItem(DRAFT, JSON.stringify(form)).catch(() => {});
    }, 400);
    return () => clearTimeout(timeout);
  }, [form, loaded, result]);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  const selected = chosenDrug || drugs?.find((d) => d.id === form.drug_id);
  const today = new Date().toLocaleDateString("sv-SE");
  async function next() {
    setError("");
    if (
      step === 1 &&
      (!selected ||
        !form.dose.trim() ||
        !validDate(form.started_at) ||
        form.started_at > today)
    ) {
      setError("Dərman, doza və düzgün tarix daxil edin (İİİİ-AA-GG).");
      return;
    }
    if (
      step === 2 &&
      (!form.symptoms.length ||
        !validDate(form.onset_at) ||
        form.onset_at < form.started_at ||
        form.onset_at > today)
    ) {
      setError(
        "Simptomları və qəbuldan sonra olan düzgün başlanğıc tarixini seçin.",
      );
      return;
    }
    if (step === 2 && form.symptoms.includes("Digər") && !form.notes.trim()) {
      setError("Digər simptomu təsvir edin");
      return;
    }
    if (step < 4) {
      setStep(step + 1);
      return;
    }
    if (!form.consent) {
      setError("Razılığınızı təsdiqləyin");
      return;
    }
    setBusy(true);
    try {
      await initSession();
      const report = await request<Report>("/reports", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setResult(report);
      await AsyncStorage.removeItem(DRAFT);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (result)
    return (
      <ScrollView
        contentContainerStyle={[s.screen, { paddingTop: 38, gap: 24 }]}
      >
        <View style={{ alignItems: "center", gap: 18 }}>
          <CheckCircle2 size={68} color={colors.primary} />
          <T kind="title" style={{ textAlign: "center" }}>
            Bildirişiniz qəbul edildi
          </T>
          <T kind="small">{result.id} · demo</T>
        </View>
        <T kind="muted">
          Ekspert baxışından sonra status yenilənəcək. Bu, dərmanın reaksiyaya
          səbəb olduğunu təsdiq etmir.
        </T>
        <Card>
          <T kind="heading">Sonra nə olur?</T>
          {[
            "Bildiriş yoxlanılır və kodlaşdırılır",
            "Ekspert digər bildirişlərlə birlikdə qiymətləndirir",
            "Statusu “Bildirişlərim”də izləyin",
          ].map((t) => (
            <View style={s.row} key={t}>
              <Check size={18} color={colors.primary} />
              <T style={{ flex: 1, fontSize: 14 }}>{t}</T>
            </View>
          ))}
        </Card>
        <Urgent />
        <Button onPress={() => go({ name: "reportDetail", report: result })}>
          Bildirişə bax
        </Button>
        <Button secondary onPress={() => go({ name: "drugs" })}>
          Ana səhifəyə qayıt
        </Button>
      </ScrollView>
    );
  if (!drugs)
    return error ? (
      <View style={s.screen}>
        <Back go={go} />
        <ErrorNotice message={error} />
      </View>
    ) : (
      <Loading />
    );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        key={step}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.screen}
      >
        <Back
          go={go}
          title={`Addım ${step} / 4`}
          onPress={() => (step > 1 ? setStep(step - 1) : go({ name: "drugs" }))}
        />
        <View style={[s.row, { gap: 6 }]}>
          {[1, 2, 3, 4].map((n) => (
            <View
              key={n}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: n <= step ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
        <T kind="title" style={{ fontSize: 28 }}>
          {
            [
              "",
              "Hansı dərman?",
              "Nə hiss etdiniz?",
              "Nə qədər ciddi idi?",
              "Yoxlayın və göndərin",
            ][step]
          }
        </T>
        <T kind="muted">
          {step > 1 ? selected?.name : "Dərman və doza haqqında məlumat"}
        </T>
        {step === 1 ? (
          <>
            <T style={s.section}>Dərman *</T>
            <Input
              label="Dərman axtar"
              value={drugQuery}
              onChangeText={setDrugQuery}
              placeholder="Dərman adı və ya istehsalçı"
            />
            {!!chosenDrug && (
              <Card style={{ backgroundColor: colors.mint }}>
                <T kind="small">Seçilmiş dərman</T>
                <T kind="heading">{chosenDrug.name}</T>
              </Card>
            )}
            <View style={{ gap: 8 }}>
              {drugs.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => {
                    update("drug_id", d.id);
                    setChosenDrug(d);
                  }}
                >
                  <Card
                    style={{
                      padding: 14,
                      borderColor:
                        form.drug_id === d.id ? colors.primary : colors.border,
                      backgroundColor:
                        form.drug_id === d.id ? colors.mint : "white",
                    }}
                  >
                    <T style={{ fontFamily: "Figtree_700Bold" }}>{d.name}</T>
                  </Card>
                </Pressable>
              ))}
            </View>
            <Input
              label="Doza və qəbul tezliyi *"
              placeholder="Məs. 500 mq · gündə 3"
              maxLength={120}
              value={form.dose}
              onChangeText={(v) => update("dose", v)}
            />
            <DateField
              label="Qəbula başlama tarixi *"
              value={form.started_at}
              onChange={(v) => update("started_at", v)}
            />
          </>
        ) : step === 2 ? (
          <>
            <T style={s.section}>Simptomlar *</T>
            <View style={[s.row, { flexWrap: "wrap", gap: 8 }]}>
              {SYMPTOMS.map((symptom) => (
                <Chip
                  key={symptom}
                  label={symptom}
                  selected={form.symptoms.includes(symptom)}
                  onPress={() =>
                    update(
                      "symptoms",
                      form.symptoms.includes(symptom)
                        ? form.symptoms.filter((s) => s !== symptom)
                        : [...form.symptoms, symptom],
                    )
                  }
                />
              ))}
            </View>
            <DateField
              label="Simptomların başlanğıcı *"
              min={form.started_at}
              value={form.onset_at}
              onChange={(v) => update("onset_at", v)}
            />
            <Input
              label={
                form.symptoms.includes("Digər")
                  ? "Digər simptomun təsviri *"
                  : "Əlavə məlumat"
              }
              multiline
              maxLength={2000}
              placeholder="Şəxsi məlumat yazmayın"
              value={form.notes}
              onChangeText={(v) => update("notes", v)}
            />
            <Urgent />
          </>
        ) : step === 3 ? (
          <>
            <T style={s.section}>Ciddilik *</T>
            {["Ciddi deyil", "Həkimə müraciət", "Xəstəxanaya yerləşdirmə"].map(
              (v, i) => (
                <Pressable key={v} onPress={() => update("severity", v)}>
                  <Card
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor:
                        form.severity === v ? colors.mint : "white",
                      borderColor:
                        form.severity === v ? colors.primary : colors.border,
                    }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        borderColor: colors.primary,
                        borderWidth: 1,
                        backgroundColor:
                          form.severity === v ? colors.primary : "white",
                      }}
                    />
                    <T style={{ flex: 1, fontSize: 14 }}>
                      {
                        [
                          "Gündəlik həyata təsir etmədi",
                          "Həkimə müraciət etdim",
                          "Xəstəxanaya yerləşdirildim",
                        ][i]
                      }
                    </T>
                  </Card>
                </Pressable>
              ),
            )}
            <Input
              label="Eyni vaxtda qəbul etdiyiniz dərmanlar"
              value={form.other_drugs}
              maxLength={500}
              onChangeText={(v) => update("other_drugs", v)}
              placeholder="Yoxdur"
            />
            <T style={s.section}>Nəticə</T>
            <View style={s.row}>
              {["Sağalır", "Sağalıb", "Bilmirəm"].map((v) => (
                <Chip
                  key={v}
                  label={v}
                  selected={form.outcome === v}
                  onPress={() => update("outcome", v)}
                />
              ))}
            </View>
          </>
        ) : (
          <>
            <Card>
              {[
                ["Dərman", selected?.name || ""],
                ["Doza", form.dose],
                ["Başlama", form.started_at],
                ["Simptomlar", form.symptoms.join(", ")],
                ["Başlanğıc", form.onset_at],
                ["Ciddilik", form.severity],
                ["Nəticə", form.outcome],
              ].map(([label, value]) => (
                <Info key={label} label={label} value={value} />
              ))}
            </Card>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: form.consent }}
              onPress={() => update("consent", !form.consent)}
              style={[s.row, { alignItems: "flex-start" }]}
            >
              <View
                style={{
                  width: 23,
                  height: 23,
                  borderWidth: 1,
                  borderColor: colors.primary,
                  borderRadius: 6,
                  backgroundColor: form.consent ? colors.primary : "white",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {form.consent && <Check size={17} color="white" />}
              </View>
              <T kind="small" style={{ flex: 1 }}>
                Məlumatımın psevdonimləşdirilmiş şəkildə ekspert baxışı üçün
                istifadəsinə razıyam.
              </T>
            </Pressable>
            <Pressable onPress={() => go({ name: "privacy" })}>
              <T style={s.link}>Məxfilik bildirişi</T>
            </Pressable>
            <Card style={{ backgroundColor: colors.amber, borderWidth: 0 }}>
              <T kind="small">
                Demo rejimi: bildiriş lokal bazada saxlanılır, xarici quruma
                göndərilmir.
              </T>
            </Card>
          </>
        )}
        {!!error && <ErrorNotice message={error} />}
        <T kind="small">Qaralama cihazınızda avtomatik saxlanılır.</T>
      </ScrollView>
      <View
        style={{ padding: 16, borderTopWidth: 1, borderColor: colors.border }}
      >
        <Button disabled={busy} onPress={next}>
          {busy ? "Göndərilir…" : step === 4 ? "Razıyam və göndər" : "Davam et"}
        </Button>
      </View>
    </View>
  );
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
