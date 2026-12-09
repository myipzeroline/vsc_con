/** Decode UTF-8 URL escapes while preserving encoded separators such as %2F. */
export function normalizeContentPath(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}
