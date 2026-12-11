const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    generatePDF: (payload) => ipcRenderer.invoke('generate-pdf', payload),
    openPDFPreview: (payload) => ipcRenderer.invoke('open-pdf-preview', payload),
    saveFile: (payload) => ipcRenderer.invoke('save-file', payload),
    saveFileUtf8: (payload) => ipcRenderer.invoke('save-file-utf8', payload)
});
