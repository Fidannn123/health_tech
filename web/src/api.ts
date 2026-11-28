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
  registration_amended?: string;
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
  consent: boolean;
  status: string;
  created_at: string;
}
export interface RecordItem {
  id: string;
  name: string;
  type: string;
  status: string;
  detail: string;
}
export interface Auth {
  token: string;
  role: string;
  owner: string;
}
const STORAGE = "medsafe.auth.v1";
const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export function getAuth(): Auth | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) || "null");
  } catch {
    return null;
  }
}
export function saveAuth(auth: Auth | null) {
  if (auth) localStorage.setItem(STORAGE, JSON.stringify(auth));
  else localStorage.removeItem(STORAGE);
  window.dispatchEvent(new Event("auth-change"));
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const auth = getAuth();
  const response = await fetch(API_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: "Bearer " + auth.token } : {}),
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
    if (response.status === 401 && auth) saveAuth(null);
    throw new Error(message);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
let guestPromise: Promise<Auth> | null = null;
export async function ensurePatient() {
  const auth = getAuth();
  if (auth) return auth;
  if (!guestPromise)
    guestPromise = api<Auth>("/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role: "patient" }),
    })
      .then((a) => {
        saveAuth(a);
        return a;
      })
      .finally(() => {
        guestPromise = null;
      });
  return guestPromise;
}
export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
