// ── State ─────────────────────────────────────────────────────────
const state = {
  // Timer
  mode: 'idle', // idle | running | paused | finished
  sessionType: 'work', // work | shortBreak | longBreak
  timeLeft: 0, // seconds
  totalTime: 0, // seconds for progress
  completedPomodoros: 0, // in current cycle
  timerInterval: null,

  // Data
  settings: {},
  tasks: [],
  stats: [],

  // Active task
  activeTaskId: null,
};

// ── DOM refs ─────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  sessionLabel: $('#session-label'),
  timerDisplay: $('#timer-display'),
  progressBar: $('#progress-bar'),
  timerSection: $('#timer-section'),
  completedTomatoes: $('#completed-tomatoes'),
  currentTaskDisplay: $('#current-task-display'),
  btnStart: $('#btn-start'),
  btnPause: $('#btn-pause'),
  btnReset: $('#btn-reset'),
  btnSkip: $('#btn-skip'),
  btnAlwaysOnTop: $('#btn-always-on-top'),
  btnSettings: $('#btn-settings'),
  taskInput: $('#task-input'),
  btnAddTask: $('#btn-add-task'),
  taskList: $('#task-list'),
  statToday: $('#stat-today'),
  statWeek: $('#stat-week'),
  statTotal: $('#stat-total'),
  settingsModal: $('#settings-modal'),
  btnSaveSettings: $('#btn-save-settings'),
  btnCloseSettings: $('#btn-close-settings'),
};

// ── Time formatting ──────────────────────────────────────────────
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// ── Timer logic ──────────────────────────────────────────────────
function getSessionDuration() {
  const s = state.settings;
  switch (state.sessionType) {
    case 'work': return (s.workDuration || 25) * 60;
    case 'shortBreak': return (s.shortBreakDuration || 5) * 60;
    case 'longBreak': return (s.longBreakDuration || 20) * 60;
    default: return 25 * 60;
  }
}

function resetToWork() {
  state.sessionType = 'work';
  state.timeLeft = (state.settings.workDuration || 25) * 60;
  state.totalTime = state.timeLeft;
  updateSessionLabel();
  updateTimerDisplay();
  updateProgressBar();
}

function startTimer() {
  if (state.mode === 'running') return;
  if (state.timeLeft <= 0) resetToWork();

  state.mode = 'running';
  dom.btnStart.style.display = 'none';
  dom.btnPause.style.display = '';
  dom.btnReset.style.display = '';
  dom.btnSkip.style.display = '';

  state.timerInterval = setInterval(tick, 1000);
}

function pauseTimer() {
  state.mode = 'paused';
  dom.btnStart.style.display = '';
  dom.btnPause.style.display = 'none';
  dom.btnStart.textContent = '▶ 继续';
  clearInterval(state.timerInterval);
}

function resetTimer() {
  state.mode = 'idle';
  clearInterval(state.timerInterval);
  state.sessionType = 'work';
  state.timeLeft = (state.settings.workDuration || 25) * 60;
  state.totalTime = state.timeLeft;
  state.timerInterval = null;

  dom.btnStart.style.display = '';
  dom.btnPause.style.display = 'none';
  dom.btnReset.style.display = 'none';
  dom.btnSkip.style.display = 'none';
  dom.btnStart.textContent = '▶ 开始';

  updateSessionLabel();
  updateTimerDisplay();
  updateProgressBar();
}

function skipBreak() {
  if (state.sessionType === 'shortBreak' || state.sessionType === 'longBreak') {
    clearInterval(state.timerInterval);
    state.sessionType = 'work';
    state.timeLeft = (state.settings.workDuration || 25) * 60;
    state.totalTime = state.timeLeft;
    state.mode = 'idle';
    dom.timerSection.classList.remove('break-mode');
    dom.timerSection.classList.add('work-mode');
    resetTimer();
  }
}

function tick() {
  if (state.timeLeft > 0) {
    state.timeLeft--;
    updateTimerDisplay();
    updateProgressBar();
  } else {
    finishSession();
  }
}

function finishSession() {
  clearInterval(state.timerInterval);
  state.mode = 'finished';

  // Play sound
  if (state.settings.soundEnabled) {
    const audio = new Audio('../assets/bell.wav');
    audio.play().catch(() => {});
  }

  // Save statistics
  const now = new Date();
  window.pomodoroAPI.addSession({
    date: now.toISOString(),
    type: state.sessionType,
    duration: state.totalTime / 60,
    taskId: state.activeTaskId,
  });

  if (state.sessionType === 'work') {
    state.completedPomodoros++;
    if (state.activeTaskId) {
      window.pomodoroAPI.incrementTaskPomodoro(state.activeTaskId);
    }
    // Notification
    window.pomodoroAPI.showNotification({
      title: '🍅 番茄钟',
      body: '工作时间结束！休息一下吧~',
    });
  } else {
    window.pomodoroAPI.showNotification({
      title: '🍅 番茄钟',
      body: '休息结束！准备开始新的番茄吧~',
    });
  }

  // Determine next session
  const interval = state.settings.longBreakInterval || 4;
  if (state.sessionType === 'work') {
    if (state.completedPomodoros % interval === 0) {
      state.sessionType = 'longBreak';
      state.timeLeft = (state.settings.longBreakDuration || 20) * 60;
    } else {
      state.sessionType = 'shortBreak';
      state.timeLeft = (state.settings.shortBreakDuration || 5) * 60;
    }
  } else {
    state.sessionType = 'work';
    state.timeLeft = (state.settings.workDuration || 25) * 60;
  }

  state.totalTime = state.timeLeft;
  state.mode = 'idle';

  dom.btnStart.style.display = '';
  dom.btnPause.style.display = 'none';
  dom.btnReset.style.display = 'none';
  dom.btnSkip.style.display = 'none';
  dom.btnStart.textContent = '▶ 开始';

  updateSessionLabel();
  updateTimerDisplay();
  updateProgressBar();
  updateModeClass();
  updateTomatoes();
  refreshTasks();
  refreshStats();
}

function updateSessionLabel() {
  const labels = {
    work: '🔴 工作时间',
    shortBreak: '🟢 短休息',
    longBreak: '💚 长休息',
  };
  dom.sessionLabel.textContent = labels[state.sessionType] || '';
}

function updateModeClass() {
  dom.timerSection.classList.remove('work-mode', 'break-mode');
  if (state.sessionType === 'work') {
    dom.timerSection.classList.add('work-mode');
  } else {
    dom.timerSection.classList.add('break-mode');
    // Update skip button visibility
    dom.btnSkip.style.display = state.mode === 'running' ? '' : 'none';
  }
}

function updateTimerDisplay() {
  dom.timerDisplay.textContent = formatTime(state.timeLeft);
  updateModeClass();
}

function updateProgressBar() {
  if (state.totalTime <= 0) {
    dom.progressBar.style.width = '0%';
    return;
  }
  const pct = ((state.totalTime - state.timeLeft) / state.totalTime) * 100;
  dom.progressBar.style.width = pct + '%';
}

function updateTomatoes() {
  const interval = state.settings.longBreakInterval || 4;
  const cyclePos = state.completedPomodoros % interval;
  let html = '';
  for (let i = 0; i < interval; i++) {
    html += `<span class="tomato ${i < cyclePos ? 'filled' : ''}">🍅</span>`;
  }
  dom.completedTomatoes.innerHTML = html;
}

// ── Tasks ────────────────────────────────────────────────────────
async function refreshTasks() {
  state.tasks = await window.pomodoroAPI.getTasks();
  renderTaskList();
}

function renderTaskList() {
  const active = state.tasks.filter(t => !t.completed);
  const done = state.tasks.filter(t => t.completed);

  dom.taskList.innerHTML = [
    ...active.map(t => renderTaskItem(t)),
    ...done.map(t => renderTaskItem(t)),
  ].join('');

  updateCurrentTaskDisplay();
}

function renderTaskItem(task) {
  const isActive = task.id === state.activeTaskId;
  const cls = (task.completed ? 'completed' : '') + (isActive ? ' active' : '');
  return `
    <li class="${cls}" data-id="${task.id}">
      <input type="checkbox" class="task-check" ${task.completed ? 'checked' : ''} data-id="${task.id}">
      <span class="task-title" data-id="${task.id}">${escapeHtml(task.title)}</span>
      <span class="task-pomodoros">🍅×${task.pomodoros}</span>
      <button class="task-delete" data-id="${task.id}" title="删除">✕</button>
    </li>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function updateCurrentTaskDisplay() {
  if (state.activeTaskId) {
    const task = state.tasks.find(t => t.id === state.activeTaskId);
    if (task) {
      dom.currentTaskDisplay.textContent = `🎯 当前专注：「${task.title}」`;
      return;
    }
  }
  dom.currentTaskDisplay.textContent = '';
}

async function addTask(title) {
  await window.pomodoroAPI.addTask(title);
  await refreshTasks();
}

async function deleteTask(id) {
  if (id === state.activeTaskId) state.activeTaskId = null;
  await window.pomodoroAPI.deleteTask(id);
  await refreshTasks();
}

async function toggleTask(id) {
  await window.pomodoroAPI.toggleTask(id);
  await refreshTasks();
}

function setActiveTask(id) {
  if (state.mode === 'running') return; // Don't switch during active session
  state.activeTaskId = state.activeTaskId === id ? null : id;
  renderTaskList();
}

// ── Task list event delegation ───────────────────────────────────
dom.taskList.addEventListener('click', (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains('task-delete')) {
    deleteTask(id);
  } else if (e.target.classList.contains('task-check')) {
    toggleTask(id);
  } else if (e.target.classList.contains('task-title')) {
    setActiveTask(id);
  }
});

// ── Stats ────────────────────────────────────────────────────────
async function refreshStats() {
  state.stats = await window.pomodoroAPI.getStatistics();
  const sessions = state.stats?.sessions || [];
  const workSessions = sessions.filter(s => s.type === 'work');

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  // This week's Monday
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  const mondayStr = monday.toISOString().slice(0, 10);

  const todayPomos = workSessions.filter(s => s.date.slice(0, 10) === todayStr).length;
  const weekPomos = workSessions.filter(s => s.date.slice(0, 10) >= mondayStr).length;
  const totalPomos = workSessions.length;

  dom.statToday.textContent = todayPomos;
  dom.statWeek.textContent = weekPomos;
  dom.statTotal.textContent = totalPomos;
}

// ── Settings Modal ───────────────────────────────────────────────
async function openSettings() {
  const s = state.settings;
  $('#set-work').value = s.workDuration;
  $('#set-short-break').value = s.shortBreakDuration;
  $('#set-long-break').value = s.longBreakDuration;
  $('#set-long-interval').value = s.longBreakInterval;
  $('#set-sound').checked = s.soundEnabled;
  $('#set-notification').checked = s.notificationEnabled;
  dom.settingsModal.style.display = '';
}

function closeSettings() {
  dom.settingsModal.style.display = 'none';
}

async function saveSettings() {
  const newSettings = {
    workDuration: parseInt($('#set-work').value) || 25,
    shortBreakDuration: parseInt($('#set-short-break').value) || 5,
    longBreakDuration: parseInt($('#set-long-break').value) || 20,
    longBreakInterval: parseInt($('#set-long-interval').value) || 4,
    soundEnabled: $('#set-sound').checked,
    notificationEnabled: $('#set-notification').checked,
    alwaysOnTop: state.settings.alwaysOnTop,
  };

  await window.pomodoroAPI.setSettings(newSettings);
  state.settings = newSettings;

  // Reset timer if idle
  if (state.mode === 'idle') {
    resetToWork();
  }
  updateTomatoes();
  closeSettings();
}

// ── Always on Top ────────────────────────────────────────────────
async function toggleAlwaysOnTop() {
  const newVal = !state.settings.alwaysOnTop;
  await window.pomodoroAPI.setAlwaysOnTop(newVal);
  state.settings.alwaysOnTop = newVal;
  dom.btnAlwaysOnTop.classList.toggle('active', newVal);
}

// ── Event bindings ───────────────────────────────────────────────
dom.btnStart.addEventListener('click', startTimer);
dom.btnPause.addEventListener('click', pauseTimer);
dom.btnReset.addEventListener('click', resetTimer);
dom.btnSkip.addEventListener('click', skipBreak);
dom.btnAlwaysOnTop.addEventListener('click', toggleAlwaysOnTop);
dom.btnSettings.addEventListener('click', openSettings);
dom.btnSaveSettings.addEventListener('click', saveSettings);
dom.btnCloseSettings.addEventListener('click', closeSettings);

dom.btnAddTask.addEventListener('click', () => {
  const title = dom.taskInput.value.trim();
  if (title) {
    addTask(title);
    dom.taskInput.value = '';
  }
});

dom.taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const title = dom.taskInput.value.trim();
    if (title) {
      addTask(title);
      dom.taskInput.value = '';
    }
  }
});

// Close modal on overlay click
dom.settingsModal.addEventListener('click', (e) => {
  if (e.target === dom.settingsModal) closeSettings();
});

// ── Init ─────────────────────────────────────────────────────────
async function init() {
  state.settings = await window.pomodoroAPI.getSettings();
  state.tasks = await window.pomodoroAPI.getTasks();

  // Apply always-on-top state
  dom.btnAlwaysOnTop.classList.toggle('active', state.settings.alwaysOnTop);

  // Init timer
  state.timeLeft = (state.settings.workDuration || 25) * 60;
  state.totalTime = state.timeLeft;
  updateTimerDisplay();
  updateProgressBar();
  updateTomatoes();

  // Init tasks
  renderTaskList();

  // Init stats
  refreshStats();
}

init();
