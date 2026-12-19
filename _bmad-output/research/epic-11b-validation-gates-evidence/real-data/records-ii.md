
```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=1 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1304.9,
    "p95": 1422.2,
    "p99": 1422.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:36:51.862Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=2 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1282.8,
    "p95": 1314.9,
    "p99": 1314.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:01.103Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=3 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1521.5,
    "p95": 1657.3,
    "p99": 1657.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:12.945Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=4 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1342.3,
    "p95": 1461.6,
    "p99": 1461.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:23.194Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=5 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1380.9,
    "p95": 1567.3,
    "p99": 1567.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:34.393Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=6 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1519.6,
    "p95": 1539.9,
    "p99": 1539.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:45.958Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=7 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1638.5,
    "p95": 1652.3,
    "p99": 1652.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:37:58.504Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=8 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=8\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1742.3,
    "p95": 1771.6,
    "p99": 1771.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:38:11.877Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=9 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=9\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1853.3,
    "p95": 1879.6,
    "p99": 1879.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:38:26.185Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=10 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=10\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2005.4,
    "p95": 2042.2,
    "p99": 2042.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:38:41.453Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=11 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=11\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2091.9,
    "p95": 2178.6,
    "p99": 2178.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:38:57.748Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=12 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=12\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2278.7,
    "p95": 2299.9,
    "p99": 2299.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:39:15.131Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=13 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=13\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2304.5,
    "p95": 2424.3,
    "p99": 2424.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:39:33.129Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=14 viewport=360 posture=ii",
  "config": {
    "n": 3,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?page=14\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2325.5,
    "p95": 2340.7,
    "p99": 2340.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:39:50.947Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=1 viewport=360 posture=ii",
  "config": {
    "n": 24,
    "m": 24,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?district=Patna\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1277.2,
    "p95": 1279.5,
    "p99": 1279.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:39:59.476Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=1 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1279.8,
    "p95": 1287.5,
    "p99": 1287.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:08.017Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=2 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1282.6,
    "p95": 1288.6,
    "p99": 1288.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:16.954Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=3 viewport=360 posture=ii",
  "config": {
    "n": 20,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1275.5,
    "p95": 1285,
    "p99": 1285,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:26.050Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=1 viewport=360 posture=ii",
  "config": {
    "n": 25,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=C\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1280.7,
    "p95": 1288,
    "p99": 1288,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:34.622Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=2 viewport=360 posture=ii",
  "config": {
    "n": 16,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=C&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1273.4,
    "p95": 1277,
    "p99": 1277,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:43.354Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=P-2026-11-013 page=1 viewport=360 posture=ii",
  "config": {
    "n": 1,
    "m": 1,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=P-2026-11-013\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1269.8,
    "p95": 1276.3,
    "p99": 1276.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:51.439Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=1 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1169.4,
    "p95": 1220.8,
    "p99": 1220.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:40:59.369Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=2 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1219.2,
    "p95": 1224.5,
    "p99": 1224.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:07.289Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=3 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1220.9,
    "p95": 1226.5,
    "p99": 1226.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:15.235Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=4 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1219.9,
    "p95": 1224.3,
    "p99": 1224.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:23.106Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=5 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1221.1,
    "p95": 1225.3,
    "p99": 1225.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:31.019Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=6 viewport=360 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1219.4,
    "p95": 1227.4,
    "p99": 1227.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:38.919Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=7 viewport=360 posture=ii",
  "config": {
    "n": 30,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1220.1,
    "p95": 1226.7,
    "p99": 1226.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:46.829Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=1 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1283.5,
    "p95": 1372.6,
    "p99": 1372.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:41:55.564Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=2 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1279.4,
    "p95": 1285.5,
    "p99": 1285.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:42:04.646Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=3 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1275.8,
    "p95": 1280.6,
    "p99": 1280.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:42:14.031Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=4 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1280.4,
    "p95": 1284.2,
    "p99": 1284.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:42:23.757Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=5 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1382.1,
    "p95": 1397.2,
    "p99": 1397.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:42:34.434Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=6 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1758.1,
    "p95": 1951.6,
    "p99": 1951.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:42:48.937Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=7 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1642.6,
    "p95": 1838.4,
    "p99": 1838.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:43:01.971Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=8 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=8\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1708.4,
    "p95": 1763.4,
    "p99": 1763.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:43:15.182Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=9 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=9\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1850.6,
    "p95": 1906,
    "p99": 1906,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:43:29.354Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=10 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=10\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1977.2,
    "p95": 2106.8,
    "p99": 2106.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:43:44.678Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=11 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=11\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 2113.1,
    "p95": 2227.3,
    "p99": 2227.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:44:01.120Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=12 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=12\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 2493.9,
    "p95": 2601.9,
    "p99": 2601.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:44:20.819Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=13 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=13\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 2320.9,
    "p95": 2327.5,
    "p99": 2327.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:44:38.663Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=14 viewport=1280 posture=ii",
  "config": {
    "n": 3,
    "m": 328,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?page=14\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 2301.8,
    "p95": 2333.7,
    "p99": 2333.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:44:56.432Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=1 viewport=1280 posture=ii",
  "config": {
    "n": 24,
    "m": 24,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?district=Patna\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1280.7,
    "p95": 1287,
    "p99": 1287,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:04.922Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=1 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1277.3,
    "p95": 1293.3,
    "p99": 1293.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:13.548Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=2 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1277.7,
    "p95": 1297.3,
    "p99": 1297.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:22.399Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=3 viewport=1280 posture=ii",
  "config": {
    "n": 20,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1285.1,
    "p95": 1285.4,
    "p99": 1285.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:31.499Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=1 viewport=1280 posture=ii",
  "config": {
    "n": 25,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=C\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1287.6,
    "p95": 1296.7,
    "p99": 1296.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:40.042Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=2 viewport=1280 posture=ii",
  "config": {
    "n": 16,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=C&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1273.9,
    "p95": 1283.2,
    "p99": 1283.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:48.730Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=P-2026-11-013 page=1 viewport=1280 posture=ii",
  "config": {
    "n": 1,
    "m": 1,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog?poolCode=P-2026-11-013\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1272.7,
    "p95": 1276.9,
    "p99": 1276.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:45:56.826Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=1 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1226.9,
    "p95": 1229.6,
    "p99": 1229.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:04.722Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=2 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1178,
    "p95": 1226.2,
    "p99": 1226.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:12.630Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=3 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1222.3,
    "p95": 1238.2,
    "p99": 1238.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:20.531Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=4 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1224.4,
    "p95": 1232.5,
    "p99": 1232.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:28.432Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=5 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1187.1,
    "p95": 1227.4,
    "p99": 1227.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:36.350Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=6 viewport=1280 posture=ii",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1225.3,
    "p95": 1236,
    "p99": 1236,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:44.281Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=7 viewport=1280 posture=ii",
  "config": {
    "n": 30,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"ii\",\"page\":\"/sahyog-vivran/1NqTLyA_UU7GL1JQ3YkP2A?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":true,\"publicationClauseRows\":1,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"d8cb3bfd-f8b3-42e1-aa05-0809b935a14d\",\"manifestRunId\":\"db2266b4-4532-4030-bec8-87814748a4e3\",\"uncommittedSourceDiffSha256\":\"e5c9523bd4a88e2f1ef3f24fa3215242f31bb5919819fa788abfbdf8799f4832\"}",
    "dbVersion": null
  },
  "gitCommit": "d04b37b2d",
  "results": {
    "p50": 1232.9,
    "p95": 1251.4,
    "p99": 1251.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:46:52.330Z"
}
```
