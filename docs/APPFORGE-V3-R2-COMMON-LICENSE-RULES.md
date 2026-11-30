# AppForge V3 R2 — Common commercial entitlement and expired-license rules

## Standard policy
1. License/trial activation is centralized. First activation/trial creation requires an online check with the AppForge service.
2. A locally stored signed entitlement may support offline operation only while its signed validity remains valid and its product/installation claims are verified.
3. Never treat offline connectivity as granting or extending trial/licence entitlement.
4. On entitlement expiration, preserve access to the user's own local data in read-only mode.
5. Read-only mode: view, search, copy, and local backup/export permitted. Creation, modification, import and paid feature writes blocked. Deletion remains permitted only with explicit confirmation and clear warning (and can be app-specific if data recovery implications differ).
6. Cloud features require active entitlement and use server-assigned limits; do not hardcode or promise identical quotas across license types.
7. Cloud backup/snapshot must be encrypted; deletion removes remote data only and must not delete local data. After remote delete, prevent unintended immediate re-upload unless the user explicitly resumes sync.
8. UI must show license status/expiry and visible read-only state; don't rely only on hiding controls. Enforce permissions in business logic/handlers and validate on sensitive operations.
9. User guide and license matrix must explain Trial 72h, monthly, annual, lifetime, unactivated, expired; accurately describe feature rights and Cloud quota variability.
10. Data export/local backup is a user-safety feature and remains available in expired/read-only state where technically supported.

## License matrix template
- Trial: 72 hours from server activation; online initial activation; all trial-enabled app functions and Cloud rights within configured trial quota.
- Monthly: active paid period; app premium writes/functions and Cloud rights according to Worker entitlement and quota.
- Annual: 12-month paid period; same feature category as monthly, rights/quota set by entitlement.
- Lifetime: no license expiration; Cloud remains governed by product/Worker quota and any separate policy (never infer unlimited Cloud).
- Expired: local vault read-only; consultation/search/copy and local backup/export allowed; create/edit/import and Cloud suspended.
- Unactivated: no trial/premium write entitlement; local existing data remains readable; write operations require central activation/license verification.

## Implementation checklist per app
- [ ] Server trial/license check on first activation
- [ ] Offline proof validation (signature, product, installation binding, expiry)
- [ ] Read-only state visible after expiry/unactivated
- [ ] Create/edit/import blocked at UI and business-layer handler
- [ ] Delete behavior explicit and confirmed
- [ ] Local export/backup remains available
- [ ] Cloud API rights/quotas enforced server-side
- [ ] Cloud encrypted, read-status metadata available, restore/delete controls
- [ ] Prevent auto-recreation after remote snapshot deletion
- [ ] User guide/license matrix included
- [ ] CI tests for expired, unactivated, active, offline, delete, restore and export scenarios
