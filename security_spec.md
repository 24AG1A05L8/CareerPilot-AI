# CareerOS Security Specification (Phase 0)

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read or mutated by the authenticated owner (`request.auth.uid == userId`) or a verified Admin (`isAdmin()`).
2. A user can never self-assign `role == 'admin'` on creation or escalate their `role` to `'admin'` on update; only an existing verified Admin (`jagadeeshkocheruvu@gmail.com` with `email_verified == true` or a document in `/admins/{uid}`) may assign admin privileges.
3. All user subcollections (`/roadmaps`, `/projects`, `/applications`, `/resumes`, `/learning`, `/interviews`) strictly enforce parent ownership (`request.auth.uid == userId`), immutable `userId` matching `request.auth.uid`, and `isValidId()` path validation.
4. `createdAt` is immutable and equals `request.time` on creation; `updatedAt` equals `request.time` on create and update.
5. Public portfolios at `/portfolios/{slug}` only store explicitly opted-in public fields and can only be written/deleted by the portfolio owner (`incoming().userId == request.auth.uid` / `existing().userId == request.auth.uid`) or Admin.
6. Every string and array enforces strict `.size()` bounds and `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` guards to block shadow fields and resource exhaustion.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1`: missing `request.auth`.
2. Self-assigning `role: "admin"` during `/users/{uid}` create by non-admin user.
3. Escalating `role` from `"student"` to `"admin"` on `/users/{uid}` update.
4. Cross-user read/write: `uid_A` attempting `get` or `update` on `/users/uid_B/projects/p1`.
5. Shadow field injection: adding `isVerified: true` to `/users/{uid}` or `/projects/{id}`.
6. Spoofed `userId` inside subcollection write (`incoming().userId == "other_uid"`).
7. Oversized path ID (`1500` chars or invalid symbols) in `/projects/{projectId}` create.
8. Client-spoofed `createdAt` or `updatedAt` timestamp not equal to `request.time`.
9. Unbounded array injection (`skills` or `techStack` with > 50 elements).
10. Overwriting someone else's public portfolio `/portfolios/{slug}` (`existing().userId != request.auth.uid`).
11. Modifying terminal interview session (`status == 'completed'`) by non-admin user.
12. Unverified email spoof (`request.auth.token.email == 'jagadeeshkocheruvu@gmail.com'` with `email_verified == false`).
