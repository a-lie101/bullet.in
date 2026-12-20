// Logs an unexpected error without anything a person wrote or a service sent
// back. Messages and extra properties can quote card text, tokens or API
// response bodies, so only the error's class name, its kind, its HTTP status
// and its stack frames reach the log, never its message.

const NAME = /^[A-Za-z_$][\w$]{0,59}$/; // a class name, such as TypeError
const KIND = /^[a-z][a-z0-9-]{0,39}$/; // one of our codes, such as needs-token

export function logError(context: string, error: unknown): void {
  console.error(describeError(context, error));
}

export function describeError(context: string, error: unknown): string {
  try {
    if (!(error instanceof Error)) return `${context}: thrown ${typeof error}`;
    const fields = error as Error & { kind?: unknown; status?: unknown; statusCode?: unknown };
    const name = typeof error.name === 'string' && NAME.test(error.name) ? error.name : 'Error';
    const details: string[] = [];
    if (typeof fields.kind === 'string' && KIND.test(fields.kind)) details.push(`kind ${fields.kind}`);
    const status = fields.status ?? fields.statusCode;
    if (typeof status === 'number' && Number.isInteger(status)) details.push(`status ${status}`);
    const summary = `${context}: ${name}${details.length > 0 ? ` (${details.join(', ')})` : ''}`;
    return [summary, ...stackFrames(error)].join('\n');
  } catch {
    // A hostile getter on the error, say. Never let logging throw.
    return `${context}: an error that couldn't be described`;
  }
}

// V8 writes a stack when it's first read, starting with "<name>: <message>",
// and a message can run over several lines. Skip as many lines as that header
// has, then keep only lines that look like frames.
function stackFrames(error: Error): string[] {
  if (typeof error.stack !== 'string') return [];
  const headerLines = Error.prototype.toString.call(error).split('\n').length;
  return error.stack
    .split('\n')
    .slice(headerLines)
    .filter((line) => /^\s+at /.test(line))
    .map((line) => `    ${line.trim()}`);
}
