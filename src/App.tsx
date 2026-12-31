import { useEffect, useMemo, useState } from "react";
import {
  fetchProjects,
  fetchTasks,
  isRemoteApiConfigured,
  remoteCreateTask,
  remoteDeleteTask,
  remoteMoveTask,
} from "./lib/api";
import {
  computeSummary,
  createLocalTask,
  filterTasks,
  nextStatus,
  SEED_PROJECTS,
  SEED_TASKS,
} from "./lib/store";
import type { Project, Task, TaskPriority, TaskStatus } from "./types";

const STORAGE_KEY = "devpulse-tasks-v1";
const THEME_KEY = "devpulse-theme-v1";
const LANG_KEY = "devpulse-lang-v1";

type Lang = "en" | "ru";

const COPY = {
  en: {
    subtitle: "Developer Task & Release Board",
    modeApi: "Live API",
    modeDemo: "Local Demo",
    total: "Total",
    inProgress: "In Progress",
    done: "Done",
    completion: "Completion",
    searchPlaceholder: "Search tasks...",
    allProjects: "All projects",
    allPriorities: "All priorities",
    newTask: "New task",
    titlePlaceholder: "Task title",
    descPlaceholder: "Short description (optional)",
    add: "Add task",
    empty: "No tasks in this column.",
    moveLeft: "← Back",
    moveRight: "Next →",
    remove: "Delete",
    columns: { todo: "Todo", in_progress: "In Progress", done: "Done" },
    priorities: { low: "Low", medium: "Medium", high: "High" },
    apiError: "API unreachable — switched to local demo mode.",
    themeDark: "Dark",
    themeLight: "Light",
  },
  ru: {
    subtitle: "Доска задач и релизов",
    modeApi: "Live API",
    modeDemo: "Локальное демо",
    total: "Всего",
    inProgress: "В работе",
    done: "Готово",
    completion: "Прогресс",
    searchPlaceholder: "Поиск задач...",
    allProjects: "Все проекты",
    allPriorities: "Все приоритеты",
    newTask: "Новая задача",
    titlePlaceholder: "Название задачи",
    descPlaceholder: "Короткое описание (необязательно)",
    add: "Добавить",
    empty: "В этой колонке пока пусто.",
    moveLeft: "← Назад",
    moveRight: "Дальше →",
    remove: "Удалить",
    columns: { todo: "К выполнению", in_progress: "В работе", done: "Готово" },
    priorities: { low: "Низкий", medium: "Средний", high: "Высокий" },
    apiError: "API недоступен — включён локальный демо-режим.",
    themeDark: "Тёмная",
    themeLight: "Светлая",
  },
} as const;

function loadLocalTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_TASKS;
    const parsed = JSON.parse(raw) as Task[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_TASKS;
  } catch {
    return SEED_TASKS;
  }
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "ru" || saved === "en") return saved;
    } catch {}
    return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
  });

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {}
    return "dark";
  });

  const [remoteMode, setRemoteMode] = useState<boolean>(isRemoteApiConfigured());
  const [errorBanner, setErrorBanner] = useState<string>("");
  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(loadLocalTasks);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [projectFilter, setProjectFilter] = useState<number | "all">("all");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [projectId, setProjectId] = useState<number>(SEED_PROJECTS[0].id);

  const t = COPY[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
  }, [lang]);

  useEffect(() => {
    if (!remoteMode) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch {}
    }
  }, [tasks, remoteMode]);

  useEffect(() => {
    if (!isRemoteApiConfigured()) return;
    let active = true;
    Promise.all([fetchProjects(), fetchTasks()])
      .then(([remoteProjects, remoteTasks]) => {
        if (!active) return;
        setProjects(remoteProjects);
        setTasks(remoteTasks);
        if (remoteProjects.length > 0) setProjectId(remoteProjects[0].id);
      })
      .catch(() => {
        if (!active) return;
        setRemoteMode(false);
        setErrorBanner(t.apiError);
      });
    return () => {
      active = false;
    };
  }, [t.apiError]);

  const filtered = useMemo(
    () => filterTasks(tasks, query, priorityFilter, projectFilter),
    [tasks, query, priorityFilter, projectFilter]
  );

  const summary = useMemo(() => computeSummary(filtered), [filtered]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  async function handleAddTask(event: React.FormEvent) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const payload = {
      project_id: projectId,
      title: cleanTitle,
      description: description.trim(),
      priority,
      status: "todo" as TaskStatus,
    };
    if (remoteMode) {
      try {
        const created = await remoteCreateTask(payload);
        setTasks((prev) => [created, ...prev]);
      } catch {
        setErrorBanner(t.apiError);
        setRemoteMode(false);
        setTasks((prev) => [createLocalTask(prev, payload), ...prev]);
      }
    } else {
      setTasks((prev) => [createLocalTask(prev, payload), ...prev]);
    }
    setTitle("");
    setDescription("");
  }

  async function handleMove(task: Task, dir: -1 | 1) {
    const target = nextStatus(task.status, dir);
    if (target === task.status) return;
    if (remoteMode) {
      try {
        const updated = await remoteMoveTask(task.id, target);
        setTasks((prev) => prev.map((item) => (item.id === task.id ? updated : item)));
        return;
      } catch {
        setErrorBanner(t.apiError);
        setRemoteMode(false);
      }
    }
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((item) => (item.id === task.id ? { ...item, status: target, updated_at: now } : item))
    );
  }

  async function handleDelete(id: number) {
    if (remoteMode) {
      try {
        await remoteDeleteTask(id);
        setTasks((prev) => prev.filter((item) => item.id !== id));
        return;
      } catch {
        setErrorBanner(t.apiError);
        setRemoteMode(false);
      }
    }
    setTasks((prev) => prev.filter((item) => item.id !== id));
  }

  const columns: TaskStatus[] = ["todo", "in_progress", "done"];

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand-block">
          <span className="dot" aria-hidden="true" />
          <div>
            <h1>DevPulse</h1>
            <p className="subtitle">{t.subtitle}</p>
          </div>
          <span className={`mode-pill ${remoteMode ? "live" : ""}`}>
            {remoteMode ? t.modeApi : t.modeDemo}
          </span>
        </div>
        <div className="actions">
          <button type="button" className="chip" onClick={() => setLang(lang === "en" ? "ru" : "en")}>
            {lang === "en" ? "RU" : "EN"}
          </button>
          <button type="button" className="chip" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? t.themeLight : t.themeDark}
          </button>
        </div>
      </header>

      {errorBanner && <div className="banner">{errorBanner}</div>}

      <section className="stats" aria-label="Task metrics">
        <div className="stat">
          <span>{t.total}</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="stat">
          <span>{t.inProgress}</span>
          <strong>{summary.inProgress}</strong>
        </div>
        <div className="stat">
          <span>{t.done}</span>
          <strong>{summary.done}</strong>
        </div>
        <div className="stat">
          <span>{t.completion}</span>
          <strong>{summary.completionPercent}%</strong>
        </div>
      </section>

      <section className="toolbar">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
        />
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
          aria-label={t.allProjects}
        >
          <option value="all">{t.allProjects}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "all")}
          aria-label={t.allPriorities}
        >
          <option value="all">{t.allPriorities}</option>
          <option value="high">{t.priorities.high}</option>
          <option value="medium">{t.priorities.medium}</option>
          <option value="low">{t.priorities.low}</option>
        </select>
      </section>

      <form className="creator" onSubmit={handleAddTask}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.titlePlaceholder}
          maxLength={200}
          required
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.descPlaceholder}
          maxLength={400}
        />
        <select value={projectId} onChange={(e) => setProjectId(Number(e.target.value))}>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
          <option value="high">{t.priorities.high}</option>
          <option value="medium">{t.priorities.medium}</option>
          <option value="low">{t.priorities.low}</option>
        </select>
        <button type="submit" className="btn-primary">
          {t.add}
        </button>
      </form>

      <main className="board">
        {columns.map((status) => {
          const items = filtered.filter((task) => task.status === status);
          return (
            <section key={status} className="column">
              <div className="column-head">
                <h2>{t.columns[status]}</h2>
                <span className="count">{items.length}</span>
              </div>
              <div className="cards">
                {items.length === 0 ? (
                  <p className="empty">{t.empty}</p>
                ) : (
                  items.map((task) => (
                    <article key={task.id} className="card">
                      <div className="card-meta">
                        <span className={`prio ${task.priority}`}>{t.priorities[task.priority]}</span>
                        <span className="proj">{projectMap.get(task.project_id) || `#${task.project_id}`}</span>
                      </div>
                      <h3>{task.title}</h3>
                      {task.description && <p>{task.description}</p>}
                      <div className="card-actions">
                        <button type="button" disabled={status === "todo"} onClick={() => handleMove(task, -1)}>
                          {t.moveLeft}
                        </button>
                        <button type="button" disabled={status === "done"} onClick={() => handleMove(task, 1)}>
                          {t.moveRight}
                        </button>
                        <button type="button" className="danger" onClick={() => handleDelete(task.id)}>
                          {t.remove}
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
