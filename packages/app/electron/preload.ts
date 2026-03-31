import { contextBridge } from 'electron'

// Los handlers IPC se expondrán aquí a medida que se implementen las features
contextBridge.exposeInMainWorld('api', {})
