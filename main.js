const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const Store = require('./store');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 520,
    height: 580,
    minWidth: 440,
    minHeight: 500,
    resizable: true,
    title: '🍅 番茄钟',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Apply saved alwaysOnTop setting
  const settings = Store.getSettings();
  if (settings.alwaysOnTop) {
    mainWindow.setAlwaysOnTop(true);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// ── IPC handlers ────────────────────────────────────────────────

// Settings
ipcMain.handle('get-settings', () => Store.getSettings());
ipcMain.handle('set-settings', (_event, settings) => Store.setSettings(settings));

// Tasks
ipcMain.handle('get-tasks', () => Store.getTasks());
ipcMain.handle('add-task', (_event, title) => Store.addTask(title));
ipcMain.handle('delete-task', (_event, id) => Store.deleteTask(id));
ipcMain.handle('toggle-task', (_event, id) => Store.toggleTask(id));
ipcMain.handle('increment-task-pomodoro', (_event, id) => Store.incrementTaskPomodoro(id));

// Statistics
ipcMain.handle('get-statistics', () => Store.getStatistics());
ipcMain.handle('add-session', (_event, session) => Store.addSession(session));

// Window controls
ipcMain.handle('set-always-on-top', (_event, flag) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag);
  }
  Store.setAlwaysOnTop(flag);
  return flag;
});

// Notification from renderer
ipcMain.handle('show-notification', (_event, { title, body }) => {
  const settings = Store.getSettings();
  if (!settings.notificationEnabled) return;
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});
