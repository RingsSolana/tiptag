// Native errors start with the Java class name, which release builds shorten to a few letters ("nn: ...").
const JAVA_CLASS = /^(?:(?:[a-z][\w$]*\.)+[\w$]+|[a-z][a-z\d$]{0,3}): /

export function formatError(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message.replace(JAVA_CLASS, '')
    // SPR errors carry just a code as the message; the reason or the cause says what went wrong.
    const reason = (error as { details?: { reason?: unknown } }).details?.reason
    if (typeof reason === 'string') {
      return `${message}: ${reason}`
    }
    if (error.cause) {
      return `${message}: ${formatError(error.cause)}`
    }
    return message
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message).replace(JAVA_CLASS, '')
  }
  // SPR's API errors are plain objects with only a code.
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error
  }
  return 'Unknown error occurred'
}
