import { useEffect, useState } from "react";
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { Figtree_800ExtraBold } from "@expo-google-fonts/figtree/800ExtraBold";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Bell, ClipboardList, Pill, User } from "lucide-react-native";
import {
  DrugDetail,
  DrugList,
  Privacy,
  Profile,
  ReportDetail,
  Reports,
  Welcome,
  type Screen,
} from "./src/screens";
import { ReportWizard } from "./src/ReportWizard";
import { T, colors, s } from "./src/ui";
export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Figtree_500Medium,
    Figtree_700Bold,
    Figtree_800ExtraBold,
  });
  const [screen, setScreen] = useState<Screen>({ name: "welcome" });
  useEffect(() => {
    AsyncStorage.getItem("medsafe.welcomed.v1").then((v) => {
      if (v) setScreen({ name: "drugs" });
    });
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen.name === "drugs" || screen.name === "welcome") return false;
      setScreen(
        screen.name === "reportDetail"
          ? { name: "reports" }
          : { name: "drugs" },
      );
      return true;
    });
    return () => sub.remove();
  }, [screen.name]);
  if (!fontsLoaded && !fontError)
    return <View style={{ flex: 1, backgroundColor: "white" }} />;
  const go = (next: Screen) => setScreen(next);
  const tab =
    screen.name === "detail"
      ? "drugs"
      : screen.name === "reportDetail"
        ? "reports"
        : screen.name;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
        <StatusBar style="dark" />
        <View style={s.demo}>
          <T
            kind="small"
            style={{ fontSize: 9, color: colors.deep, textAlign: "center" }}
          >
            Kataloq: pharma.az · bildirişlər demo rejimindədir
          </T>
        </View>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {screen.name === "welcome" ? (
            <Welcome
              onStart={() => {
                AsyncStorage.setItem("medsafe.welcomed.v1", "1");
                go({ name: "drugs" });
              }}
            />
          ) : screen.name === "drugs" ? (
            <DrugList go={go} />
          ) : screen.name === "detail" ? (
            <DrugDetail drug={screen.drug} go={go} />
          ) : screen.name === "report" ? (
            <ReportWizard drug={screen.drug} go={go} />
          ) : screen.name === "reports" ? (
            <Reports go={go} />
          ) : screen.name === "reportDetail" ? (
            <ReportDetail report={screen.report} go={go} />
          ) : screen.name === "profile" ? (
            <Profile go={go} />
          ) : (
            <Privacy go={go} />
          )}
        </KeyboardAvoidingView>
        {!["welcome", "report"].includes(screen.name) && (
          <View style={s.nav}>
            {(
              [
                { name: "drugs", label: "Dərmanlar", icon: Pill },
                { name: "report", label: "Bildir", icon: ClipboardList },
                { name: "reports", label: "Bildirişlər", icon: Bell },
                { name: "profile", label: "Profil", icon: User },
              ] as const
            ).map((item) => (
              <Pressable
                key={item.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === item.name }}
                style={[s.navItem, tab === item.name && s.tabSelected]}
                onPress={() => go({ name: item.name })}
              >
                <item.icon
                  size={21}
                  color={tab === item.name ? colors.primary : colors.muted}
                />
                <T
                  style={[
                    s.navLabel,
                    {
                      color: tab === item.name ? colors.primary : colors.muted,
                    },
                  ]}
                >
                  {item.label}
                </T>
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
