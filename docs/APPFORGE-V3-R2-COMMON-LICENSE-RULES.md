# AppForge V3 D1 R2 — Common License & Expiry Rules

This file is the license/expiry appendix. The full mandatory architecture, security, Cloud, D1 migrations, R2 storage, UX, QA, and delivery standard is documented in [APPFORGE-V3-D1-R2-COMMON-STANDARD.md](APPFORGE-V3-D1-R2-COMMON-STANDARD.md).

## Standard entitlement policy
1. Central license/trial activation and initial 72-hour trial creation require online validation.
2. Offline cannot create, extend, or renew entitlement. Offline proof must be signed and checked for signature, app/product, installation/device binding, rights, and expiration.
3. After expiry or no valid activation: preserve local data in read-only mode. Consultation, search, copy, and local backup/export remain allowed when supported. Create/edit/import and premium writes are blocked. Cloud is suspended.
4. Local deletion requires explicit confirmation and app-specific recovery policy.
5. Cloud entitlements, quotas, and limits are assigned and validated by Worker/server. Never infer unlimited Cloud from Lifetime or promise identical quotas.
6. Cloud data must follow the approved encryption model. Remote delete removes only remote data, preserves local data, and prevents immediate automatic re-upload unless the user resumes sync.
7. Status and expiry are visible; enforcement occurs in business handlers and backend, not merely by hiding UI.
8. User guide and license matrix must explain Trial 72 h, Monthly, Annual, Lifetime, Unactivated, and Expired rights, duration, writing, Cloud and limits.

## License matrix
- Trial: 72 h from central activation; configured trial features and Cloud quota.
- Monthly: paid period; feature/Cloud rights according to server entitlement.
- Annual: 12 months; server-defined rights and quota.
- Lifetime: no license expiry; Cloud still follows separate quota/entitlement policy, not presumed unlimited.
- Expired: read-only local; view/search/copy/backup/export permitted; writes/import/Cloud suspended.
- Unactivated: no trial/premium write entitlement; existing local data remains readable; write access requires central validation.

## App checklist
- [ ] Central online activation and trial creation
- [ ] Signed offline proof validation and expiry
- [ ] Read-only state visible
- [ ] Create/edit/import blocked in UI and business logic
- [ ] Deletion confirmed with recovery policy
- [ ] Local backup/export retained
- [ ] Cloud rights/quota validated server-side
- [ ] Cloud crypto, status/last sync, restore/pause/resume/delete
- [ ] Prevent unintended re-upload after remote delete
- [ ] User guide/license matrix
- [ ] CI tests active, expired, unactivated, offline, restore/delete/export
