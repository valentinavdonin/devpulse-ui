export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Project {
  id: number;
  name: string;
  description: string;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: string;
  updated_at: string;
}

export interface NewTaskInput {
  project_id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
}

export interface TaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  completionPercent: number;
}
