/* =========================================================
   Priority Queue (binary min-heap)
   Lower priority number = more urgent (1 = Urgent, 4 = Low).
   Ties are broken by insertion order (older task first).
   ========================================================= */
class PriorityQueue {
  constructor() {
    this.heap = [];
  }

  size() { return this.heap.length; }
  isEmpty() { return this.heap.length === 0; }
  peek() { return this.heap[0] || null; }

  // a comes before b?
  less(a, b) {
    if (a.priority !== b.priority) return a.priority < b.priority;
    return a.order < b.order;
  }

  swap(i, j) {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  push(task) {
    this.heap.push(task);
    this.siftUp(this.heap.length - 1);
  }

  pop() {
    if (this.isEmpty()) return null;
    const top = this.heap[0];
    const last = this.heap.pop();
    if (!this.isEmpty()) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  // Remove an arbitrary task by id in O(log n) after locating it
  removeById(id) {
    const i = this.heap.findIndex(t => t.id === id);
    if (i === -1) return;
    const last = this.heap.pop();
    if (i === this.heap.length) return; // removed the last element
    this.heap[i] = last;
    this.siftUp(i);
    this.siftDown(i);
  }

  siftUp(i) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!this.less(this.heap[i], this.heap[parent])) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  siftDown(i) {
    const n = this.heap.length;
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let best = i;
      if (l < n && this.less(this.heap[l], this.heap[best])) best = l;
      if (r < n && this.less(this.heap[r], this.heap[best])) best = r;
      if (best === i) break;
      this.swap(i, best);
      i = best;
    }
  }

  // Tasks in pop order, without disturbing the real heap
  toSortedArray() {
    const copy = new PriorityQueue();
    copy.heap = this.heap.slice();
    const out = [];
    while (!copy.isEmpty()) out.push(copy.pop());
    return out;
  }
}

/* =========================================================
   App
   ========================================================= */
const LABELS = { 1: "Urgent", 2: "High", 3: "Medium", 4: "Low" };
const STORAGE_KEY = "priority-tasks-v1";

const pq = new PriorityQueue();
let orderCounter = 0;
let completed = 0;

const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const nextTask = document.getElementById("next-task");
const completeBtn = document.getElementById("complete-next");
const countBadge = document.getElementById("count");
const doneCount = document.getElementById("done-count");
const clearBtn = document.getElementById("clear-all");

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      heap: pq.heap, orderCounter, completed
    }));
  } catch (e) { /* storage unavailable — app still works in memory */ }
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.heap)) {
      data.heap.forEach(t => pq.push(t));
      orderCounter = data.orderCounter || pq.size();
      completed = data.completed || 0;
    }
  } catch (e) { /* ignore bad or missing data */ }
}

function render() {
  const tasks = pq.toSortedArray();
  list.innerHTML = "";

  tasks.forEach(task => {
    const li = document.createElement("li");
    li.className = `task p${task.priority}`;

    const gem = document.createElement("span");
    gem.className = "gem";

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = LABELS[task.priority];

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.setAttribute("aria-label", `Remove ${task.text}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      pq.removeById(task.id);
      save();
      render();
    });

    li.append(gem, text, tag, remove);
    list.appendChild(li);
  });

  const top = pq.peek();
  if (top) {
    nextTask.textContent = `${top.text}`;
    nextTask.classList.remove("empty");
  } else {
    nextTask.textContent = "Nothing in the queue";
    nextTask.classList.add("empty");
  }

  emptyState.style.display = pq.isEmpty() ? "block" : "none";
  completeBtn.disabled = pq.isEmpty();
  countBadge.textContent = pq.size();
  doneCount.textContent = `${completed} completed`;
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const priority = Number(form.querySelector('input[name="priority"]:checked').value);

  pq.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    priority,
    order: orderCounter++
  });

  input.value = "";
  input.focus();
  save();
  render();
});

completeBtn.addEventListener("click", () => {
  if (pq.pop()) completed++;
  save();
  render();
});

clearBtn.addEventListener("click", () => {
  if (pq.isEmpty()) return;
  if (!confirm("Clear every task in the queue?")) return;
  pq.heap = [];
  save();
  render();
});

load();
render();
