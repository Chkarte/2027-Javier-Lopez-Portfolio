# Security Specification — Javier López Portfolio CMS

## 1. Data Invariants
1. **Admin-Only Mutations**: Only an authenticated user with `email_verified == true` who is either the bootstrapped owner (`chk.003@gmail.com`) or listed in `/admins/{uid}` may create, update, or delete `/site/main`, `/projects/{projectId}`, or `/media/{mediaId}`.
2. **Draft Privacy (Query Enforcer)**: Unauthenticated visitors and non-admin users may only read `/projects/{projectId}` documents where `resource.data.visible == true`. Unpublished drafts (`visible == false`) are strictly restricted to admins on both `get` and `list`.
3. **Immutable Audit & Identity Fields**: `ownerId` and `createdAt` on `/projects/{projectId}` and `createdAt` on `/site/main` cannot be modified after creation. All `createdAt` / `updatedAt` fields must equal `request.time`.
4. **No Self-Assigned Privileges**: `/admins/{adminUid}` can only be read by admins and created/deleted by the verified bootstrapped owner. No non-admin can write to `/admins` or inject RBAC fields into any collection.
5. **Volumetric & Structural Guards**: Every string, array, and document ID is strictly bounded (`isValidId`, `maxLength`, `pattern`, `keys().hasOnly(...)`, and `affectedKeys().hasOnly(...)`).
6. **Immutable Media Assets**: `/media/{mediaId}` only accepts validated `data:image/(jpeg|png|webp);base64,...` strings up to 400,000 bytes, cannot be updated in place, and cannot be listed by non-admins.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Project Creation**: Anonymous client calls `setDoc(/projects/hack-1, validProjectPayload)`.
2. **Non-Admin Authenticated Project Creation**: Signed-in verified user (`attacker@example.com`) tries to create `/projects/hack-2`.
3. **Email Spoofing (Unverified Admin Email)**: Token has `email: "chk.003@gmail.com"` with `email_verified: false` attempting to update `/site/main`.
4. **Self-Assigned Admin Escalation**: Non-admin user tries to create `/admins/<ownUid>` with `{ email: "attacker@example.com", role: "admin", createdAt: serverTimestamp() }`.
5. **Hidden Draft Scraping via List Query**: Anonymous visitor runs `getDocs(collection(db, "projects"))` without `where("visible", "==", true)`.
6. **Hidden Draft Direct Get**: Anonymous visitor runs `getDoc(doc(db, "projects", "draft-project"))` where `visible == false`.
7. **Shadow Field Injection on Create**: Admin attempts to create `/projects/p1` with an extra ghost field `{ isFeaturedSuperAdmin: true }`.
8. **Shadow Field Injection on Update**: Admin attempts to update `/site/main` adding an undocumented field `{ customHtml: "<script>alert(1)</script>" }`.
9. **Immutable Field Tampering**: Admin attempts to update `/projects/p1` changing `ownerId` or backdating `createdAt`.
10. **Client Timestamp Forgery**: Admin attempts to create `/projects/p2` with a manually forged `createdAt` timestamp instead of `serverTimestamp()`.
11. **Path ID Poisoning**: Admin attempts to create `/projects/` with an ID containing invalid characters or exceeding 128 chars (`"../../../etc/passwd"` or 200-char ID).
12. **Value Poisoning & Oversized Payload**: Admin attempts to update `/projects/p1` with `coverImage: "javascript:alert(1)"` or `images` array with 30 items or `media` payload using `image/svg+xml`.
