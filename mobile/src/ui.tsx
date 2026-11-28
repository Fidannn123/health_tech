import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { TriangleAlert } from "lucide-react-native";
import { Linking } from "react-native";
export const colors = {
  ink: "#141613",
  primary: "#0D9488",
  deep: "#0F766E",
  mint: "#DDF5F2",
  bg: "#F4F5F2",
  muted: "#6B7066",
  border: "#E6E8E2",
  amber: "#FBF0D9",
  red: "#D92D20",
};
export function T({
  children,
  kind = "body",
  style,
}: {
  children: ReactNode;
  kind?: "body" | "title" | "heading" | "muted" | "small";
  style?: object;
}) {
  return (
    <Text
      style={[
        s.text,
        kind === "title"
          ? s.title
          : kind === "heading"
            ? s.heading
            : kind === "muted"
              ? s.muted
              : kind === "small"
                ? s.small
                : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Button({
  children,
  onPress,
  secondary = false,
  disabled = false,
}: {
  children: ReactNode;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && s.secondary,
        (pressed || disabled) && { opacity: 0.65 },
      ]}
    >
      <T
        style={{
          fontFamily: "Figtree_700Bold",
          fontSize: 17,
          color: secondary ? colors.deep : "white",
          textAlign: "center",
        }}
      >
        {children}
      </T>
    </Pressable>
  );
}
export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 8, marginBottom: 18 }}>
      <T
        kind="small"
        style={{ fontFamily: "Figtree_700Bold", color: "#575C52" }}
      >
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#9AA093"
        {...props}
        style={[
          s.input,
          props.multiline && { minHeight: 100, textAlignVertical: "top" },
          props.style,
        ]}
      />
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: object;
}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[s.chip, selected && s.chipSelected]}
    >
      <T
        kind="small"
        style={{
          color: selected ? colors.deep : colors.muted,
          fontFamily: selected ? "Figtree_700Bold" : "Figtree_500Medium",
        }}
      >
        {label}
      </T>
    </Pressable>
  );
}
export function Badge({
  children,
  amber = false,
}: {
  children: ReactNode;
  amber?: boolean;
}) {
  return (
    <View style={[s.badge, amber && { backgroundColor: colors.amber }]}>
      <T
        kind="small"
        style={{
          fontSize: 10,
          color: amber ? "#8A5A00" : colors.deep,
          fontFamily: "Figtree_700Bold",
        }}
      >
        {children}
      </T>
    </View>
  );
}
export function Urgent() {
  return (
    <Pressable onPress={() => Linking.openURL("tel:103")} style={s.urgent}>
      <TriangleAlert size={20} color={colors.red} />
      <T kind="small" style={{ color: "#8F1D14", flex: 1 }}>
        Tənəffüs çətinliyi və ya üz şişkinliyi varsa, dərhal 103-ə zəng edin.
      </T>
    </Pressable>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <View style={s.error}>
      <T style={{ color: "#8F1D14" }}>{message}</T>
      {retry && (
        <Button secondary onPress={retry}>
          Yenidən cəhd et
        </Button>
      )}
    </View>
  );
}
export function Loading() {
  return (
    <View style={{ padding: 60, gap: 15, alignItems: "center" }}>
      <ActivityIndicator color={colors.primary} />
      <T kind="muted">Yüklənir…</T>
    </View>
  );
}
export const s = StyleSheet.create({
  text: {
    fontFamily: "Figtree_500Medium",
    color: colors.ink,
    fontSize: 15,
    lineHeight: 22,
  },
  title: {
    fontFamily: "Figtree_800ExtraBold",
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.8,
  },
  heading: { fontFamily: "Figtree_700Bold", fontSize: 19, lineHeight: 25 },
  muted: { fontSize: 13, color: colors.muted, lineHeight: 20 },
  small: { fontSize: 12, lineHeight: 18, color: colors.muted },
  button: {
    minHeight: 56,
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: { backgroundColor: colors.mint },
  input: {
    fontFamily: "Figtree_500Medium",
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 14,
    backgroundColor: "white",
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 18,
    backgroundColor: "white",
    gap: 14,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 99,
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.mint },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: colors.mint,
    borderRadius: 99,
  },
  urgent: {
    backgroundColor: "#FDE8E6",
    borderRadius: 16,
    padding: 14,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  error: { backgroundColor: "#FDE8E6", padding: 16, borderRadius: 16, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  screen: { padding: 16, paddingBottom: 30, gap: 18 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { paddingVertical: 60, alignItems: "center", gap: 15 },
  link: { fontFamily: "Figtree_700Bold", color: colors.primary },
  section: { fontFamily: "Figtree_700Bold", fontSize: 14, color: "#575C52" },
  line: { height: 1, backgroundColor: colors.border },
  nav: {
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: "white",
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderRadius: 16,
    paddingVertical: 9,
  },
  navLabel: { fontSize: 9, lineHeight: 12 },
  tabSelected: { backgroundColor: colors.mint },
  demo: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    backgroundColor: colors.mint,
  },
  dateHint: { fontSize: 11, color: colors.muted },
});
