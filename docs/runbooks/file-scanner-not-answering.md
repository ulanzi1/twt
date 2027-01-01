# Runbook: the file scanner does not answer

> **Status:** draft
> **Owner role:** engineering on-call
> **Last material edit:** 2027-01-01 (Story 7.23)
> **Architectural authority:** architecture.md §3.6 · ADR-0034, addendum of Story 7.23 · Decision `2027-01-01-777`

Every file that a member, a family or staff sends is checked by ClamAV before it is stored. While ClamAV does not answer, **nothing is stored, on any of the 13 uploads**, and the
person is asked to try again. Nobody can send a death certificate, a sign-up photo or a bank statement. Signing in and everything without a file goes on.

## 1. Prerequisites

- Access to the production machine or to the application's page in Dokploy, and to the api's log.
- ⛔ There is no switch that lets files pass unchecked, and none may be made for this (`2027-01-01-777` DL3).

**How it shows.** In the api's log:

| Line | What it means |
|---|---|
| `[upload] the file scanner does not answer` | It is down, or cannot be reached: step 1 |
| `[upload] the safety scan did not finish a file` | It answers, but not about this file. One or two: nothing to do. Many: it is overloaded, step 3 |
| `boot: FILE_SCANNER_ADDRESS is NOT set in production` | The api was deployed without the address. It is written out in `infra/dokploy/compose.yaml`: deploy that file |
| `[file-scanner] the scanner's signatures are … days old` (or their age cannot be read) | Uploads go on, but newer harm is not known: step 4 |
| `[upload] the safety scan refused a file` | Not a fault. `signature` is ClamAV's own name for what it found |

The audit log has one line for every file that was not taken; its `resource_locator` ends with the reason: `down`, `unfinished`, or `harmful`, `macros`, `not_checkable`.

## 2. Step-by-step procedure

1. **Is it running?** `docker ps` shows the container `…clamav…` as *healthy*. Not there, or restarting: read its log.
   - *Killed* (exit code 137): it needed more than its 3 GB (`mem_limit`). Look at the machine's memory before giving it more.
   - Otherwise start it again in Dokploy. It is ready about 20 s later. The api need not be started again: after a pause of at most 30 s it asks by itself.
2. **Running, but the api cannot reach it.** Both must be on the network `scanner` (`docker network inspect`). If one is missing, deploy `compose.yaml` again.
   ⛔ Do not publish its port and do not put it on another network: it has no password.
3. **Overloaded.** It checks ten files at once and the rest wait. Look at the machine's processor. One person who sends many slow files can be seen in the audit log.
4. **Old signatures.** It fetches new ones four times a day, over the internet.
   - Its log has lines of `freshclam`. *Can't connect*: does the machine let it out?
   - *Blocked* (error 429, or a "cool-down"): ClamAV's server was asked too often. It ends by itself, mostly after a day. ⛔ Do not start the container again and again: that asks anew each time.
   - *Out of date* although it can connect: this version no longer gets signatures. A newer version goes into `compose.yaml`, by a change that CI checks (`image (api)`).

## 3. Rollback procedure

A new version of ClamAV that does not work: put the version before it into `compose.yaml` by its full number (such as `clamav/clamav:1.5.5`), and deploy. Its signatures lie in the volume
`clamav-signatures` and are kept. ⛔ Not 1.4: it cannot refuse the order to shut down.

## 4. Verification checks

- `docker ps` shows it *healthy*.
- A small PDF can be sent, for example in the app's helpdesk form, and the api's log has no new line of the table above.
- ⛔ Do not send a real virus. The harmless test text (EICAR) is refused; CI sends it on every change (`scripts/image-check/inside/probe-scanner.mts`).

## 5. Contact escalation list

- **Primary:** engineering on-call (`docs/knowledge-transfer/on-call-playbook.md`)
- **Secondary:** the backup engineer
- **Down for more than an hour:** tell the helpline, so that it can tell families to send their files later

---

## Changelog

- 2027-01-01 — first draft (Story 7.23).
