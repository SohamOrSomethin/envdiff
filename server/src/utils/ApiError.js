/**
 * Standardized HTTP error class for API responses.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} code
   * @param {string} message
   * @param {Array<object>} [details=[]]
   */
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, details = [], code = 'BAD_REQUEST') {
    return new ApiError(400, code, message, details);
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new ApiError(404, code, message);
  }

  static conflict(message = 'Resource already exists', code = 'CONFLICT') {
    return new ApiError(409, code, message);
  }

  static notImplemented(message = 'Endpoint not yet implemented', code = 'NOT_IMPLEMENTED') {
    return new ApiError(501, code, message);
  }
}
