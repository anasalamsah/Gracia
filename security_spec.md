# GRACIA Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Verified Allowlist Access Gate**: Only authenticated callers with `request.auth.token.email_verified == true` and email matching `alamsah.anas@gmail.com` are permitted to access any collection or backend API route. Unlisted or unverified accounts receive permission denial (`Akses Ditolak. Hubungi Administrator.`).
2. **Owner-Only Workspace Isolation**: Every document under `/users/{userId}` (account, private PII profile, preferences, meetings, and actionItems) is strictly readable and writable only by the verified allowlisted owner (`request.auth.uid == userId && isAllowedEmail()`). No blanket `isSignedIn()` reads or cross-user reads exist.
2. **PII Separation**: User email PII lives exclusively in `/users/{userId}/private/profile` with `allow list: if false` and `allow get: if isOwner(userId)`.
3. **Referential & Batch Integrity**: Every `/users/{userId}/actionItems/{taskId}` document must reference an existing or batch-created `/users/{userId}/meetings/{meetingId}` document (`existsAfter`) and cannot exist orphaned.
4. **Immutable Ownership & Temporal Integrity**: `id`, `ownerId`, `meetingId` (on tasks), and `createdAt` are immutable after creation; `createdAt` and `updatedAt` are strictly validated against `request.time`.
5. **Bounded Payloads & Strict Schemas**: Every entity enforces exact `keys().hasAll(...) && keys().hasOnly(...)` on creation, action-scoped `affectedKeys().hasOnly(...)` on updates, regex-guarded document IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and explicit `.size()` bounds on every string and array.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Meeting Read/Write**: Read or write `/users/u1/meetings/mtg-1` with `request.auth == null`.
2. **Unverified Email Write**: Create `/users/u1/meetings/mtg-1` with `email_verified: false`.
3. **Cross-User Access (IDOR)**: User `u2` attempts `get`, `list`, `create`, `update`, or `delete` on `/users/u1/...`.
4. **Blanket User Listing**: Signed-in user attempts `list` on `/users` or `/users/u1/private`.
5. **Shadow Ghost Field Injection**: Create `meetings/mtg-1` containing valid fields plus unexpected ghost key `isAdmin: true`.
6. **Owner Spoofing**: User `u1` creates `/users/u1/meetings/mtg-1` with `ownerId: "u2"`.
7. **ID Poisoning**: Create meeting with document ID exceeding 128 chars or containing invalid characters (`../bad$id`).
8. **Orphaned ActionItem Create**: Create `/users/u1/actionItems/task-1` referencing non-existent `meetingId: "mtg-missing"`.
9. **Client Timestamp Forgery**: Create or update a document with a forged client timestamp instead of `request.time`.
10. **Immutable Field Tampering**: Update `/users/u1/actionItems/task-1` attempting to mutate `meetingId`, `ownerId`, or `createdAt`.
11. **Value/Type Poisoning on Update**: Update `actionItems/task-1` with invalid `status: "Hacked"` or `task` > 1000 characters.
12. **Array / Payload Exhaustion**: Create a meeting with `rawSource.size() > 150000` or `analysis.actionItems.size() > 100`.
