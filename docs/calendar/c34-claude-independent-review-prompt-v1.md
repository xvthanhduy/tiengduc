# C34 — Claude Independent Review Prompt

Independently review the exact C34 contract, D03 test plan and decision record on `xvthanhduy/tiengduc`, branch `feature/sierra-calendar-cloud-v1`. First verify branch, commit ancestry and exact blob IDs for all three files; stop BLOCKED on provenance mismatch.

Review whole-contract consistency and implementability; C33 findings C33-01…C33-17; mandatory omission of unchanged timestamp fields and microsecond preservation; durable import manifest/restart safety; INSERT-only catalog validation; byte-exact immutability, trigger order and distinct error; per-environment fallback; unsupported-zone row isolation; UTC-Z wire format; authority distinction between D-OWNER-03 and D-TECH-04…06; Gate A/Gate B sequencing; and test plan locations, browser matrix, proposed version policy, evidence format and TZ-01…TZ-17/IM-01…IM-12.

Read-only only. No edits/commits, SQL, Supabase, DB, app code, Adapter, Production, PR, merge, deployment or Codex. Do not claim runtime/browser/database PASS. Distinguish static review from execution evidence. The browser version policy remains proposed pending Founder approval.

Report provenance; verdict PASS/PASS WITH CONDITIONS/FAIL/BLOCKED; findings with severity/section/evidence/impact/correction; disposition of C33-01…17; remaining owner decisions; test-plan gaps; explicit non-actions; and which conditions block Gate A vs Gate B.
