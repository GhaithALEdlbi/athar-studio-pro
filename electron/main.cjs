const {app, BrowserWindow, shell} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const entry = path.join(__dirname, '..', 'dist', 'index.html');
const entryURL = pathToFileURL(entry).href;

function createWindow() {
  const window = new BrowserWindow({
    width: 1440, height: 900, minWidth: 850, minHeight: 600,
    title: 'أَثَر Studio Pro', backgroundColor: '#10313b',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false}
  });
  window.setMenuBarVisibility(false);
  window.webContents.setWindowOpenHandler(({url}) => {
    if (url === entryURL + '#speaker-console') return {action:'allow',overrideBrowserWindowOptions:{width:1100,height:750,title:'أَثَر — نافذة المحاضر',webPreferences:{contextIsolation:true,sandbox:true,nodeIntegration:false}}};
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return {action: 'deny'};
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== entryURL && !url.startsWith(entryURL + '#')) event.preventDefault();
  });
  void window.loadFile(entry);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
