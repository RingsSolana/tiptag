// The server holds the API keys. Release builds use the hosted one (.env.production);
// in development, `adb reverse tcp:8787 tcp:8787` points localhost at yours.
export const API_URL = (process.env.EXPO_PUBLIC_TIPTAG_API || 'http://localhost:8787').replace(/\/+$/, '')
