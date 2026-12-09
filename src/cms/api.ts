import type { Pages, Project } from "../portfolio";

export type Content = { revision: number; pages: Pages; projects: Project[] };

export async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

export function write<T>(url: string, method: string, body: unknown) {
  return request<T>(url, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
}

export async function upload(file: File) {
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image under 8 MB.");
  return request<{ src: string }>("/api/media", { method: "POST", body: file });
}
