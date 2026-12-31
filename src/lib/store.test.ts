import assert from "node:assert/strict";
import test from "node:test";
import { computeSummary, createLocalTask, filterTasks, nextStatus, SEED_TASKS } from "./store.ts";

test("computeSummary calculates counts and completion percentage", () => {
  const summary = computeSummary(SEED_TASKS);
  assert.equal(summary.total, 4);
  assert.equal(summary.todo, 2);
  assert.equal(summary.inProgress, 1);
  assert.equal(summary.done, 1);
  assert.equal(summary.completionPercent, 25);
});

test("computeSummary handles empty list", () => {
  const summary = computeSummary([]);
  assert.equal(summary.total, 0);
  assert.equal(summary.completionPercent, 0);
});

test("filterTasks filters by query, priority, and project", () => {
  assert.equal(filterTasks(SEED_TASKS, "postgres", "all", "all").length, 1);
  assert.equal(filterTasks(SEED_TASKS, "", "high", "all").length, 2);
  assert.equal(filterTasks(SEED_TASKS, "", "all", 1).length, 2);
  assert.equal(filterTasks(SEED_TASKS, "summary", "high", 2).length, 1);
  assert.equal(filterTasks(SEED_TASKS, "summary", "low", 2).length, 0);
});

test("nextStatus clamps transitions within workflow bounds", () => {
  assert.equal(nextStatus("todo", -1), "todo");
  assert.equal(nextStatus("todo", 1), "in_progress");
  assert.equal(nextStatus("in_progress", 1), "done");
  assert.equal(nextStatus("done", 1), "done");
  assert.equal(nextStatus("done", -1), "in_progress");
});

test("createLocalTask assigns incremented id and trims text", () => {
  const created = createLocalTask(
    SEED_TASKS,
    {
      project_id: 1,
      title: "  Add Vitest  ",
      description: "  Unit tests  ",
      priority: "high",
      status: "todo",
    },
    "2026-12-31T00:00:00Z"
  );
  assert.equal(created.id, 5);
  assert.equal(created.title, "Add Vitest");
  assert.equal(created.description, "Unit tests");
  assert.equal(created.created_at, "2026-12-31T00:00:00Z");
});
