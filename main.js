const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen } = require('electron');
const path = require('path');

let mainWindow;
let tray;

function createWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 480,
    height: 520,
    x: screenWidth - 480 - 20, // 就在右下角，留点边距
    y: screenHeight - 520 - 20,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  // Make the window ignore mouse events on transparent areas
  mainWindow.setIgnoreMouseEvents(false);

  mainWindow.loadFile('index.html');

  // Allow dragging the window
  ipcMain.on('window-move', (event, { deltaX, deltaY }) => {
    if (mainWindow) {
      const [x, y] = mainWindow.getPosition();
      mainWindow.setPosition(x + deltaX, y + deltaY);
    }
  });

  // Handle state change from renderer
  ipcMain.on('change-state', (event, state) => {
    mainWindow.webContents.send('set-state', state);
  });

  // Handle click-through toggle
  ipcMain.on('set-ignore-mouse', (event, ignore) => {
    mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
  });
}

function createTray() {
  // Create a simple tray icon using a data URL
  const iconSize = 16;
  const canvas = nativeImage.createEmpty();

  // Use a simple 16x16 icon
  tray = new Tray(nativeImage.createFromBuffer(
    createTrayIconBuffer(),
    { width: iconSize, height: iconSize }
  ));

  const contextMenu = Menu.buildFromTemplate([
    { label: '🐶 桌面宠物', enabled: false },
    { type: 'separator' },
    {
      label: '🍖 喂食',
      click: () => mainWindow.webContents.send('set-state', 'eating'),
    },
    {
      label: '😴 睡觉',
      click: () => mainWindow.webContents.send('set-state', 'sleeping'),
    },
    {
      label: '📚 学习',
      click: () => mainWindow.webContents.send('set-state', 'studying'),
    },
    {
      label: '🎮 娱乐',
      click: () => mainWindow.webContents.send('set-state', 'playing'),
    },
    {
      label: '🧍 待机',
      click: () => mainWindow.webContents.send('set-state', 'idle'),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip('桌面宠物 🐶');
  tray.setContextMenu(contextMenu);
}

function createTrayIconBuffer() {
  // Create a simple 16x16 PNG buffer (a paw print icon)
  // This is a minimal 16x16 PNG with a dog face
  const { createCanvas } = (() => {
    try {
      return require('canvas');
    } catch {
      // If canvas is not available, create a minimal icon
      return { createCanvas: null };
    }
  })();

  // Create a simple 16x16 raw RGBA buffer with a pawprint shape
  const size = 16;
  const buffer = Buffer.alloc(size * size * 4, 0);

  // Simple paw pattern
  const pawPixels = [
    // Top pads
    [4, 2], [5, 2], [10, 2], [11, 2],
    [4, 3], [5, 3], [10, 3], [11, 3],
    // Middle pads
    [2, 5], [3, 5], [12, 5], [13, 5],
    [2, 6], [3, 6], [12, 6], [13, 6],
    // Main pad
    [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7],
    [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8],
    [4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9],
    [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10],
    [6, 11], [7, 11], [8, 11], [9, 11],
  ];

  pawPixels.forEach(([x, y]) => {
    const offset = (y * size + x) * 4;
    buffer[offset] = 100;     // R
    buffer[offset + 1] = 80;  // G
    buffer[offset + 2] = 60;  // B
    buffer[offset + 3] = 255; // A
  });

  return buffer;
}

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
