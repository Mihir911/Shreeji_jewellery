// @desc    Forward rejected async route handlers to the error middleware
// @access  Internal
export function asyncRoute(handler) {
  return (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);
}
