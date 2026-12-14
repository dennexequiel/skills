---
description: Compare a deliverable to the request and identify failed, stale or missing checks
agent: build
---

Load the `check-that-work` skill and apply it to this request.

$ARGUMENTS

Default to review only. Leave project files and mission decisions alone. For a review of an existing mission, inspect `ace_status` with `detail=current` and `suppressContinuation=true` when available. Honor any pause or limit. Do not create, replace, resume or close a mission for a review.

If the Ace tools are unavailable, use the portable review workflow. Flag any missing mission evidence. Never claim access to saved state or controls.

If the user explicitly requests a managed delivery mission, use the installed `ace` skill for its lifecycle. For a new mission, supply `ace_start` with explicit criteria and list each mandatory check in that criterion's `requiredMethods`. Record matching `evidence.method` values with `ace_progress` only after checking actual output on the recorded source. Compare the final result with the original request before closure. For existing missions preserve the contract and compare any prose-only plan to the actual results.
