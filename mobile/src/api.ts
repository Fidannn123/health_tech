import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
export interface Drug {
  id: string;
  name: string;
  substance: string;
  form: string;
  route: string;
  atc: string;
  category: string;
  revision: string | null;
  status: string;
  source?: string;
  source_id?: string;
  source_name?: string;
  source_url?: string;
  imported_at?: string;
  detail_loaded?: boolean;
  detail_error?: string;
  manufacturer?: string;
  applicant?: string;
  dispensing?: string;
  drug_type?: string;
  registration_number?: string;
  registration_issued?: string;
  registration_expires?: string;
  leaflet_url?: string | null;
}
export interface CatalogPage {
  items: Drug[];
  total: number;
  offset: number;
  limit: number;
  source: string;
}
export interface Report {
  id: string;
  drug_id: string;
  drug_name: string;
  dose: string;
  started_at: string;
  onset_at: string;
  symptoms: string[];
  severity: string;
  outcome: string;
  other_drugs: string;
  notes: string;
  status: string;
  created_at: string;
}
const host = Constants.expoConfig?.hostUri?.split(":")[0] || "localhost";
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || `http://${host}:8000/api`;
let token: string | null = null;
let initializing: Promise<void> | null = null;
export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(API_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = "Serverlə əlaqə alınmadı";
    try {
      const data = await response.json();
      message =
        typeof data.detail === "string"
          ? data.detail
          : data.detail?.map((d: { msg: string }) => d.msg).join("; ") ||
            message;
    } catch {}
    if (response.status === 401) {
      token = null;
      await AsyncStorage.removeItem("medsafe.token.v1");
    }
    throw new Error(message);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export async function initSession() {
  if (token) return;
  if (!initializing)
    initializing = (async () => {
      token = await AsyncStorage.getItem("medsafe.token.v1");
      if (token) {
        try {
          await request("/auth/me");
          return;
        } catch {
          token = null;
        }
      }
      const result = await request<{ token: string }>("/auth/demo", {
        method: "POST",
        body: JSON.stringify({ role: "patient" }),
      });
      token = result.token;
      await AsyncStorage.setItem("medsafe.token.v1", token);
    })().finally(() => {
      initializing = null;
    });
  return initializing;
}
export async function clearSession() {
  token = null;
  await AsyncStorage.removeItem("medsafe.token.v1");
}
