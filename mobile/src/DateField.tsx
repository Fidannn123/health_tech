import { useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { Button, Input, T, colors, s } from "./ui";

export function DateField({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
}) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(value + "T12:00:00") : new Date();
  const minimum = min ? new Date(min + "T00:00:00") : undefined;
  const serialize = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (Platform.OS === "web")
    return (
      <Input
        label={label}
        placeholder="İİİİ-AA-GG (2026-11-12)"
        value={value}
        maxLength={10}
        onChangeText={onChange}
      />
    );
  return (
    <View style={{ gap: 8, marginBottom: 18 }}>
      <T
        kind="small"
        style={{ fontFamily: "Figtree_700Bold", color: "#575C52" }}
      >
        {label}
      </T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        style={s.input}
        onPress={() => {
          if (Platform.OS === "android")
            DateTimePickerAndroid.open({
              value: date,
              mode: "date",
              minimumDate: minimum,
              maximumDate: new Date(),
              onChange: (event, selected) => {
                if (event.type === "set" && selected)
                  onChange(serialize(selected));
              },
            });
          else setOpen(true);
        }}
      >
        <T style={{ color: value ? colors.ink : colors.muted }}>
          {value || "Tarix seçin"}
        </T>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#0005",
          }}
        >
          <View
            style={{
              backgroundColor: "white",
              padding: 24,
              gap: 16,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            }}
          >
            <DateTimePicker
              value={date}
              minimumDate={minimum}
              maximumDate={new Date()}
              mode="date"
              display="spinner"
              onChange={(_, selected) => {
                if (selected) onChange(serialize(selected));
              }}
            />
            <Button
              onPress={() => {
                if (!value) onChange(serialize(date));
                setOpen(false);
              }}
            >
              Hazırdır
            </Button>
          </View>
        </View>
      </Modal>
    </View>
  );
}
