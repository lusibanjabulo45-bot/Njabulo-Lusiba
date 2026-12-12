# Security Specification & Payload-First TDD — AYBULLO Social System

## 1. Data Invariants
1. **No PII Exposure**: Email addresses live exclusively in `/usersPrivate/{uid}` where `read` and `write` are restricted to `request.auth.uid == uid`. Public `/profiles/{profileId}` documents never contain `email` or `phone`.
2. **Bio Character Cap**: `bio` on `/profiles/{profileId}` and `text` on `/songs/{songId}/comments/{commentId}` are strictly bounded to `<= 256` characters.
3. **Owner & Verified Badge Integrity**:
   - New fan profiles MUST initialize with `isOwner == false`, `followersCount == 0`, `followingCount == 0`, `monthlyListeners == 0`, `totalPlays == 0`, `songsCount == 0`.
   - Only a verified owner (`request.auth.token.email == 'lusibanjabulo45@gmail.com' && request.auth.token.email_verified == true`) may hold or initialize `isOwner == true` or owner baseline counts (`908000` / `1000000`).
   - Users cannot arbitrarily inflate their own `followersCount`, `followingCount`, or `isOwner`.
4. **Atomic Follow Integrity (`existsAfter` / `getAfter`)**:
   - Creating `/profiles/{targetId}/followers/{followerId}` requires `followerId == myProfileId()`, forbids self-follow, and requires `/profiles/{myProfileId()}/following/{targetId}` to exist in the same batch (`existsAfter`) and `followersCount` on `/profiles/{targetId}` to increment by `+1`.
   - Deleting a follow edge requires the matching inverse edge to not exist after the batch (`!existsAfter`) and `followersCount` / `followingCount` to decrement by `-1`.
5. **Authentication Gate on Follow, Like, and Comment**:
   - Unauthenticated users can read public profiles, song stats, and comments (so they can browse and listen freely), but cannot create/update/delete follows, likes, comments, or profiles.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.
7. **Path Variable Hardening**: Every single-doc `get`, `create`, `update`, `delete` enforces `isValidId()` (`^[a-zA-Z0-9_-]{1,128}$`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Shadow Field Injection on Profile Create**: Fan creates `/profiles/{uid}` with `isOwner: true` or `isVerified: true` -> **REJECTED** (`isOwner == false` and `hasOnly(...)`).
2. **Stat Forgery on Profile Create**: Fan creates `/profiles/{uid}` with `followersCount: 1500` to auto-unlock Blue Electric Meta Badge -> **REJECTED** (`followersCount == 0`).
3. **Bio Overflow (> 256 chars)**: Fan updates `bio` with 257+ characters -> **REJECTED** (`bio.size() <= 256`).
4. **Self-Modification of Follower Count**: Fan updates their own `/profiles/{uid}` `followersCount` from `0` to `1000` -> **REJECTED** (`affectedKeys().hasOnly(['displayName', 'username', 'bio', 'photoUrl', 'updatedAt'])`).
5. **Cross-User Profile Edit**: User A attempts to edit User B's `displayName` or `bio` -> **REJECTED** (`request.auth.uid == profileId`).
6. **Unverified Admin Email Spoof**: Attacker signs up with unverified email matching owner email (`email_verified == false`) and tries owner action -> **REJECTED** (`request.auth.token.email_verified == true`).
7. **PII Leak Attempt**: User A calls `get` on `/usersPrivate/{userB_uid}` -> **REJECTED** (`request.auth.uid == uid`).
8. **Orphan Follow Without Inverse Edge**: Attacker writes `/profiles/aybullo-owner/followers/{uid}` without atomic `/profiles/{uid}/following/aybullo-owner` -> **REJECTED** (`existsAfter(...)`).
9. **Self-Follow Attack**: User tries to follow their own `profileId` -> **REJECTED** (`profileId != myProfileId()`).
10. **Comment Impersonation**: User A creates `/songs/{songId}/comments/{c}` with `authorUid: userB` -> **REJECTED** (`authorUid == request.auth.uid`).
11. **Client Timestamp Forgery**: User submits `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> **REJECTED** (`createdAt == request.time`).
12. **ID Poisoning**: Attacker writes document at `/profiles/../../../../etc/passwd` or 1.5KB ID -> **REJECTED** (`isValidId()`).
