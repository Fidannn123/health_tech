import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  TextInput,
  View,
} from "react-native";
import {
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react-native";
import {
  API_URL,
  clearSession,
  initSession,
  request,
  type Drug,
  type CatalogPage,
  type Report,
} from "./api";
import {
  Badge,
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
import { SourceMedicine } from "./SourceMedicine";
export type Screen =
  | { name: "drugs" }
  | { name: "detail"; drug: Drug }
  | { name: "report"; drug?: Drug }
  | { name: "reports" }
  | { name: "reportDetail"; report: Report }
  | { name: "profile" }
  | { name: "privacy" }
  | { name: "welcome" };
export type Go = (screen: Screen) => void;
function useData<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    load()
      .then((v) => {
        if (live) setData(v);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [version, ...deps]);
  return { data, error, reload: () => setVersion((v) => v + 1) };
}
export function Back({
  go,
  title,
  onPress,
}: {
  go: Go;
  title?: string;
  onPress?: () => void;
}) {
  return (
    <View style={s.between}>
      <Pressable
        accessibilityLabel="Geri"
        style={s.circle}
        onPress={onPress || (() => go({ name: "drugs" }))}
      >
        <ChevronLeft color={colors.ink} size={21} />
      </Pressable>
      <T kind="small">{title}</T>
      <View style={{ width: 44 }} />
    </View>
  );
}
export function DrugList({ go }: { go: Go }) {
  const [q, setQ] = useState("");
  const [form, setForm] = useState("");
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(q), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const { data, error, reload } = useData(
    () =>
      request<CatalogPage>(
        "/catalog?limit=30&offset=" +
          offset +
          "&q=" +
          encodeURIComponent(search) +
          "&form=" +
          encodeURIComponent(form),
      ),
    [search, form, offset],
  );
  const filtered = data?.items;
  return (
    <ScrollView
      contentContainerStyle={s.screen}
      keyboardShouldPersistTaps="handled"
    >
      <View style={s.between}>
        <T kind="title">Dərmanlar</T>
        <Pressable
          accessibilityLabel="Reaksiya bildir"
          onPress={() => go({ name: "report" })}
          style={[
            s.circle,
            { backgroundColor: colors.primary, width: 48, height: 48 },
          ]}
        >
          <Plus size={23} color="white" />
        </Pressable>
      </View>
      <View
        style={[
          s.row,
          {
            borderRadius: 99,
            backgroundColor: "#7676801F",
            paddingHorizontal: 14,
            gap: 8,
          },
        ]}
      >
        <Search size={18} color={colors.muted} />
        <TextInput
          accessibilityLabel="Dərman axtar"
          style={{
            flex: 1,
            height: 48,
            fontFamily: "Figtree_500Medium",
            fontSize: 14,
          }}
          placeholder="Dərman adı və ya istehsalçı"
          placeholderTextColor={colors.muted}
          value={q}
          onChangeText={(v) => {
            setOffset(0);
            setQ(v);
          }}
        />
        {!!q && (
          <Pressable accessibilityLabel="Təmizlə" onPress={() => setQ("")}>
            <T>×</T>
          </Pressable>
        )}
      </View>
      <Pressable onPress={() => go({ name: "report" })}>
        <Card
          style={{
            backgroundColor: colors.amber,
            borderColor: colors.amber,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <ClipboardList size={24} color="#8A5A00" />
          <View style={{ flex: 1 }}>
            <T
              kind="small"
              style={{ fontFamily: "Figtree_700Bold", color: "#8A5A00" }}
            >
              Reaksiya hiss etdiniz?
            </T>
            <T kind="small" style={{ fontSize: 10, color: "#8A5A00" }}>
              Şübhəli reaksiyanı bildirin · 4 addım
            </T>
          </View>
          <ChevronRight size={17} color="#8A5A00" />
        </Card>
      </Pressable>
      <View style={[s.row, { gap: 8 }]}>
        {(data?.source === "pharma.az" ? [""] : ["", "Kapsul", "Tablet"]).map(
          (f) => (
            <Chip
              key={f}
              label={f || "Hamısı"}
              selected={form === f}
              onPress={() => {
                setOffset(0);
                setForm(f);
              }}
            />
          ),
        )}
      </View>
      <T style={s.section}>
        {data?.total || 0} nəticə ·{" "}
        {data?.source === "pharma.az" ? "pharma.az kataloqu" : "demo kataloq"}
      </T>
      {error ? (
        <ErrorNotice message={error + " · " + API_URL} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : filtered?.length ? (
        filtered.map((d) => (
          <Pressable key={d.id} onPress={() => go({ name: "detail", drug: d })}>
            <Card
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: 14,
              }}
            >
              <View style={s.icon}>
                <Pill color={colors.primary} size={24} />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <T style={{ fontFamily: "Figtree_700Bold", fontSize: 17 }}>
                  {d.name}
                </T>
                {!!d.manufacturer && (
                  <T kind="small" style={{ fontSize: 11 }}>
                    {d.manufacturer}
                  </T>
                )}
                <Badge
                  amber={d.source !== "pharma.az" && d.status !== "Dərc edilib"}
                >
                  {d.source === "pharma.az" ? "Mənbə: pharma.az" : d.status}
                </Badge>
              </View>
              <ChevronRight size={18} color="#9AA093" />
            </Card>
          </Pressable>
        ))
      ) : (
        <View style={s.empty}>
          <Search size={35} color={colors.primary} />
          <T kind="heading">Heç nə tapılmadı</T>
          <T kind="muted">
            Yazılışı yoxlayın və ya təsiredici maddə ilə axtarın.
          </T>
          <Button
            secondary
            onPress={() => {
              setQ("");
              setForm("");
            }}
          >
            Axtarışı təmizlə
          </Button>
        </View>
      )}
      {!!data && data.total > 30 && (
        <View style={s.between}>
          <Button
            secondary
            disabled={offset === 0}
            onPress={() => setOffset(Math.max(0, offset - 30))}
          >
            Əvvəlki
          </Button>
          <T kind="small">
            {offset + 1}–{Math.min(offset + 30, data.total)}
          </T>
          <Button
            secondary
            disabled={offset + 30 >= data.total}
            onPress={() => setOffset(offset + 30)}
          >
            Növbəti
          </Button>
        </View>
      )}
      <T kind="small">Kataloq: pharma.az · bildirişlər demo rejimindədir</T>
    </ScrollView>
  );
}
export function DrugDetail({ drug: d, go }: { drug: Drug; go: Go }) {
  const [tab, setTab] = useState(0);
  if (d.source === "pharma.az") return <SourceMedicine drug={d} go={go} />;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.screen}>
        <Back go={go} />
        <Badge>Sintetik kataloq qeydi</Badge>
        <T kind="title" style={{ fontSize: 26, lineHeight: 30 }}>
          {d.name}
        </T>
        <T kind="muted">
          {d.form} · {d.route} · {d.substance}
        </T>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {["Rəsmi təlimat", "Bildirişlər", "Siqnallar"].map((t, i) => (
            <Chip
              key={t}
              label={t}
              selected={tab === i}
              onPress={() => setTab(i)}
            />
          ))}
        </ScrollView>
        {tab === 0 ? (
          <Card>
            <View style={s.row}>
              <BookOpen size={21} color={colors.primary} />
              <T kind="heading">Rəsmi təlimat</T>
            </View>
            <Info label="Mənbə" value="Nümunə mənbə (demo)" />
            <Info label="Revizya" value={d.revision || "—"} />
            <T kind="muted">
              Bu sintetik kataloq qeydidir. Rəsmi təlimat mənbəyi qoşulmayıb.
            </T>
          </Card>
        ) : (
          <Card>
            <T kind="heading">
              {tab === 1 ? "Pasiyent bildirişləri" : "Mümkün siqnal · SIG-0042"}
            </T>
            <T kind="muted">
              {tab === 1
                ? "Fərdi bildirişlər və şəxsi məlumat açıq göstərilmir."
                : "Ekspert qiymətləndirməsində · səbəb təsdiqlənməyib."}
            </T>
          </Card>
        )}
        <T kind="heading">Real dünya müşahidələri</T>
        <View style={s.row}>
          <Card style={{ flex: 1, backgroundColor: "#E3EEFB", borderWidth: 0 }}>
            <T kind="title" style={{ color: "#1D5BB8" }}>
              {d.id === "amoxicillin" ? "42" : "—"}
            </T>
            <T kind="small">Pasiyent bildirişi</T>
          </Card>
          <Card style={{ flex: 1, backgroundColor: "#EEE7F7", borderWidth: 0 }}>
            <T kind="title" style={{ color: "#5B3E8A" }}>
              {d.id === "amoxicillin" ? "9" : "—"}
            </T>
            <T kind="small">Həkim müşahidəsi</T>
          </Card>
        </View>
        <Card
          style={{
            backgroundColor: colors.amber,
            borderWidth: 0,
            flexDirection: "row",
          }}
        >
          <Sparkles size={21} color="#8A5A00" />
          <View style={{ flex: 1 }}>
            <T
              kind="small"
              style={{ fontFamily: "Figtree_700Bold", color: "#8A5A00" }}
            >
              Mümkün siqnal · SIG-0042
            </T>
            <T kind="small">
              Ekspert qiymətləndirməsində · səbəb təsdiqlənməyib
            </T>
          </View>
        </Card>
        <T kind="small">
          Bildiriş sayı risk göstəricisi deyil. Saylar sintetik nümunələrdir.
        </T>
        <Urgent />
      </ScrollView>
      <View
        style={{ padding: 16, borderTopWidth: 1, borderColor: colors.border }}
      >
        <Button onPress={() => go({ name: "report", drug: d })}>
          Reaksiya bildir
        </Button>
      </View>
    </View>
  );
}
export function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.between}>
      <T kind="small" style={{ flex: 1 }}>
        {label}
      </T>
      <T
        style={{
          flex: 1,
          textAlign: "right",
          fontSize: 13,
          fontFamily: "Figtree_700Bold",
        }}
      >
        {value}
      </T>
    </View>
  );
}
export function Reports({ go }: { go: Go }) {
  const { data, error, reload } = useData(async () => {
    await initSession();
    return request<Report[]>("/reports");
  });
  const [filter, setFilter] = useState("");
  const filtered = data?.filter((r) => !filter || r.status === filter);
  return (
    <ScrollView contentContainerStyle={s.screen}>
      <View style={s.between}>
        <T kind="title">Bildirişlərim</T>
        <Pressable accessibilityLabel="Yenilə" onPress={reload}>
          <T style={s.link}>Yenilə</T>
        </Pressable>
      </View>
      <View style={[s.row, { flexWrap: "wrap", gap: 8 }]}>
        {["", "Ekspert baxışında", "Bağlanıb"].map((f) => (
          <Chip
            key={f}
            label={f || `Hamısı · ${data?.length || 0}`}
            selected={filter === f}
            onPress={() => setFilter(f)}
          />
        ))}
      </View>
      {error ? (
        <ErrorNotice message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : filtered?.length ? (
        filtered.map((r) => (
          <Pressable
            key={r.id}
            onPress={() => go({ name: "reportDetail", report: r })}
          >
            <Card>
              <T kind="small">{r.id} · demo</T>
              <T kind="heading">{r.drug_name}</T>
              <T kind="muted">
                {r.symptoms.join(", ")} · {r.onset_at}
              </T>
              <Badge amber={r.status !== "Bağlanıb"}>{r.status}</Badge>
            </Card>
          </Pressable>
        ))
      ) : (
        <View style={s.empty}>
          <Bell size={35} color={colors.primary} />
          <T kind="heading">Bildiriş yoxdur</T>
          <Button onPress={() => go({ name: "report" })}>
            Reaksiya bildir
          </Button>
        </View>
      )}
      <T kind="small">Şəxsi məlumat yalnız sizə görünür</T>
    </ScrollView>
  );
}
export function ReportDetail({ report: r, go }: { report: Report; go: Go }) {
  const { data, error } = useData(() =>
    request<{ action: string; created_at: string }[]>(
      "/reports/" + r.id + "/timeline",
    ),
  );
  return (
    <ScrollView contentContainerStyle={s.screen}>
      <Back go={go} onPress={() => go({ name: "reports" })} />
      <T kind="title" style={{ fontSize: 26, lineHeight: 31 }}>
        {r.drug_name}
      </T>
      <T kind="small">{r.id} · demo</T>
      <Badge amber={r.status !== "Bağlanıb"}>{r.status}</Badge>
      <Card>
        {error ? (
          <ErrorNotice message={error} />
        ) : !data ? (
          <Loading />
        ) : (
          data.map((t, i) => (
            <View style={[s.row, { alignItems: "flex-start" }]} key={i}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: colors.mint,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={14} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: "Figtree_700Bold" }}>{t.action}</T>
                <T kind="small">
                  {new Date(t.created_at).toLocaleString("az-AZ")}
                </T>
              </View>
            </View>
          ))
        )}
      </Card>
      <Card>
        <Info label="Simptomlar" value={r.symptoms.join(", ")} />
        <Info label="Başlanğıc" value={r.onset_at} />
        <Info label="Ciddilik" value={r.severity} />
        <Info label="Nəticə" value={r.outcome} />
      </Card>
      <Urgent />
    </ScrollView>
  );
}
export function Profile({ go }: { go: Go }) {
  const [error, setError] = useState("");
  return (
    <ScrollView contentContainerStyle={s.screen}>
      <T kind="title">Profil</T>
      <Card>
        <View style={s.row}>
          <View style={[s.icon, { borderRadius: 28 }]}>
            <User size={26} color={colors.primary} />
          </View>
          <View>
            <T kind="heading">Pasiyent (demo)</T>
            <T kind="small">Şəxsi məlumat tələb olunmur</T>
          </View>
        </View>
        <Info label="Dil" value="Azərbaycan" />
        <Info label="Mühit" value="Demo" />
      </Card>
      <Card>
        <Pressable
          onPress={async () => {
            try {
              await initSession();
              const data = await request("/me/export");
              await Share.share({
                message: JSON.stringify(data, null, 2),
                title: "MEDSAFE məlumatım",
              });
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <View style={s.between}>
            <T>Məlumatımı yüklə / paylaş</T>
            <ChevronRight size={18} color={colors.muted} />
          </View>
        </Pressable>
        <View style={s.line} />
        <Pressable onPress={() => go({ name: "privacy" })}>
          <View style={s.between}>
            <T>Məxfilik bildirişi</T>
            <ChevronRight size={18} color={colors.muted} />
          </View>
        </Pressable>
      </Card>
      <T kind="small">Server: {API_URL}</T>
      <Button
        secondary
        onPress={() =>
          Alert.alert(
            "Demo hesabı sil",
            "Hesab və bildirişləriniz silinəcək. Bu əməliyyat geri qaytarılmır.",
            [
              { text: "Ləğv et", style: "cancel" },
              {
                text: "Sil",
                style: "destructive",
                onPress: async () => {
                  try {
                    await initSession();
                    await request("/me", { method: "DELETE" });
                    await clearSession();
                    go({ name: "welcome" });
                  } catch (e) {
                    setError((e as Error).message);
                  }
                },
              },
            ],
          )
        }
      >
        Demo hesabı sil
      </Button>
      {!!error && <ErrorNotice message={error} />}
      <T kind="small">SMS, 2FA və push xidməti qoşulmayıb.</T>
    </ScrollView>
  );
}
export function Privacy({ go }: { go: Go }) {
  return (
    <ScrollView contentContainerStyle={s.screen}>
      <Back go={go} onPress={() => go({ name: "profile" })} />
      <T kind="title">Məxfilik bildirişi</T>
      <T>
        Dərman kataloqu pharma.az açıq mənbəyindən alınır. Mənbə və alınma
        tarixi kartda göstərilir. Bildirişlər demo rejimindədir; tibbi məsləhət
        verilmir.
      </T>
      <T kind="heading">Məlumatların istifadəsi</T>
      <T>
        Bildirişlər bu serverin SQLite bazasında saxlanılır. Xarici qurumlara,
        AI xidmətlərinə və tənzimləyici orqanlara göndərilmir. Ad, telefon və
        şəxsiyyət məlumatını daxil etməyin.
      </T>
      <T kind="heading">Giriş və silinmə</T>
      <T>
        Demo hesabının giriş açarı cihazınızda saxlanılır. Tətbiqin yaddaşını
        təmizlədikdə giriş itə bilər. Profil bölməsində məlumatınızı paylaşa və
        demo hesabı silə bilərsiniz.
      </T>
    </ScrollView>
  );
}
export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <ScrollView
      contentContainerStyle={[
        s.screen,
        { flexGrow: 1, justifyContent: "center", padding: 28, gap: 26 },
      ]}
    >
      <View style={[s.icon, { width: 76, height: 76, borderRadius: 24 }]}>
        <ShieldCheck size={40} color={colors.primary} />
      </View>
      <T
        style={{
          fontFamily: "Figtree_800ExtraBold",
          fontSize: 20,
          letterSpacing: 1,
        }}
      >
        MEDSAFE
      </T>
      <T kind="title" style={{ fontSize: 36, lineHeight: 41 }}>
        Dərman təhlükəsizliyi, aydın və əlçatan
      </T>
      <T kind="muted" style={{ fontSize: 15, lineHeight: 24 }}>
        Rəsmi təlimatları oxuyun, şübhəli reaksiyanı bildirin. Bildirişlər
        ekspertlər tərəfindən nəzərdən keçirilir.
      </T>
      {[
        "Mənbəli rəsmi təlimatlar",
        "4 addımda bildiriş",
        "Minimal məlumat",
      ].map((t) => (
        <View style={s.row} key={t}>
          <Check size={19} color={colors.primary} />
          <T>{t}</T>
        </View>
      ))}
      <Button onPress={onStart}>Başla</Button>
      <T kind="small">Konsept demo · bütün məlumatlar sintetikdir</T>
    </ScrollView>
  );
}
