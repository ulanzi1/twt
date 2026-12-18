// The SERVER preset (Story 14.7a, DL6 A): a runtime dependency of apps/api / apps/jobs / apps/public — ⛔ raw console, and
// ⛔ `console` as a value. `jobsServerConfig` also carves out the SEVEN one-shot CLI files BY PATH (code review CR1-P23: the
// by-path carve-outs live ONLY here, ⛔ in the shared preset every other package uses).
import { jobsServerConfig } from '@twt/eslint-config-twt';
export default jobsServerConfig;
