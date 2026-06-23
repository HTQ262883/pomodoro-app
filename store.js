const StoreLib = require('electron-store');

// electron-store v10+ is ESM-only; handle both module formats
let StoreConstructor;
if (typeof StoreLib === 'function') {
  StoreConstructor = StoreLib;
} else if (StoreLib.default && typeof StoreLib.default === 'function') {
  StoreConstructor = StoreLib.default;
} else {
  // electron-store v11+ returns a function via internal default
  StoreConstructor = StoreLib.default || StoreLib;
}

const store = new StoreConstructor({
  defaults: {
    settings: {
      workDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 20,
      longBreakInterval: 4,
      soundEnabled: true,
      notificationEnabled: true,
      alwaysOnTop: false,
    },
    tasks: [],
    statistics: {
      sessions: [],
    },
  },
});

// ── Settings ─────────────────────────────────────────────────────

function getSettings() {
  return store.get('settings');
}

function setSettings(settings) {
  store.set('settings', { ...getSettings(), ...settings });
}

function setAlwaysOnTop(flag) {
  const s = getSettings();
  s.alwaysOnTop = flag;
  store.set('settings', s);
}

// ── Tasks ────────────────────────────────────────────────────────

function getTasks() {
  return store.get('tasks');
}

function addTask(title) {
  const tasks = store.get('tasks');
  const task = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title,
    completed: false,
    pomodoros: 0,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  store.set('tasks', tasks);
  return task;
}

function deleteTask(id) {
  const tasks = store.get('tasks').filter(t => t.id !== id);
  store.set('tasks', tasks);
}

function toggleTask(id) {
  const tasks = store.get('tasks');
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    store.set('tasks', tasks);
  }
}

function incrementTaskPomodoro(id) {
  const tasks = store.get('tasks');
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.pomodoros += 1;
    store.set('tasks', tasks);
  }
}

// ── Statistics ───────────────────────────────────────────────────

function getStatistics() {
  return store.get('statistics');
}

function addSession(session) {
  const stats = store.get('statistics');
  stats.sessions.push({
    ...session,
    date: new Date().toISOString(),
  });
  store.set('statistics', stats);
}

// ── Export ───────────────────────────────────────────────────────

module.exports = {
  getSettings,
  setSettings,
  setAlwaysOnTop,
  getTasks,
  addTask,
  deleteTask,
  toggleTask,
  incrementTaskPomodoro,
  getStatistics,
  addSession,
};
