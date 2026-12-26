const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('AtlasNative', {
  isNative: () => true,
  setThemeBars: (isDark) => ipcRenderer.send('atlas:theme', Boolean(isDark)),
  haptic: () => {},
  saveFile: (base64Data, fileName, mimeType) =>
    ipcRenderer.sendSync('atlas:save-file', { base64Data, fileName, mimeType }),
  shareFile: (base64Data, fileName, mimeType) =>
    ipcRenderer.sendSync('atlas:share-file', { base64Data, fileName, mimeType })
});
