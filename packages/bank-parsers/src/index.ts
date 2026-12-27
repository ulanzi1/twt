// @twt/bank-parsers — reads a bank statement from ANY bank in India (Story 7.19; `2026-12-26-666`). See the README.
//
// ⭐ One entry point, `readStatementFile`: the upload and the matcher both call it with the same inputs. It answers `read` only for a file that
// proves its own reading. ⛔ No storage, no network, no database, no clock. Dependency direction: bank-parsers → @twt/domain, never the reverse.

export { readStatementFile, type ReadStatementFileInput, type RefusedReason, type StatementFileReading } from './read-file.js';
export { NOT_PROVED_REASONS, READER_VERSION, type NotProvedReason, type ReadingContext } from './prove.js';
export { StatementReaderBusyError } from './open-file.js';
export { STATEMENT_FILE_KINDS, decodeStatementText, statementFileKind, type StatementFileKind } from './kind.js';
export type { BankParseResult, RejectedRow } from './words.js';
