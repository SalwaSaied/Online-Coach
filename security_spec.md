# Security Specification — TOQA Online Coach

## 1. Data Invariants
1. **Identity & Privilege Integrity**: Users cannot self-assign coach/admin privileges. Only the verified bootstrapped coach email (`salwasaid1988@gmail.com`) or verified UIDs in `/admins/{uid}` can manage `/admins` or create/delete arbitrary client workspaces.
2. **PII Isolation**: Client email, phone, and private body-weight metrics live strictly in `/clients/{clientId}/private/info`, readable only by the matching verified client owner or a verified coach.
3. **Master Gate Ownership**: Subcollections (`dailyLogs`, `exercises`, `meals`, `checkins`, `messages`) cannot exist without an existing parent `/clients/{clientId}` document and are accessible only to the verified client owner or verified coach.
4. **Temporal & Immutable Field Integrity**: `createdAt` must equal `request.time` on creation and cannot change on update; `updatedAt` must equal `request.time` on mutation; `ownerUid` and `coachUid` cannot be hijacked by non-coach users.
5. **Bounded Arrays & Strings**: Every string validates `.size()` bounds; `exercises.sets` array is bounded to `1..12` items and verifies element map type.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/clients/user1` with `auth == null`.
2. **Unverified Email Write**: Create `/clients/user1` with `auth.token.email_verified == false`.
3. **Self-Admin Escalation**: Non-admin user writes `/admins/attackerUid`.
4. **Ghost Field Shadow Create**: Client creates `/clients/user1` with extra field `isAdmin: true`.
5. **Identity Spoofing**: Client creates `/clients/user1` with `ownerUid: "victimUid"`.
6. **ID Poisoning**: Client writes `/clients/` with a 200-character ID or invalid characters (`../bad`).
7. **PII Cross-Read**: Client A reads `/clients/clientB/private/info`.
8. **Blanket Collection Scrape**: Client A lists `/clients` without filtering by `ownerUid == auth.uid`.
9. **Client Target Hijack**: Client A updates `programTitle` or `coachNote` on `/clients/user1` (Tier 1 Coach-only fields).
10. **Timestamp Forgery**: Client creates `/clients/user1/meals/m1` with `createdAt` set to a past timestamp instead of `request.time`.
11. **Unbounded Array / Resource Poisoning**: Coach or client writes `sets` array with 50 items or a 2,000-char `name` string on an exercise.
12. **Orphan Subcollection Write**: User creates `/clients/nonexistent/meals/m1` where parent `/clients/nonexistent` does not exist.
