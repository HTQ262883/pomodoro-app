const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pomodoroAPI', {
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (settings) => ipcRenderer.invoke('set-settings', settings),

  // Tasks
  getTasks: () => ipcRenderer.invoke('get-tasks'),
  addTask: (title) => ipcRenderer.invoke('add-task', title),
  deleteTask: (id) => ipcRenderer.invoke('delete-task', id),
  toggleTask: (id) => ipcRenderer.invoke('toggle-task', id),
  incrementTaskPomodoro: (id) => ipcRenderer.invoke('increment-task-pomodoro', id),

  // Statistics
  getStatistics: () => ipcRenderer.invoke('get-statistics'),
  addSession: (session) => ipcRenderer.invoke('add-session', session),

  // Window
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('set-always-on-top', flag),

  // Notification
  showNotification: (opts) => ipcRenderer.invoke('show-notification', opts),
});
