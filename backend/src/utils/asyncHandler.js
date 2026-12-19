/**
 * Wraps an async Express route/controller handler and forwards any rejected
 * promise to Express's centralized error middleware.
 */
export function asyncHandler(fn) {
  return function wrappedAsyncHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default asyncHandler;
