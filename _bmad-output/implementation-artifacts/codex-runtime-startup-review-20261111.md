# Codex runtime startup review — 2026-11-11

The failure occurred when Docker restarted an existing container whose Codex CLI
had been updated through T3. Startup rejected the newer stable CLI against the
image build pin. The repair distinguishes runtime initialization from exact-pin
image initialization without installing or downgrading tools.

## Review

BMAD Code Review Crew, configured session mode: these are review perspectives
from one agent, not independent people or separate-agent approvals.

- **Vex (security):** Keep exact image verification. Runtime acceptance changes
  only the version check; it does not grant permissions or run an installer.
- **Grumbal (failure paths):** A failed Codex command must still fail startup.
  Initialization failure must prevent the T3 service from starting.
- **Boundary (edge cases):** Reject prereleases, malformed output and numeric
  components with leading zeroes. Compare numeric version order, not strings.
  The leading-zero case was tightened and covered before this review closed.
- **Yui (maintenance):** Keep the policy local to each independently built
  repository, and document the separate image/runtime entrypoints.
- **Dana (delivery):** Preserve current image pins and installed updates. This
  landing does not require replacing or restarting the live container.

No unresolved blocking finding remains in the reviewed change. Publication and
merge still require the exact-commit isolated build qualification, normal
repository checks, and immutable-head approval; their receipts and PR evidence
are authoritative for those later gates.

## Verification and rebuild safety

The existing capped test runner reported 20/20 runtime-startup cases passing, plus passing devcontainer-contract and T3 devcontainer suites.
Bash syntax passed. Lifecycle references resolve under the existing `/workspace`
mount and `.devcontainer` directory. Existing executable modes, user and volume
ownership rules, service ordering, credential isolation and initialization locks
remain intact. No dependency lock, image pin, mount or port changed.

The owning DOX contract and startup documentation were updated. Other parent
contracts/indexes and the security/publication workflow are unchanged because
this change introduces no new authority boundary or workflow.

## Reviewed file hashes

- `.devcontainer/post-create.sh`: `6152fc4805dfa57d19285087718f3142f675416875fb4985c3c36d18d4bf89bd`
- `.devcontainer/post-start.sh`: `6bc11c63700ff72aef02e454159e0f97b2200d658689f057e5bda8669b886185`
- `scripts/tests/test-codex-runtime-startup.sh`: `b005fb7cc0a078cde910df663f54b877adc18c9e91dbcaa814707713b2bbce1a`
- `.devcontainer/AGENTS.md`: `a5a194802e4e51485608807c5990a19ac564358a5e684e50df0a3cc285012940`
- `.devcontainer/README.md`: `af8f2e6f8cfdbe1060815644d293539209148638a7689580f3174a2690479126`
- `docs/devcontainer.md`: `a8915d19e4c73085727c8e428720d15b83e706438cf45a1414139e7d1c42f517`
