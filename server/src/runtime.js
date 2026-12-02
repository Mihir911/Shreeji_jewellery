export function getRuntime(req) {
  const runtime = req.app?.locals?.runtime;
  if (!runtime) throw Error("Application runtime is not configured.");
  return runtime;
}
