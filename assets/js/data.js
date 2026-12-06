import { supabase, isConfigured } from "./supabase.js";

export const CATEGORIES = [
  "profile", "experience", "education", "skills", "tools", "projects",
  "visual_projects", "certifications", "cv", "gallery", "hobbies", "social", "music",
];

const state = { loaded: false, error: null, data: null };
let pending = null;

const empty = () => Object.fromEntries(CATEGORIES.map((k) => [k, []]));

/** Ambil semua konten yang dipublikasikan satu kali, lalu simpan di memori. */
export function loadAll() {
  if (state.loaded) return Promise.resolve(state);
  if (pending) return pending;
  pending = (async () => {
    state.data = empty();
    if (!isConfigured) {
      state.error = "not-configured";
    } else {
      const { data: rows, error } = await supabase
        .from("portfolio_items")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) {
        console.warn("Supabase:", error.message);
        state.error = error.message;
      } else {
        for (const row of rows || []) if (state.data[row.category]) state.data[row.category].push(row);
      }
    }
    state.loaded = true;
    return state;
  })();
  return pending;
}

export const items = (cat) => (state.data && state.data[cat]) || [];
export const dataState = state;
