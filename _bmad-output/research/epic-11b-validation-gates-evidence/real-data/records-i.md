
```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=1 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1289.8,
    "p95": 1303.6,
    "p99": 1303.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:24:11.153Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=2 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1286,
    "p95": 1292.8,
    "p99": 1292.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:24:20.539Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=3 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1276.5,
    "p95": 1293.1,
    "p99": 1293.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:24:30.141Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=4 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1281.2,
    "p95": 1304.9,
    "p99": 1304.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:24:39.769Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=5 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1376.7,
    "p95": 1406.5,
    "p99": 1406.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:24:50.455Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=6 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1509.9,
    "p95": 1526.9,
    "p99": 1526.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:25:02.073Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=7 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1608.2,
    "p95": 1618.5,
    "p99": 1618.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:25:14.491Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=8 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=8\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1793.8,
    "p95": 2081.8,
    "p99": 2081.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:25:28.530Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=9 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=9\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2168.3,
    "p95": 2545.2,
    "p99": 2545.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:25:44.969Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=10 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=10\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2406.6,
    "p95": 2449.2,
    "p99": 2449.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:26:03.257Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=11 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=11\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2477.1,
    "p95": 2719.4,
    "p99": 2719.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:26:22.910Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=12 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=12\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2826.7,
    "p95": 3599.7,
    "p99": 3599.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:26:45.347Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=13 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=13\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2352.1,
    "p95": 2403.1,
    "p99": 2403.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:04.206Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=14 viewport=360 posture=i",
  "config": {
    "n": 1,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?page=14\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 2364.7,
    "p95": 2885.7,
    "p99": 2885.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:22.750Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=1 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 31,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?district=Patna\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1296.1,
    "p95": 1306.1,
    "p99": 1306.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:31.503Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=2 viewport=360 posture=i",
  "config": {
    "n": 6,
    "m": 31,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?district=Patna&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1288.7,
    "p95": 1295,
    "p99": 1295,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:40.247Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=1 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1292.4,
    "p95": 1308,
    "p99": 1308,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:49.154Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=2 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1299.8,
    "p95": 1311.3,
    "p99": 1311.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:27:58.310Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=3 viewport=360 posture=i",
  "config": {
    "n": 20,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1295,
    "p95": 1297.8,
    "p99": 1297.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:07.764Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=1 viewport=360 posture=i",
  "config": {
    "n": 25,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=C\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1291.2,
    "p95": 1302.6,
    "p99": 1302.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:16.476Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=2 viewport=360 posture=i",
  "config": {
    "n": 16,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=C&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1286.9,
    "p95": 1291,
    "p99": 1291,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:25.338Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=P-2026-11-013 page=1 viewport=360 posture=i",
  "config": {
    "n": 1,
    "m": 1,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=P-2026-11-013\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1268.7,
    "p95": 1283.7,
    "p99": 1283.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:33.456Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=1 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1225.1,
    "p95": 1234.8,
    "p99": 1234.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:41.470Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=2 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1177.6,
    "p95": 1220.8,
    "p99": 1220.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:49.347Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=3 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1228.7,
    "p95": 1236.6,
    "p99": 1236.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:28:57.239Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=4 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1180.5,
    "p95": 1222.7,
    "p99": 1222.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:05.122Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=5 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1226.8,
    "p95": 1227.3,
    "p99": 1227.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:13.020Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=6 viewport=360 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1226.7,
    "p95": 1236.7,
    "p99": 1236.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:20.935Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=7 viewport=360 posture=i",
  "config": {
    "n": 30,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":360,\"height\":800},\"deviceScaleFactor\":2,\"isMobile\":true,\"hasTouch\":true},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "9047fdbff",
  "results": {
    "p50": 1228.2,
    "p95": 1234.5,
    "p99": 1234.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:28.885Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=1 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1209,
    "p95": 1283.9,
    "p99": 1283.9,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:37.473Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=2 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1281.9,
    "p95": 1289.1,
    "p99": 1289.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:46.503Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=3 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1275.3,
    "p95": 1286.6,
    "p99": 1286.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:29:56.039Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=4 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1282.4,
    "p95": 1299.3,
    "p99": 1299.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:30:05.734Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=5 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1393.6,
    "p95": 1395.4,
    "p99": 1395.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:30:16.689Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=6 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1521.4,
    "p95": 1678,
    "p99": 1678,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:30:28.529Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=7 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1935.5,
    "p95": 3147.5,
    "p99": 3147.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:30:44.162Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=8 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=8\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2166,
    "p95": 2295.6,
    "p99": 2295.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:31:01.594Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=9 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=9\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2167.6,
    "p95": 2532.1,
    "p99": 2532.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:31:19.643Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=10 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=10\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2449.5,
    "p95": 2802.4,
    "p99": 2802.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:31:39.231Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=11 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=11\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2981.9,
    "p95": 3311.2,
    "p99": 3311.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:32:00.635Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=12 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=12\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2225,
    "p95": 2437.8,
    "p99": 2437.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:32:18.657Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=13 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=13\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2340.9,
    "p95": 2697.2,
    "p99": 2697.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:32:37.117Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog page=14 viewport=1280 posture=i",
  "config": {
    "n": 1,
    "m": 326,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?page=14\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 2811.8,
    "p95": 3164.8,
    "p99": 3164.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:32:58.746Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=1 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 31,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?district=Patna\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1299.9,
    "p95": 1353.1,
    "p99": 1353.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:07.774Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?district=Patna page=2 viewport=1280 posture=i",
  "config": {
    "n": 6,
    "m": 31,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?district=Patna&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1282.7,
    "p95": 1305.2,
    "p99": 1305.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:16.576Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=1 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1310.2,
    "p95": 1332.8,
    "p99": 1332.8,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:25.455Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=2 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1280.1,
    "p95": 1501,
    "p99": 1501,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:34.932Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?closedFrom=2026-08-24&closedTo=2026-10-05 page=3 viewport=1280 posture=i",
  "config": {
    "n": 20,
    "m": 70,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?closedFrom=2026-08-24&closedTo=2026-10-05&page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1295,
    "p95": 1299.5,
    "p99": 1299.5,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:44.368Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=1 viewport=1280 posture=i",
  "config": {
    "n": 25,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=C\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1274.6,
    "p95": 1283.2,
    "p99": 1283.2,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:33:53.032Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=C page=2 viewport=1280 posture=i",
  "config": {
    "n": 16,
    "m": 41,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=C&page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1276.2,
    "p95": 1289.1,
    "p99": 1289.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:01.719Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog?poolCode=P-2026-11-013 page=1 viewport=1280 posture=i",
  "config": {
    "n": 1,
    "m": 1,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog?poolCode=P-2026-11-013\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1285.9,
    "p95": 1288.4,
    "p99": 1288.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:09.877Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=1 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1224.4,
    "p95": 1234.1,
    "p99": 1234.1,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:18.044Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=2 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=2\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1233.2,
    "p95": 1240.3,
    "p99": 1240.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:26.062Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=3 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=3\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1239.9,
    "p95": 1245.3,
    "p99": 1245.3,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:34.196Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=4 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=4\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1238.1,
    "p95": 1251.6,
    "p99": 1251.6,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:42.374Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=5 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=5\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1179.1,
    "p95": 1245.4,
    "p99": 1245.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:50.473Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=6 viewport=1280 posture=i",
  "config": {
    "n": 50,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=6\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1226.6,
    "p95": 1249.7,
    "p99": 1249.7,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:34:58.560Z"
}
```

```json
{
  "schemaVersion": 1,
  "metric": "real-data-test.time-to-list /sahyog-vivran/[driveToken] page=7 viewport=1280 posture=i",
  "config": {
    "n": 30,
    "m": 330,
    "concurrency": 1,
    "iterations": 5,
    "warmup": 0,
    "cryptoAdapter": "dev-fake-kms",
    "env": "{\"profile\":{\"name\":\"lighthouse-mobile-devtools-throttling-slow-4g (emulated stand-in; NOT the canonical validation device)\",\"source\":\"Lighthouse docs/throttling.md: Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps down, 675 Kbps up) + 4x CDP CPU slowdown (checked 2026-12-19)\",\"latencyMs\":562.5,\"downloadKbps\":1474.56,\"uploadKbps\":675,\"downloadBytesPerSec\":188743.68,\"uploadBytesPerSec\":86400,\"cpuSlowdownRate\":4,\"cache\":\"cold (a new browser context per run)\",\"runsPerPage\":5,\"statistic\":\"median of the runs\",\"network\":\"Network.emulateNetworkConditions (CDP)\",\"cpu\":\"Emulation.setCPUThrottlingRate (CDP)\",\"scope\":\"browser <-> SSR hop only; SSR -> API is local and unthrottled\"},\"viewport\":{\"viewport\":{\"width\":1280,\"height\":800},\"deviceScaleFactor\":1},\"posture\":\"i\",\"page\":\"/sahyog-vivran/1fM3SGxOjbsjJFZDy6kIAg?page=7\",\"boot\":{\"depsBuilder\":\"buildTestDeps via createReviewHarness (apps/api/tests/integration/_setup.ts, memorial/_fixture.ts)\",\"nodeEnv\":\"test\",\"kms\":\"in-process fake KMS (KMS_TEST_MODE fake; buildEncryptionDeps)\",\"kmsAuditHookPresent\":false,\"auditSink\":\"CapturingAuditSink (in memory)\",\"memorialAuthorshipEnabled\":false,\"publicationClauseRows\":0,\"rateCeilings\":{\"globalRateMax\":100000,\"readRateMax\":100000,\"searchRateMax\":100000,\"writeRateMax\":100000,\"loginRateMax\":100000,\"stepUpRateMax\":100000}},\"pariwarId\":\"600c8514-ed99-4aa1-9b53-b338c7c04630\",\"manifestRunId\":\"36f4685b-48d2-4c81-8787-27eb9b28849f\",\"uncommittedSourceDiffSha256\":\"783ba78c3674d2980e9b7bfa3953f2f703830cb3a764d761bc49cf6fb942c3e0\"}",
    "dbVersion": null
  },
  "gitCommit": "f804f82e1",
  "results": {
    "p50": 1219.8,
    "p95": 1242.4,
    "p99": 1242.4,
    "count": 5
  },
  "budgetMs": 4000,
  "pass": true,
  "recordedAt": "2026-12-19T10:35:06.666Z"
}
```
