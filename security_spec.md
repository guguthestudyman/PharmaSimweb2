# PharmaSim Security Specification (Firestore Rules Phase 0)

## 1. Data Invariants
1. **Default Deny:** Every path not explicitly matched is denied for both reads and writes.
2. **Verified Identity Gate:** Every user profile write and every private subcollection (`customDrugs`, `favorites`, `studyNotes`, `simulations`) read/write requires `request.auth != null` AND `request.auth.token.email_verified == true` (satisfied either via Google Sign-In/Linking or Email Verification).
3. **Strict Ownership Isolation & Admin Metrics Gate:** A user can only read, create, update, or delete their own `/users/{userId}` document and `/users/{userId}/customDrugs/{drugId}`, `/users/{userId}/favorites/{drugId}`, `/users/{userId}/studyNotes/{drugId}`, `/users/{userId}/simulations/{simulationId}` documents (`userId == request.auth.uid` and `data.ownerId == request.auth.uid`). Only the verified admin (`gugamilani940@gmail.com` with `email_verified == true`) may `list` or `get` `/users` records to compute logged-in user counts.
4. **Master Gate Relational Sync:** Creating or updating any subcollection document under `/users/{userId}` requires the parent `/users/{userId}` document to exist.
5. **Immutable Identity & Server Timestamps:** `uid`, `ownerId`, `id`, and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Bounds:** All keys must match exact allowlists (`hasAll` + `hasOnly`), all IDs must match `^[a-zA-Z0-9_\\-]+$` with length <= 128, enums (`studyTag`, `regimenMode`, `patientProfile`, `cypModulator`, `generativeMechanism.interactionMode/targetCompartment/ligandForm/fluxDirection`) must belong to strict allowlists, hex colors must match `^#[0-9A-Fa-f]{6}$`, and all strings/numbers must satisfy blueprint boundaries.
7. **Zero-Trust List Queries:** `allow list` on every user subcollection explicitly verifies `resource.data.ownerId == request.auth.uid` and `/users` restricts `list` strictly to `isAdmin()` (never accessible to non-admin users) to prevent user enumeration/PII leakage.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Unauthenticated Read/Write:** Request with `request.auth == null` reading `/users/u1/customDrugs/d1` or `/users/u1/studyNotes/d1` -> `PERMISSION_DENIED`.
2. **Unverified Email Write:** Email/password user with `email_verified: false` attempting to create `/users/u1/favorites/d1` or `/users/u1/customDrugs/d1` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read:** User `u2` (non-admin) attempting `get` on `/users/u1` -> `PERMISSION_DENIED`.
4. **Cross-User Subcollection Read/Delete:** User `u2` attempting `get` or `delete` on `/users/u1/customDrugs/d1`, `/users/u1/studyNotes/d1`, or `/users/u1/simulations/s1` -> `PERMISSION_DENIED`.
5. **User Collection Enumeration (`list`) by Non-Admin & Unverified Admin Spoof:** Non-admin authenticated user `u1` OR spoofed request with admin email and `email_verified: false` attempting `list` on `/users` -> `PERMISSION_DENIED`.
6. **Identity Spoofing on Create:** User `u1` attempting to create `/users/u1/simulations/s1` with `ownerId: "u2"` -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection:** User `u1` creating `/users/u1/studyNotes/d1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
8. **ID Poisoning:** User `u1` attempting to create `/users/u1/favorites/invalid id with spaces` -> `PERMISSION_DENIED`.
9. **Orphaned Subcollection Write:** User `u1` creating `/users/u1/simulations/s1` before parent `/users/u1` exists -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp:** User `u1` creating `/users/u1/studyNotes/d1` with `createdAt` set to a past client date instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immutable Field Mutation on Update:** User `u1` updating `/users/u1/studyNotes/d1` to alter `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
12. **Value Poisoning / Oversized String & Invalid Enum:** User `u1` creating `/users/u1/studyNotes/d1` with a 10,000-character `content` string or invalid `studyTag: "ADMIN"`, `/users/u1/simulations/s1` with `doseFactor: 99`, or `/users/u1/customDrugs/d1` with invalid `generativeMechanism` enum/color -> `PERMISSION_DENIED`.
