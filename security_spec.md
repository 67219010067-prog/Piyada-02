# Security Specification & Payload-First TDD — GRAPHIC LEARNING

## 1. Data Invariants
1. **Master Default Deny**: Any path not explicitly matched is denied read and write.
2. **Admin Role Integrity**: Only a verified user matching `67219010067@swdtcmail.com` (with `email_verified == true`) or a UID listed in `/admins/{uid}` has admin privileges. Users cannot self-assign `role: 'admin'` during registration or modify `role` on update.
3. **PII Isolation**: `/users/{userId}` and `/subscribers/{subscriberId}` are strictly restricted so non-admin users can never read another user's email or student code. `/subscribers` is write-create only for public visitors (QR/form signup), read/list/delete strictly admin-only.
4. **Submission Immutability After Review**: Once a submission reaches `status: 'reviewed'`, non-admin owners cannot alter its text, status, score, or feedback.
5. **Quiz Attempt Integrity**: Students can only create attempts matching their own `request.auth.uid`, with bounded score (0–100) and server timestamps (`createdAt == request.time`). Students cannot modify or delete recorded quiz attempts.
6. **Temporal Integrity**: `createdAt` and `updatedAt` fields must equal `request.time` on creation/update. `createdAt`, `uid`, and `userId` are immutable on updates.
7. **Strict Validation Blueprints**: Every write invokes its standalone `isValid[Entity]` helper with `keys().hasAll(...)`, `keys().hasOnly(...)`, type checks, string `.size()` limits, bounded array lengths, and regex ID guards (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Privilege Escalation on Create**: Student creates `/users/stu1` with `{ role: 'admin', ... }` -> DENIED.
2. **Role Mutation on Update**: Student updates `/users/stu1` changing `role` from `'student'` to `'admin'` -> DENIED.
3. **Shadow Field Injection**: Student creates `/submissions/sub1` adding ghost key `{ isVerified: true }` -> DENIED.
4. **Spoofed Admin Email**: Unverified account (`email_verified: false`) claims `email: '67219010067@swdtcmail.com'` and tries to read `/subscribers` -> DENIED.
5. **Cross-User PII Read**: Student A tries to `get` `/users/studentB` -> DENIED.
6. **Blanket List Query on Quizzes**: Student A executes unfiltered `list` on `/quizAttempts` -> DENIED (`resource.data.userId == request.auth.uid`).
7. **Fake Server Timestamp**: Student submits `/quizAttempts/q1` with client-forged `createdAt` -> DENIED.
8. **Score Manipulation on Submission**: Student creates `/submissions/sub1` with `status: 'reviewed'` and `score: 100` -> DENIED.
9. **Post-Review Tampering**: Student attempts to edit `/submissions/sub1` after admin sets `status: 'reviewed'` -> DENIED.
10. **ID Poisoning**: Attacker creates `/lessons/` with a 200-char ID containing invalid characters -> DENIED.
11. **Oversized String DoW**: Attacker submits `/subscribers/s1` with 50,000-char `fullName` -> DENIED.
12. **Public Lesson Write**: Non-admin user tries to modify `/lessons/unit-1` -> DENIED.
