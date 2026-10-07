# Updating the pinned Hermes modules

Use a focused review branch and keep Yui's adapter separate from upstream source. Never update the pin by moving a tag or following a default branch.

1. Choose a reviewed upstream release tag and obtain its full Git object with `git rev-parse '<tag>^{commit}'`. Record the tag, peeled commit SHA, upstream release message/date, and repository URL.
2. Fetch the complete source tree at that exact commit. Inventory the import/dependency closure of only the Hermes modules marked ADAPT/ADOPT in `HERMES_PORT_PLAN`. Do not copy Hermes CLI setup, dotenv loading, provider or credential discovery, Nous Portal, Hermes-owned memory/session authority, cron, gateway, broad MCP discovery, or shell/browser/write tools into the Yui path.
3. Compare every selected source file with the previous pin. Preserve its upstream MIT copyright and license header verbatim; update `THIRD_PARTY_NOTICES.md` if license, copyright, or bundled modules change.
4. Reapply Yui-specific integration only in separate `apex-mind-native/agent/yui_*` adapter files. Keep immutable upstream files unchanged except for an explicitly documented, minimal patch with provenance.
5. Verify that primary and auxiliary model requests can only reach the local Yui endpoint, and that Hermes cannot load its own credentials, memory, scheduler, or execution tools. Test unreachable llama.cpp behavior and tool-call compatibility.
6. Run Apex's existing checks and the pinned Hermes upstream tests through the repository's approved CI path. Do not skip failing checks, network-dependent tests, or GPU tests silently; document each skipped case and its concrete requirement.
7. Open one focused `ellis/*` draft PR targeting `fix/owned-stack-production`, including exact files, old/new pin, tests, Done when, risk, and rollback (`git revert <sha>`). Require green `Verify Apex`. Do not merge or mark ready.

For the current adapter slice, run the stdlib contract test with `python -m unittest discover -s apex-mind-native/tests -p test_yui_hermes_adapter.py`. The upstream `scripts/run_tests.sh` pytest suite remains a separate gate; it requires the complete pinned checkout and pytest development environment, neither of which is present here.

Current immutable upstream reference: `NousResearch/hermes-agent@f97608f178d1ffeca59860195ab7da295f7c8e5f` (tag `v2026.9.24`).
