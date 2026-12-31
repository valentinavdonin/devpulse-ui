import type { NewTaskInput, Project, Task, TaskPriority, TaskStatus, TaskSummary } from "../types.ts";

export const SEED_PROJECTS: Project[] = [
  { id: 1, name: "Frontend", description: "React + TypeScript web interface" },
  { id: 2, name: "Backend API", description: "FastAPI + SQLAlchemy REST service" },
];

export const SEED_TASKS: Task[] = [
  {
    id: 1,
    project_id: 1,
    title: "Build keyboard-accessible task cards",
    description: "Add quick status actions and high-contrast focus states.",
    status: "done",
    priority: "high",
    created_at: "2026-12-28T09:00:00Z",
    updated_at: "2026-12-29T12:00:00Z",
  },
  {
    id: 2,
    project_id: 2,
    title: "Expose /api/v1/summary endpoint",
    description: "Return status counts, priority breakdown, and completion percent.",
    status: "in_progress",
    priority: "high",
    created_at: "2026-12-29T10:30:00Z",
    updated_at: "2026-12-30T08:15:00Z",
  },
  {
    id: 3,
    project_id: 1,
    title: "Add Russian/English UI switcher",
    description: "Persist locale preference in localStorage.",
    status: "todo",
    priority: "medium",
    created_at: "2026-12-30T11:00:00Z",
    updated_at: "2026-12-30T11:00:00Z",
  },
  {
    id: 4,
    project_id: 2,
    title: "Verify Docker Compose Postgres healthcheck",
    description: "Ensure API waits until pg_isready passes.",
    status: "todo",
    priority: "low",
    created_at: "2026-12-30T13:00:00Z",
    updated_at: "2026-12-30T13:00:00Z",
  },
];

export function filterTasks(
  tasks: Task[],
  query: string,
  priority: TaskPriority | "all",
  projectId: number | "all"
): Task[] {
  const q = query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (projectId !== "all" && task.project_id !== projectId) return false;
    if (priority !== "all" && task.priority !== priority) return false;
    if (!q) return true;
    return (
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q)
    );
  });
}

export function computeSummary(tasks: Task[]): TaskSummary {
  const total = tasks.length;
  let todo = 0;
  let inProgress = 0;
  let done = 0;
  for (const task of tasks) {
    if (task.status === "todo") todo += 1;
    else if (task.status === "in_progress") inProgress += 1;
    else done += 1;
  }
  const completionPercent = total > 0 ? Math.round((done / total) * 1000) / 10 : 0;
  return { total, todo, inProgress, done, completionPercent };
}

export function nextStatus(current: TaskStatus, dir: -1 | 1): TaskStatus {
  const order: TaskStatus[] = ["todo", "in_progress", "done"];
  const idx = order.indexOf(current);
  const target = Math.max(0, Math.min(order.length - 1, idx + dir));
  return order[target];
}

export function createLocalTask(tasks: Task[], input: NewTaskInput, nowIso = new Date().toISOString()): Task {
  const nextId = tasks.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  return {
    id: nextId,
    project_id: input.project_id,
    title: input.title.trim(),
    description: input.description.trim(),
    priority: input.priority,
    status: input.status,
    created_at: nowIso,
    updated_at: nowIso,
  };
}
