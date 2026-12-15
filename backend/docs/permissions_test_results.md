# Permission test results

Live app, 2026-12-11. 16 of 18 passed.
Run with `node scripts/permissionCheck.js`: JavaScript key and demo user sessions only, no master key.

| Area | Check | Result | Server said |
|---|---|---|---|
| Signed out | signed out cannot read Trip | PASS | refused (101: Permission denied, user needs to be authenticated.) |
| Signed out | signed out cannot read Expense | PASS | refused (101: Permission denied, user needs to be authenticated.) |
| Signed out | signed out cannot read Notification | PASS | refused (101: Permission denied, user needs to be authenticated.) |
| Signed out | signed out cannot read AppSetting | PASS | refused (119: Permission denied for action find on class AppSetting.) |
| Signed out | signed out cannot read ApiCallLog | PASS | refused (119: Permission denied for action find on class ApiCallLog.) |
| Other user | a non-member cannot read another user's trip directly | PASS | refused (101: Object not found.) |
| Other user | a non-member cannot read it through getTrip | PASS | refused (101: NOT_FOUND: Trip not found) |
| Other user | an admin who is not a member cannot read it directly | PASS | refused (101: Object not found.) |
| Other user | it does not show up in their queries | PASS | 0 rows |
| Viewer | viewer can read the trip | PASS | read |
| Viewer | viewer cannot add a packing item | PASS | refused (119: FORBIDDEN: This needs editor access; you are a viewer) |
| Viewer | viewer cannot add an expense | PASS | refused (119: FORBIDDEN: This needs editor access; you are a viewer) |
| Viewer | viewer cannot edit the trip | PASS | refused (119: FORBIDDEN: This needs editor access; you are a viewer) |
| Viewer | viewer cannot write the Trip row directly | PASS | refused (119: Permission denied for action update on class Trip.) |
| Non-admin | non-admin cannot call adminGetDashboard | PASS | refused (119: FORBIDDEN: Admin only) |
| Non-admin | non-admin cannot call adminUpdateSettings | PASS | refused (119: FORBIDDEN: Admin only) |
| Class creation | signed in client cannot create a class | FAIL | was allowed |
| Class creation | signed out client cannot create a class | FAIL | was allowed |
