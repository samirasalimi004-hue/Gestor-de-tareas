const STORAGE_KEY = "task_manager_es_v1";
const THEME_STORAGE_KEY = "task_manager_theme";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const dueDateInput = document.getElementById("dueDateInput");
const prioritySelect = document.getElementById("prioritySelect");
const taskList = document.getElementById("taskList");
const totalCountEl = document.getElementById("totalCount");
const pendingCountEl = document.getElementById("pendingCount");
const completedCountEl = document.getElementById("completedCount");
const emptyState = document.getElementById("emptyState");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const importCsvBtn = document.getElementById("importCsvBtn");
const importCsvInput = document.getElementById("importCsvInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const undoBar = document.getElementById("undoBar");
const undoText = document.getElementById("undoText");
const undoBtn = document.getElementById("undoBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const notificationsBanner = document.getElementById("notificationsBanner");
const notificationsText = document.getElementById("notificationsText");
const dismissNotificationsBtn = document.getElementById("dismissNotificationsBtn");

let tasks = loadTasks();
let currentFilter = "all";
let currentSort = "default";
let searchQuery = "";
let editingTaskId = null;
let lastDeletedSnapshot = null;
let notificationsDismissedSignature = "";

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getFilteredTasks() {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "active" && !task.completed) ||
      (currentFilter === "completed" && task.completed);

    const matchesSearch =
      !normalizedQuery ||
      task.title.toLowerCase().includes(normalizedQuery);

    return matchesFilter && matchesSearch;
  });
}

const PRIORITY_RANK = {
  alta: 3,
  media: 2,
  baja: 1,
};

function sortTasks(list) {
  const copy = [...list];

  if (currentSort === "priority") {
    return copy.sort(
      (a, b) =>
        (PRIORITY_RANK[b.priority] || 0) -
        (PRIORITY_RANK[a.priority] || 0)
    );
  }

  if (currentSort === "dueDate") {
    return copy.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;

      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  return copy;
}

function getTaskStats(list) {
  const total = list.length;
  const completed = list.filter((task) => task.completed).length;
  const pending = total - completed;

  return { total, pending, completed };
}

function formatCreatedAt(isoString) {
  if (!isoString) return "Sin fecha";

  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) return "Sin fecha";

  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDueDate(dateStr) {
  if (!dateStr) return null;

  const parts = dateStr.split("-");

  if (parts.length !== 3) return dateStr;

  const [year, month, day] = parts.map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) return dateStr;

  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function isTaskOverdue(task) {
  if (!task.dueDate || task.completed) return false;

  return task.dueDate < getTodayDateString();
}

function updateStats() {
  const { total, pending, completed } = getTaskStats(tasks);

  totalCountEl.textContent = total;
  pendingCountEl.textContent = pending;
  completedCountEl.textContent = completed;
}


function getDaysDifferenceFromToday(dateStr) {
  if (!dateStr) return null;

  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;

  const [year, month, day] = parts.map(Number);

  const dueUtc = Date.UTC(year, month - 1, day);

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const msPerDay = 24 * 60 * 60 * 1000;

  return Math.round((dueUtc - todayUtc) / msPerDay);
}

function getUpcomingTasksSummary(list) {
  const dueToday = [];
  const dueSoon = [];

  list.forEach((task) => {
    if (task.completed || !task.dueDate) return;

    const diffDays = getDaysDifferenceFromToday(task.dueDate);

    if (diffDays === null) return;

    if (diffDays === 0) {
      dueToday.push(task);
    } else if (diffDays > 0 && diffDays <= 3) {
      dueSoon.push(task);
    }
  });

  return { dueToday, dueSoon };
}

function renderUpcomingNotifications() {
  if (!notificationsBanner || !notificationsText) return;

  const { dueToday, dueSoon } = getUpcomingTasksSummary(tasks);
  const totalUpcoming = dueToday.length + dueSoon.length;

  if (totalUpcoming === 0) {
    notificationsBanner.hidden = true;
    notificationsText.textContent = "";
    return;
  }

  const parts = [];

  if (dueToday.length > 0) {
    parts.push(
      dueToday.length === 1
        ? "1 tarea vence hoy"
        : `${dueToday.length} tareas vencen hoy`
    );
  }

  if (dueSoon.length > 0) {
    parts.push(
      dueSoon.length === 1
        ? "1 tarea vence en los próximos 3 días"
        : `${dueSoon.length} tareas vencen en los próximos 3 días`
    );
  }

  const message = `Atención: ${parts.join(" y ")}.`;

  const signature = `${getTodayDateString()}|${dueToday
    .map((task) => task.id)
    .join(",")}|${dueSoon.map((task) => task.id).join(",")}`;

  if (notificationsDismissedSignature === signature) {
    notificationsBanner.hidden = true;
    return;
  }

  notificationsText.textContent = message;
  notificationsBanner.hidden = false;
}


// =========================
// MODO OSCURO Y MODO CLARO
// =========================

function getInitialTheme() {
  return localStorage.getItem(THEME_STORAGE_KEY) || "light";
}

function applyTheme(theme, save = true) {
  document.body.classList.toggle("dark-theme", theme === "dark");

  themeToggleBtn.textContent =
    theme === "dark" ? "Modo claro" : "Modo oscuro";

  themeToggleBtn.setAttribute(
    "aria-pressed",
    theme === "dark" ? "true" : "false"
  );

  if (save) {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }
}

function renderTasks() {
  const filtered = sortTasks(getFilteredTasks());
  taskList.innerHTML = "";

  filtered.forEach((task) => {
    const li = document.createElement("li");
    const overdue = isTaskOverdue(task);

    li.className = `task-item${task.completed ? " completed" : ""}${overdue ? " overdue" : ""}`;

    // Modo de edición
    if (task.id === editingTaskId) {
      const editForm = document.createElement("form");
      editForm.className = "edit-form";

      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = task.title;
      editInput.required = true;
      editInput.setAttribute("aria-label", "Editar título de la tarea");

      const editDateInput = document.createElement("input");
      editDateInput.type = "date";
      editDateInput.className = "edit-date";
      editDateInput.value = task.dueDate || "";
      editDateInput.setAttribute("aria-label", "Editar fecha límite");

      const editSelect = document.createElement("select");
      editSelect.className = "edit-select";
      editSelect.setAttribute("aria-label", "Editar prioridad de la tarea");

      ["baja", "media", "alta"].forEach((prio) => {
        const option = document.createElement("option");
        option.value = prio;
        option.textContent = prio.charAt(0).toUpperCase() + prio.slice(1);

        if (task.priority === prio) {
          option.selected = true;
        }

        editSelect.appendChild(option);
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "save-edit-btn";
      saveBtn.textContent = "Guardar";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "cancel-edit-btn";
      cancelBtn.textContent = "Cancelar";
      cancelBtn.addEventListener("click", cancelEditing);

      editForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveTaskEdit(
          task.id,
          editInput.value,
          editSelect.value,
          editDateInput.value
        );
      });

      editForm.append(editInput, editDateInput, editSelect, saveBtn, cancelBtn);
      li.appendChild(editForm);
      taskList.appendChild(li);

      setTimeout(() => editInput.focus(), 0);
      return;
    }

    // Vista normal de la tarea
    const mainDiv = document.createElement("div");
    mainDiv.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Marcar "${task.title}" como completada`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const contentDiv = document.createElement("div");
    contentDiv.className = "task-content";

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;

    const datesRow = document.createElement("div");
    datesRow.className = "task-meta-dates";

    const dateSpan = document.createElement("span");
    dateSpan.className = "task-date";
    dateSpan.textContent = `Creada: ${formatCreatedAt(task.createdAt)}`;
    datesRow.appendChild(dateSpan);

    if (task.dueDate) {
      const dueSpan = document.createElement("span");
      dueSpan.className = `task-due${overdue ? " overdue" : ""}`;

      const formattedDue = formatDueDate(task.dueDate);

      dueSpan.textContent = overdue
        ? `Límite: ${formattedDue} (Vencida)`
        : `Límite: ${formattedDue}`;

      datesRow.appendChild(dueSpan);
    }

    contentDiv.append(titleSpan, datesRow);
    mainDiv.append(checkbox, contentDiv);

    const metaDiv = document.createElement("div");
    metaDiv.className = "task-meta";

    const badge = document.createElement("span");
    badge.className = `badge badge-${task.priority}`;
    badge.textContent = task.priority;

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "edit-btn";
    editBtn.textContent = "Editar";
    editBtn.setAttribute("aria-label", `Editar "${task.title}"`);
    editBtn.addEventListener("click", () => startEditing(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", `Eliminar "${task.title}"`);
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    metaDiv.append(badge, editBtn, deleteBtn);
    li.append(mainDiv, metaDiv);
    taskList.appendChild(li);
  });

  emptyState.classList.toggle("visible", filtered.length === 0);
  updateStats();
  renderUpcomingNotifications();
}


function hideUndoBar() {
  lastDeletedSnapshot = null;
  undoBar.hidden = true;
  undoText.textContent = "";
}

function showUndoBar(previousTasks, message) {
  lastDeletedSnapshot = previousTasks.map((task) => ({ ...task }));
  undoText.textContent = message;
  undoBar.hidden = false;
}

function undoDelete() {
  if (!lastDeletedSnapshot) return;

  tasks = lastDeletedSnapshot.map((task) => ({ ...task }));
  saveTasks();
  hideUndoBar();
  renderTasks();
}


function escapeCsvValue(value) {
  const stringValue = value == null ? "" : String(value);
  return `"${stringValue.replace(/"/g, '""')}"`;
}

function formatPriorityLabel(priority) {
  if (!priority) return "";
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function exportTasksToCsv() {
  if (tasks.length === 0) {
    window.alert("No hay tareas para exportar.");
    return;
  }

  const headers = [
    "Título",
    "Prioridad",
    "Estado",
    "Fecha de creación",
    "Fecha límite",
  ];

  const rows = tasks.map((task) => [
    escapeCsvValue(task.title),
    escapeCsvValue(formatPriorityLabel(task.priority)),
    escapeCsvValue(task.completed ? "Completada" : "Pendiente"),
    escapeCsvValue(formatCreatedAt(task.createdAt)),
    escapeCsvValue(
      task.dueDate ? formatDueDate(task.dueDate) : "Sin fecha límite"
    ),
  ]);

  const csvContent =
    "\uFEFF" +
    [
      headers.map(escapeCsvValue).join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\r\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `tareas-${getTodayDateString()}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}


function detectCsvDelimiter(headerLine) {
  const commaCount = (headerLine.match(/,/g) || []).length;
  const semicolonCount = (headerLine.match(/;/g) || []).length;
  return semicolonCount > commaCount ? ";" : ",";
}

function parseCsvLine(line, delimiter) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function normalizeImportedPriority(rawPriority) {
  const value = (rawPriority || "").trim().toLowerCase();

  if (value === "alta") return "alta";
  if (value === "baja") return "baja";

  return "media";
}

function normalizeImportedCompleted(rawStatus) {
  const value = (rawStatus || "").trim().toLowerCase();

  return (
    value === "completada" ||
    value === "true" ||
    value === "1" ||
    value === "sí" ||
    value === "si"
  );
}

function normalizeImportedDueDate(rawDue) {
  const value = (rawDue || "").trim();

  if (!value || value.toLowerCase() === "sin fecha límite") {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const esMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (esMatch) {
    const [, day, month, year] = esMatch;
    return `${year}-${month}-${day}`;
  }

  return null;
}

function parseImportedCreatedAt(rawCreated) {
  const value = (rawCreated || "").trim();

  if (!value || value.toLowerCase() === "sin fecha") {
    return new Date().toISOString();
  }

  const esDateTimeMatch = value.match(
    /^(\d{2})\/(\d{2})\/(\d{4}),?\s+(\d{2}):(\d{2})$/
  );

  if (esDateTimeMatch) {
    const [, day, month, year, hour, minute] = esDateTimeMatch;

    const parsed = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute)
    );

    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  const direct = new Date(value);

  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString();
  }

  return new Date().toISOString();
}

function importTasksFromCsvText(csvText) {
  const cleanedText = csvText.replace(/^\uFEFF/, "");

  const lines = cleanedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    window.alert("El archivo CSV está vacío o no contiene tareas válidas.");
    return;
  }

  const delimiter = detectCsvDelimiter(lines[0]);
  const importedTasks = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i], delimiter);
    const title = (cols[0] || "").trim();

    if (!title) continue;

    importedTasks.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${i}-${Math.random().toString(16).slice(2)}`,
      title,
      priority: normalizeImportedPriority(cols[1]),
      completed: normalizeImportedCompleted(cols[2]),
      createdAt: parseImportedCreatedAt(cols[3]),
      dueDate: normalizeImportedDueDate(cols[4]),
    });
  }

  if (importedTasks.length === 0) {
    window.alert("No se encontraron tareas válidas en el archivo CSV.");
    return;
  }

  tasks = [...importedTasks, ...tasks];

  hideUndoBar();
  saveTasks();
  renderTasks();

  window.alert(
    importedTasks.length === 1
      ? "Se importó 1 tarea correctamente."
      : `Se importaron ${importedTasks.length} tareas correctamente.`
  );
}


function addTask(title, priority, dueDate = null) {
  const cleanTitle = title.trim();
  if (!cleanTitle) return;

  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title: cleanTitle,
    priority,
    completed: false,
    createdAt: new Date().toISOString(),
    dueDate: dueDate || null,
  });

  hideUndoBar();
  saveTasks();
  renderTasks();
}


function startEditing(id) {
  editingTaskId = id;
  renderTasks();
}

function cancelEditing() {
  editingTaskId = null;
  renderTasks();
}

function saveTaskEdit(id, newTitle, newPriority, newDueDate) {
  const cleanTitle = newTitle.trim();

  if (!cleanTitle) return;

  tasks = tasks.map((task) =>
    task.id === id
      ? {
          ...task,
          title: cleanTitle,
          priority: newPriority,
          dueDate: newDueDate || null,
        }
      : task
  );

  editingTaskId = null;

  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
}


function deleteTask(id) {
  const targetTask = tasks.find((task) => task.id === id);
  if (!targetTask) return;

  const confirmed = window.confirm(
    `¿Seguro que quieres eliminar la tarea "${targetTask.title}"?`
  );
  if (!confirmed) return;

  const previousTasks = [...tasks];

  tasks = tasks.filter((task) => task.id !== id);

  saveTasks();

  showUndoBar(
    previousTasks,
    `Tarea "${targetTask.title}" eliminada.`
  );

  renderTasks();
}



function clearCompleted() {
  const completedTasks = tasks.filter((task) => task.completed);
  if (completedTasks.length === 0) return;

  const previousTasks = [...tasks];

  tasks = tasks.filter((task) => !task.completed);

  saveTasks();

  showUndoBar(
    previousTasks,
    completedTasks.length === 1
      ? "1 tarea completada eliminada."
      : `${completedTasks.length} tareas completadas eliminadas.`
  );

  renderTasks();
}

// Modo oscuro y modo claro
themeToggleBtn.addEventListener("click", () => {
  const isDark = document.body.classList.contains("dark-theme");

  applyTheme(isDark ? "light" : "dark");
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value, prioritySelect.value, dueDateInput.value);
  taskInput.value = "";
  dueDateInput.value = "";
  taskInput.focus();
});

clearCompletedBtn.addEventListener("click", clearCompleted);
exportCsvBtn.addEventListener("click", exportTasksToCsv);

importCsvBtn.addEventListener("click", () => {
  importCsvInput.click();
});

importCsvInput.addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = (loadEvent) => {
    const content = loadEvent.target?.result;

    if (typeof content === "string") {
      importTasksFromCsvText(content);
    }

    importCsvInput.value = "";
  };

  reader.onerror = () => {
    window.alert("No se pudo leer el archivo CSV.");
    importCsvInput.value = "";
  };

  reader.readAsText(file, "UTF-8");
});

undoBtn.addEventListener("click", undoDelete);

// Ocultar notificaciones de tareas próximas
if (dismissNotificationsBtn) {
  dismissNotificationsBtn.addEventListener("click", () => {
    const { dueToday, dueSoon } = getUpcomingTasksSummary(tasks);

    notificationsDismissedSignature = `${getTodayDateString()}|${dueToday
      .map((task) => task.id)
      .join(",")}|${dueSoon.map((task) => task.id).join(",")}`;

    notificationsBanner.hidden = true;
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderTasks();
  });
});

// Búsqueda de tareas
searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  renderTasks();
});

// Ordenar tareas
sortSelect.addEventListener("change", (event) => {
  currentSort = event.target.value;
  renderTasks();
});

applyTheme(getInitialTheme(), false);
renderTasks();