const SNAPSHOT_ID = 'prayer-prerender';

// The build writes the first page of requests into the document so the wall paints
// real cards before the API answers. Read it once and drop it so the DOM keeps one copy.
export function readPrerenderSnapshot(doc = typeof document === 'undefined' ? null : document) {
  const node = doc?.getElementById(SNAPSHOT_ID);
  if (!node?.textContent) return undefined;
  node.remove();

  try {
    const { requests, pagination } = JSON.parse(node.textContent);
    if (!Array.isArray(requests) || requests.length === 0) return undefined;
    return { pages: [{ requests, pagination }], pageParams: [1] };
  } catch {
    return undefined;
  }
}
