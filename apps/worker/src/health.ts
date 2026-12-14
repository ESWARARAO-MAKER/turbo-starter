import fs from "node:fs";

/** Touch the file now and every few seconds, so something outside can tell the worker is alive. */
export function startHeartbeat(file: string, everyMs = 10_000): () => void {
  const touch = () => fs.writeFileSync(file, String(Date.now()));
  touch();
  const timer = setInterval(touch, everyMs);
  return () => {
    clearInterval(timer);
    fs.rmSync(file, { force: true });
  };
}

/** True if the file was touched in the last `maxAgeMs`. */
export function isAlive(file: string, maxAgeMs = 30_000, now = Date.now()): boolean {
  try {
    return now - fs.statSync(file).mtimeMs <= maxAgeMs;
  } catch {
    return false;
  }
}
