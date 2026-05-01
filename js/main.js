(() => {
    const STORAGE_KEY = "modernTodoDataV3";
    const DEFAULT_THEME = "light";

    const state = {
        active: [],
        completed: [],
        filter: "all",
        theme: DEFAULT_THEME,
    };

    const taskInput = document.getElementById("taskInput");
    const addTaskBtn = document.getElementById("addTaskBtn");
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const activeSection = document.getElementById("activeSection");
    const completedSection = document.getElementById("completedSection");
    const activeList = document.getElementById("activeList");
    const completedList = document.getElementById("completedList");
    const activeEmpty = document.getElementById("activeEmpty");
    const completedEmpty = document.getElementById("completedEmpty");
    const activeCount = document.getElementById("activeCount");
    const completedCount = document.getElementById("completedCount");
    const clearCompletedBtn = document.getElementById("clearCompletedBtn");
    const clearAllBtn = document.getElementById("clearAllBtn");
    const filterButtons = document.querySelectorAll(".filter-btn");

    function createTask(text) {
        return {
            id: crypto.randomUUID(),
            text: text.trim(),
            createdAt: new Date().toISOString(),
        };
    }

    function saveToStorage() {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                active: state.active,
                completed: state.completed,
                theme: state.theme,
            })
        );
    }

    function loadFromStorage() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            state.active = Array.isArray(parsed.active) ? parsed.active : [];
            state.completed = Array.isArray(parsed.completed) ? parsed.completed : [];
            state.theme = parsed.theme === "dark" ? "dark" : DEFAULT_THEME;
        } catch (error) {
            state.active = [];
            state.completed = [];
            state.theme = DEFAULT_THEME;
        }
    }

    function formatCreatedAt(isoString) {
        if (!isoString) return "Created at: Unknown";
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) return "Created at: Unknown";
        return `Created at: ${date.toLocaleString(undefined, {
            month: "short",
            day: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        })}`;
    }

    function updateCounts() {
        activeCount.textContent = String(state.active.length);
        completedCount.textContent = String(state.completed.length);
    }

    function toggleEmptyStates() {
        activeEmpty.classList.toggle("is-hidden", state.active.length > 0);
        completedEmpty.classList.toggle("is-hidden", state.completed.length > 0);
    }

    function applyFilterVisibility() {
        const showActive = state.filter === "all" || state.filter === "active";
        const showCompleted = state.filter === "all" || state.filter === "completed";
        activeSection.classList.toggle("is-hidden", !showActive);
        completedSection.classList.toggle("is-hidden", !showCompleted);
    }

    function removeTaskWithAnimation(listElement, taskId, onDone) {
        const item = listElement.querySelector(`[data-id="${taskId}"]`);
        if (!item) {
            onDone();
            return;
        }
        item.classList.add("deleting");
        item.addEventListener("animationend", onDone, { once: true });
    }

    function createTaskElement(task, isCompleted) {
        const li = document.createElement("li");
        li.className = `task-item is-adding${isCompleted ? " completed" : ""}`;
        li.dataset.id = task.id;

        const taskMain = document.createElement("div");
        taskMain.className = "task-main";

        const text = document.createElement("p");
        text.className = "task-text";
        text.textContent = task.text;

        const taskMeta = document.createElement("div");
        taskMeta.className = "task-meta";

        const createdAt = document.createElement("p");
        createdAt.className = "created-at";
        createdAt.textContent = formatCreatedAt(task.createdAt);

        const chip = document.createElement("span");
        chip.className = "created-at-chip";
        chip.textContent = isCompleted ? "Completed" : "Active";

        taskMeta.append(createdAt, chip);
        taskMain.append(text, taskMeta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeBtn = document.createElement("button");
        completeBtn.type = "button";
        completeBtn.className = "icon-btn complete-btn";
        completeBtn.setAttribute("aria-label", isCompleted ? "Move to active" : "Mark as completed");
        completeBtn.textContent = "✔";
        completeBtn.addEventListener("click", () => toggleTaskCompletion(task.id, isCompleted));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn edit-btn";
        editBtn.setAttribute("aria-label", "Edit task");
        editBtn.textContent = "✏";
        editBtn.addEventListener("click", () => editTask(task.id, isCompleted));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "icon-btn delete-btn";
        deleteBtn.setAttribute("aria-label", "Delete task");
        deleteBtn.textContent = "🗑";
        deleteBtn.addEventListener("click", () => deleteTask(task.id, isCompleted));

        actions.append(completeBtn, editBtn, deleteBtn);
        li.append(taskMain, actions);
        return li;
    }

    function renderTasks() {
        activeList.innerHTML = "";
        completedList.innerHTML = "";

        state.active.forEach((task) => activeList.append(createTaskElement(task, false)));
        state.completed.forEach((task) => completedList.append(createTaskElement(task, true)));

        toggleEmptyStates();
        updateCounts();
        applyFilterVisibility();
    }

    function addTask() {
        const text = taskInput.value.trim();
        if (!text) {
            taskInput.focus();
            return;
        }
        state.active.unshift(createTask(text));
        taskInput.value = "";
        saveToStorage();
        renderTasks();
        taskInput.focus();
    }

    function editTask(taskId, isCompleted) {
        const source = isCompleted ? state.completed : state.active;
        const targetTask = source.find((task) => task.id === taskId);
        if (!targetTask) return;

        const nextText = prompt("Edit your task:", targetTask.text);
        if (nextText === null) return;
        const trimmed = nextText.trim();
        if (!trimmed) return;

        targetTask.text = trimmed;
        saveToStorage();
        renderTasks();
    }

    function deleteTask(taskId, isCompleted) {
        const listElement = isCompleted ? completedList : activeList;
        removeTaskWithAnimation(listElement, taskId, () => {
            if (isCompleted) {
                state.completed = state.completed.filter((task) => task.id !== taskId);
            } else {
                state.active = state.active.filter((task) => task.id !== taskId);
            }
            saveToStorage();
            renderTasks();
        });
    }

    function toggleTaskCompletion(taskId, isCompleted) {
        if (isCompleted) {
            const task = state.completed.find((item) => item.id === taskId);
            if (!task) return;
            removeTaskWithAnimation(completedList, taskId, () => {
                state.completed = state.completed.filter((item) => item.id !== taskId);
                state.active.unshift(task);
                saveToStorage();
                renderTasks();
            });
            return;
        }

        const task = state.active.find((item) => item.id === taskId);
        if (!task) return;
        removeTaskWithAnimation(activeList, taskId, () => {
            state.active = state.active.filter((item) => item.id !== taskId);
            state.completed.unshift(task);
            saveToStorage();
            renderTasks();
        });
    }

    function clearCompleted() {
        if (state.completed.length === 0) return;
        state.completed = [];
        saveToStorage();
        renderTasks();
    }

    function clearAllTasks() {
        if (state.active.length === 0 && state.completed.length === 0) return;
        state.active = [];
        state.completed = [];
        saveToStorage();
        renderTasks();
    }

    function setFilter(nextFilter) {
        state.filter = nextFilter;
        filterButtons.forEach((button) => {
            button.classList.toggle("is-active", button.dataset.filter === nextFilter);
        });
        applyFilterVisibility();
    }

    function applyTheme() {
        document.body.classList.toggle("dark", state.theme === "dark");
        themeToggleBtn.textContent = state.theme === "dark" ? "☀ Light" : "🌙 Dark";
        themeToggleBtn.setAttribute("aria-label", state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }

    function toggleTheme() {
        state.theme = state.theme === "dark" ? "light" : "dark";
        applyTheme();
        saveToStorage();
    }

    function attachEvents() {
        addTaskBtn.addEventListener("click", addTask);
        taskInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") addTask();
        });
        clearCompletedBtn.addEventListener("click", clearCompleted);
        clearAllBtn.addEventListener("click", clearAllTasks);
        themeToggleBtn.addEventListener("click", toggleTheme);
        filterButtons.forEach((button) => {
            button.addEventListener("click", () => setFilter(button.dataset.filter));
        });
    }

    function init() {
        loadFromStorage();
        applyTheme();
        attachEvents();
        renderTasks();
    }

    init();
})();
