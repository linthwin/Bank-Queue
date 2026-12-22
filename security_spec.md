# Security Specification — Umbra Bank BQMS

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths are denied read and write.
2. **PII Isolation**: Email addresses live solely inside `/users/{userId}` and are readable only by the owning UID or verified admin. `/staffDirectory/{staffId}` stores non-PII display roster fields only.
3. **Immutable History & Audit Logs**: `/history/{recordId}` and `/auditLogs/{logId}` are append-only (`update`/`delete` denied) and require verified staff/admin ownership matching `request.auth.uid`.
4. **Bootstrapped Admin Verification**: Email-based admin checks strictly require `request.auth.token.email_verified == true`.
5. **No Self-Assigned Privileges**: Creating or updating `/users/{userId}` forbids non-admins from assigning `role: "admin"` or mutating `uid`.
6. **Terminal State Locking**: Tickets reaching `Completed` or `No-Show` cannot be updated by non-admins.
7. **Temporal Integrity & Path Hardening**: Single-document operations validate `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), and every timestamp field matches `request.time`.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/branches/YGN-01` (`PERMISSION_DENIED`)
2. Spoofed admin email with `email_verified: false` reading `/auditLogs` (`PERMISSION_DENIED`)
3. Non-owner reading `/users/{otherUid}` containing PII email (`PERMISSION_DENIED`)
4. Self-escalation creating `/users/{uid}` with `role: "admin"` (`PERMISSION_DENIED`)
5. Shadow update adding `{ isVerified: true }` to `/tickets/tk-1` (`PERMISSION_DENIED`)
6. Oversized 1MB `service` string on `/tickets/tk-1` (`PERMISSION_DENIED`)
7. Malformed ID `/tickets/bad$id%20!` (`PERMISSION_DENIED`)
8. Updating a ticket already in terminal status `Completed` as a non-admin (`PERMISSION_DENIED`)
9. Forged client `createdAt` timestamp on `/auditLogs/log-1` (`PERMISSION_DENIED`)
10. Deleting an immutable `/history/his-1` record (`PERMISSION_DENIED`)
11. Creating `/history/his-2` with spoofed `ownerId` != `request.auth.uid` (`PERMISSION_DENIED`)
12. Creating `/tickets/tk-2` directly with `status: "Completed"` from unauthenticated kiosk (`PERMISSION_DENIED`)
