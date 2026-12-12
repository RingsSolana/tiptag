// Tip links arrive as https://<server>/pay?... through Android App Links; the screen lives at /pay.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const match = /^https?:\/\/[^\s?#]+\/pay\/?(\?.*)?$/.exec(path)
  return match ? `/pay${match[1] ?? ''}` : path
}
