import type { NewTaskInput, Project, Task, TaskStatus } from "../types.ts";

const API_BASE = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");

export function isRemoteApiConfigured(): boolean {
  return API_BASE.length > 0;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body || res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function fetchProjects(): Promise<Project[]> {
  return request<Project[]>("/api/v1/projects");
}

export async function fetchTasks(): Promise<Task[]> {
  const data = await request<{ items: Task[] }>("/api/v1/tasks?limit=200");
  return data.items;
}

export async function remoteCreateTask(input: NewTaskInput): Promise<Task> {
  return request<Task>("/api/v1/tasks", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function remoteMoveTask(id: number, status: TaskStatus): Promise<Task> {
  return request<Task>(`/api/v1/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function remoteDeleteTask(id: number): Promise<void> {
  return request<void>(`/api/v1/tasks/${id}`, { method: "DELETE" });
}
