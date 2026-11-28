import { useEffect, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { BookOpen } from "lucide-react-native";
import { request, type Drug } from "./api";
import { Back, type Go } from "./screens";
import {
  Badge,
  Button,
  Card,
  ErrorNotice,
  Loading,
  T,
  Urgent,
  colors,
  s,
} from "./ui";

export function SourceMedicine({ drug, go }: { drug: Drug; go: Go }) {
  const [data, setData] = useState(drug);
  const [loading, setLoading] = useState(!drug.detail_loaded);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    request<Drug>("/drugs/" + drug.id)
      .then((d) => {
        if (live) {
          setData(d);
          setError(d.detail_error || "");
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [drug.id, version]);
  const fields = [
    ["BPA / təsiredici maddə", data.substance],
    ["Buraxılış forması və qablaşdırma", data.form],
    ["İstehsalçı firma", data.manufacturer],
    ["Ərizəçi firma", data.applicant],
    ["Buraxılış qaydası", data.dispensing],
    ["ATC", data.atc],
    ["Dərmanın tipi", data.drug_type],
    ["Qeydiyyat vəsiqəsinin nömrəsi", data.registration_number],
    ["Verilmə tarixi", data.registration_issued],
    ["Bitmə tarixi", data.registration_expires],
  ];
  const open = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      setError("Keçidi açmaq mümkün olmadı");
    }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.screen}>
        <Back go={go} />
        <Badge>Mənbə: pharma.az</Badge>
        <T kind="title" style={{ fontSize: 28, lineHeight: 34 }}>
          {data.name}
        </T>
        <T kind="muted">{data.manufacturer}</T>
        {loading ? (
          <Loading />
        ) : (
          <Card>
            <View style={s.row}>
              <BookOpen size={22} color={colors.primary} />
              <T kind="heading">Mənbədən alınmış məlumat</T>
            </View>
            {fields
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <View key={label} style={{ gap: 5 }}>
                  <T kind="small" style={{ fontFamily: "Figtree_700Bold" }}>
                    {label}
                  </T>
                  <T style={{ fontSize: 14, lineHeight: 22 }}>{value}</T>
                </View>
              ))}
            <T kind="small">
              Alınıb:{" "}
              {data.imported_at
                ? new Date(data.imported_at).toLocaleDateString("az-AZ")
                : "—"}
            </T>
          </Card>
        )}
        {!!error && (
          <ErrorNotice message={error} retry={() => setVersion((v) => v + 1)} />
        )}
        {!!data.leaflet_url && (
          <Button onPress={() => open(data.leaflet_url!)}>
            İçlik vərəqini aç (PDF)
          </Button>
        )}
        <Button secondary onPress={() => open(data.source_url!)}>
          pharma.az-da orijinal qeyd
        </Button>
        <T kind="small">
          Məlumat mənbədən alındığı tarixə aiddir. Qeydiyyatın aktual
          vəziyyətini orijinal mənbədə yoxlayın. Bildirişlər demo rejimindədir.
        </T>
        <Urgent />
      </ScrollView>
      <View
        style={{ padding: 16, borderTopWidth: 1, borderColor: colors.border }}
      >
        <Button onPress={() => go({ name: "report", drug: data })}>
          Reaksiya bildir
        </Button>
      </View>
    </View>
  );
}
