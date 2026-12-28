// Per-Pariwar DRIVE TARGET module barrel: who may SEE a drive's target (Story 11b.13; Story 11b.18).
//
// The admin surface that makes `2026-09-04-190` cl.7(c) OPERABLE without database access: a **Super Admin** decides whether members,
// and whether the public, may see a drive's target. ⛔ Nobody sets the target: the system calculates it (`2026-09-07-204` cl.2).
//
// ⭐ WHAT THE SWITCHES CONTROL IS LIVE. The members' switch shows the target in the app, on the drive list and on each drive's page.
// The public switch shows it on the website's drive list. Only while a drive is collecting. Both are off until somebody turns them on.
//
// Wired into server.ts next to registerNomineeBankMaskingModule (its nearest sibling: a per-Pariwar,
// governed, rationale-bearing presentation control).

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerDriveTargetRoutes } from './routes.js';

export function registerDriveTargetModule(app: FastifyInstance, deps: AppDeps): void {
  registerDriveTargetRoutes(app, deps);
}
