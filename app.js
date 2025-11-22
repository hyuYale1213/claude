const STORAGE_KEY = 'personal-todos';

const taskForm = document.getElementById('taskForm');
const titleInput = document.getElementById('title');
const noteInput = document.getElementById('note');
const dueInput = document.getElementById('dueDate');
const prioritySelect = document.getElementById('priority');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const filters = document.querySelectorAll('.filters .chip');
const searchInput = document.getElementById('searchInput');
const clearCompletedBtn = document.getElementById('clearCompleted');
const exportBtn = document.getElementById('exportTasks');
const editDialog = document.getElementById('editDialog');
const cancelEditBtn = document.getElementById('cancelEdit');
const editForm = editDialog.querySelector('form');
const editTitle = document.getElementById('editTitle');
const editNote = document.getElementById('editNote');
const editDueDate = document.getElementById('editDueDate');
const editPriority = document.getElementById('editPriority');

let tasks = loadTasks();
let currentFilter = 'all';
let editingId = null;

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.warn('无法加载本地数据', error);
    return [];
  }
}

function persistTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createTask({ title, note, dueDate, priority }) {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    note: note.trim(),
    dueDate: dueDate || '',
    priority,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${Number(month)}月${Number(day)}日`;
}

function renderTasks() {
  taskList.innerHTML = '';

  const keyword = searchInput.value.trim().toLowerCase();
  const visibleTasks = tasks.filter((task) => {
    if (currentFilter === 'active' && task.completed) return false;
    if (currentFilter === 'completed' && !task.completed) return false;

    if (keyword) {
      return (
        task.title.toLowerCase().includes(keyword) ||
        task.note.toLowerCase().includes(keyword)
      );
    }
    return true;
  });

  emptyState.style.display = visibleTasks.length ? 'none' : 'block';

  visibleTasks
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    })
    .forEach((task) => {
      const node = renderTaskItem(task);
      taskList.appendChild(node);
    });
}

function renderTaskItem(task) {
  const template = document.getElementById('taskTemplate');
  const fragment = template.content.cloneNode(true);
  const li = fragment.querySelector('li');
  const checkbox = fragment.querySelector('.task-check');
  const titleEl = fragment.querySelector('.task-title');
  const noteEl = fragment.querySelector('.task-note');
  const metaEl = fragment.querySelector('.task-meta');
  const badge = fragment.querySelector('.badge');
  const editBtn = fragment.querySelector('[data-action="edit"]');
  const deleteBtn = fragment.querySelector('[data-action="delete"]');

  li.dataset.id = task.id;
  li.classList.toggle('completed', task.completed);
  checkbox.checked = task.completed;
  titleEl.textContent = task.title;
  noteEl.textContent = task.note || '无备注';

  const metaParts = [`创建于 ${new Date(task.createdAt).toLocaleDateString('zh-CN')}`];
  if (task.dueDate) metaParts.push(`截止：${formatDate(task.dueDate)}`);
  metaEl.textContent = metaParts.join(' · ');

  badge.textContent = task.priority === 'high' ? '高优先' : task.priority === 'low' ? '低优先' : '普通';
  badge.className = `badge ${task.priority}`;

  checkbox.addEventListener('change', () => toggleComplete(task.id, checkbox.checked));
  editBtn.addEventListener('click', () => openEditDialog(task.id));
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  return fragment;
}

function addTask(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;

  const newTask = createTask({
    title,
    note: noteInput.value,
    dueDate: dueInput.value,
    priority: prioritySelect.value,
  });

  tasks.unshift(newTask);
  persistTasks();
  renderTasks();
  taskForm.reset();
  titleInput.focus();
}

function toggleComplete(id, completed) {
  tasks = tasks.map((task) => (task.id === id ? { ...task, completed } : task));
  persistTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  persistTasks();
  renderTasks();
}

function setFilter(filter) {
  currentFilter = filter;
  filters.forEach((btn) => btn.classList.toggle('active', btn.dataset.filter === filter));
  renderTasks();
}

function clearCompleted() {
  tasks = tasks.filter((task) => !task.completed);
  persistTasks();
  renderTasks();
}

function exportTasks() {
  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'todos-backup.json';
  anchor.click();
  URL.revokeObjectURL(url);
}

function openEditDialog(id) {
  editingId = id;
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  editTitle.value = task.title;
  editNote.value = task.note;
  editDueDate.value = task.dueDate;
  editPriority.value = task.priority;
  editDialog.showModal();
}

function closeEditDialog() {
  editDialog.close();
  editingId = null;
}

function submitEdit(event) {
  event.preventDefault();
  if (!editingId) return;

  tasks = tasks.map((task) =>
    task.id === editingId
      ? {
          ...task,
          title: editTitle.value.trim(),
          note: editNote.value.trim(),
          dueDate: editDueDate.value,
          priority: editPriority.value,
        }
      : task
  );

  persistTasks();
  renderTasks();
  closeEditDialog();
}

function init() {
  taskForm.addEventListener('submit', addTask);
  filters.forEach((btn) => btn.addEventListener('click', () => setFilter(btn.dataset.filter)));
  searchInput.addEventListener('input', renderTasks);
  clearCompletedBtn.addEventListener('click', clearCompleted);
  exportBtn.addEventListener('click', exportTasks);
  cancelEditBtn.addEventListener('click', closeEditDialog);
  editForm.addEventListener('submit', submitEdit);

  renderTasks();
  titleInput.focus();
}

document.addEventListener('DOMContentLoaded', init);
