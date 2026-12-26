const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function sanitizeFileName(raw) {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  return cleaned || `atlas_export_${Date.now()}`;
}

function getAtlasDownloadsDir() {
  const dir = path.join(app.getPath('downloads'), 'Atlas');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function resolveIndexHtml() {
  const bundled = path.join(__dirname, 'www', 'index.html');
  if (fs.existsSync(bundled)) return bundled;
  return path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'www', 'index.html');
}

function createWindow() {
  Menu.setApplicationMenu(null);

  const isWin = process.platform === 'win32';
  const icoPath = path.join(__dirname, 'icon.ico');
  const pngPath = path.join(__dirname, 'icon.png');
  const iconPath = fs.existsSync(icoPath) ? icoPath : (fs.existsSync(pngPath) ? pngPath : undefined);

  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 520,
    minHeight: 620,
    backgroundColor: '#F6F4EF',
    icon: iconPath,
    title: 'Atlas — Universal File Atelier',
    titleBarStyle: isWin ? 'hidden' : 'default',
    titleBarOverlay: isWin
      ? {
          color: '#F6F4EF',
          symbolColor: '#161614',
          height: 46
        }
      : false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(resolveIndexHtml());

  mainWindow.webContents.on('did-finish-load', () => {
    const cssPath = path.join(__dirname, 'desktop.css');
    const jsPath = path.join(__dirname, 'desktop-inject.js');

    if (fs.existsSync(cssPath)) {
      mainWindow.webContents.insertCSS(fs.readFileSync(cssPath, 'utf8'));
    }
    if (fs.existsSync(jsPath)) {
      mainWindow.webContents.executeJavaScript(fs.readFileSync(jsPath, 'utf8'));
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('atlas:theme', (_event, isDark) => {
  if (!mainWindow) return;
  const bg = isDark ? '#111110' : '#F6F4EF';
  const sym = isDark ? '#F2EFE9' : '#161614';
  mainWindow.setBackgroundColor(bg);
  if (process.platform === 'win32' && typeof mainWindow.setTitleBarOverlay === 'function') {
    mainWindow.setTitleBarOverlay({ color: bg, symbolColor: sym, height: 46 });
  }
});

ipcMain.on('atlas:save-file', (event, { base64Data, fileName }) => {
  try {
    const safeName = sanitizeFileName(fileName);
    const defaultPath = path.join(getAtlasDownloadsDir(), safeName);

    const savePath = dialog.showSaveDialogSync(mainWindow, {
      title: 'Save Export — Atlas',
      defaultPath
    });

    if (!savePath) {
      event.returnValue = 'ERROR:Save cancelled';
      return;
    }

    fs.writeFileSync(savePath, Buffer.from(base64Data, 'base64'));
    event.returnValue = savePath;
  } catch (err) {
    event.returnValue = `ERROR:${err.message || 'Save failed'}`;
  }
});

ipcMain.on('atlas:share-file', (event, { base64Data, fileName }) => {
  try {
    const safeName = sanitizeFileName(fileName);
    const outPath = path.join(getAtlasDownloadsDir(), safeName);
    fs.writeFileSync(outPath, Buffer.from(base64Data, 'base64'));
    shell.showItemInFolder(outPath);
    event.returnValue = true;
  } catch (_err) {
    event.returnValue = false;
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
