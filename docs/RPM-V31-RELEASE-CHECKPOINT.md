# RPM v3.1 — release checkpoint

Date: 2026-09-16 UTC
Source commit: `a2bec496c8e06b08bcae699eab1e415b86e17ec3`
Branch: `character/rpm-v31-arm-layering`
Public Lab: https://mapa.restaurantesenpuertomorelos.com/character-lab.html?asset=rpm&presentation=dishwasher-v1

## Demonstrated state
- Published six explicit Lab/asset files after production preimage checks and backup.
- Cap follows measured head profile; hair is hidden under cap and restored on role change. Blueprint v3 correctly uses measured hair shells.
- Unified head skin material; original seven-bone/32-clip carrier preserved.
- Sleeve/arm and arm/hand seam smokes pass. Apron clearance passes; dishwasher bib and skirt form one continuous outer shell with belt outside.
- Public Lab: 12 role/animation combinations, four cap views, Cast x4, Game View FOV 47 and reference-fit gates pass; zero JS, HTTP or request errors.
- Browser geometry smoke: 864 head/cap samples have positive clearance; minimum 0.002252 scene units.
- All six public response hashes match release bytes. Gameplay entrypoint, HTML/CSS, character runtime/contracts/system and presets hashes unchanged.
- RPM activation remains blocked in Lab and `runtimeReady:false`.

## Existing map warning
The main map's strict browser smokes are not globally green: blob workers fail `importScripts`. Controlled runs serving the backed-up pre-release asset pipeline reproduce the same error category. Primitive and Kenney character modes and body/halo/status/locator contracts pass in candidate and baseline; no request failures. This warning was not fixed or silently filtered.

## Evidence and rollback material
Backup and complete JSON/PNG evidence: /home/seisxfbz/apps/rpmx-game-backups/20260916-001234-rpm-v31-lab
`release.json` records source commit, before/after hashes, files absent before deployment, protected hashes, public Lab QA and candidate/baseline runtime results. Restore only the recorded preimages for rollback; verify current after-hashes before restoring to avoid overwriting subsequent work.

## Next bounded task
Separate certification for RPM in the restaurant runtime, including animation/hand-held prop alignment, gameplay contracts and performance. Do not enable RPM globally from this checkpoint. Reference-fit PASS denotes the existing tolerance gate, not exact 1:1 art equivalence.
