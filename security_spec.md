# CricSphere Firestore Security Spec

## 1. Data Invariants
1. Every document under `/users/{userId}`, `/users/{userId}/matches/{matchId}`, and `/users/{userId}/boards/{recordId}` strictly belongs to `userId` (`ownerId == request.auth.uid`).
2. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
3. User profiles contain PII (`email`) and are strictly readable and writable only by the verified owner or an app admin (`admins/{uid}` or verified `imranfahad200@gmail.com`).
4. All document IDs (`userId`, `matchId`, `recordId`) match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
5. No client may inject shadow fields (`hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
6. `/publicMatches/{matchId}` is readable only when `visibility == 'public'` and writable only by the owning user.

## 2. Dirty Dozen Negative Test Payloads
1. Unauthenticated read of `/users/u1` -> DENIED
2. Cross-user read of `/users/u1/matches/m1` by `u2` -> DENIED
3. Spoofed `ownerId: 'u1'` on create by `u2` -> DENIED
4. Shadow field `isAdmin: true` on `/users/u1` create -> DENIED
5. Unverified email spoof of `imranfahad200@gmail.com` (`email_verified: false`) -> DENIED
6. Oversized document ID (`> 128` chars or special chars) -> DENIED
7. Client-forged `createdAt` timestamp != `request.time` -> DENIED
8. Mutating `ownerId` on update -> DENIED
9. Mutating `createdAt` on update -> DENIED
10. Blank/invalid `status` enum on `/users/u1/matches/m1` -> DENIED
11. Unbounded `title` (`> 200` chars) on match create -> DENIED
12. Cross-user update of `/publicMatches/m1` -> DENIED
