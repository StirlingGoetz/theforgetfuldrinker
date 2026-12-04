ARG NODE_VERSION=24.18.0
ARG NODE_IMAGE_DIGEST=sha256:6f7b03f7c2c8e2e784dcf9295400527b9b1270fd37b7e9a7285cf83b6951452d
ARG UV_VERSION=0.11.31
ARG UV_IMAGE_DIGEST=sha256:ecd4de2f060c64bea0ff8ecb182ddf46ba3fcccdc8a60cfdbaf20d1a047d7437
ARG PYTHON_VERSION=3.14.6
ARG PYTHON_IMAGE_DIGEST=sha256:86f975aca15cf04a40b399eebede9aea7c82eae084d1f1a0a6ef6bcaae871a30

FROM ghcr.io/astral-sh/uv:${UV_VERSION}@${UV_IMAGE_DIGEST} AS uv

FROM python:${PYTHON_VERSION}-slim-bookworm@${PYTHON_IMAGE_DIGEST} AS python
# Avoid replacing the Node base image's entrypoint when /usr/local is merged.
RUN rm -f /usr/local/bin/docker-entrypoint.sh

FROM node:${NODE_VERSION}-bookworm-slim@${NODE_IMAGE_DIGEST}

ARG NODE_VERSION
ARG DEBIAN_SNAPSHOT=20260920T000000Z
ARG COREPACK_VERSION=0.35.0
ARG PNPM_VERSION=11.28.2
ARG PNPM_SHA512=755ce2fe3c05bfd7bb412b42aff3c5c55cd38c529c6eca810475497ae36746c571e4b6e1814e6e7e4b97d7ee864b8a0e44673c3b297a50e0ac28771c5ce15d27
ARG UV_VERSION
ARG PYTHON_VERSION
ARG BMAD_LOOP_VERSION=0.9.0
ARG BMAD_LOOP_COMMIT=72551742617b4e1c9cb72d2038dc67ce973f7eea
ARG GITLEAKS_VERSION=8.30.1
ARG GITLEAKS_AMD64_SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
ARG GITLEAKS_ARM64_SHA256=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080
ARG CODEX_VERSION=0.171.0
ARG OPENCODE_VERSION=2.3.2
ARG T3_VERSION=0.1.11
ARG OPENCODE_AMD64_SHA512=13db7151ce1f36dbee110522131f38878fdb77f2c965c007748bb4c9f6513fc28354fefd5a1ce111dec14dc909532bd651ce7c64ffe8fa77e07274d09ef7c983
ARG OPENCODE_ARM64_SHA512=b78e19b96e4229a5a2452a78816503bab31fe1e7725f0fd2994b72d69462f36ef375ad13d916ad2968f82e73147b03422f4e4238b0753e983c45689cb3084569
ARG GH_VERSION=2.96.0
ARG GH_AMD64_SHA256=83d5c2ccad5498f58bf6368acb1ab32588cf43ab3a4b1c301bf36328b1c8bd60
ARG GH_ARM64_SHA256=06f86ec7103d41993b76cd78072f43595c34aaa56506d971d9860e67140bf909
ARG PLATFORM_TOOLS_VERSION=37.0.1
ARG PLATFORM_TOOLS_SHA256=d230f13842f60f782a8645f9c813f8f845bf36089ea7289f28c48f17979313f1

ENV DEBIAN_FRONTEND=noninteractive \
    COREPACK_DEFAULT_TO_LATEST=0 \
    COREPACK_ENABLE_AUTO_PIN=0 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    COREPACK_ENABLE_STRICT=1 \
    COREPACK_HOME=/opt/corepack \
    PNPM_HOME=/home/node/.local/share/pnpm

ENV PATH="${PNPM_HOME}/bin:${PNPM_HOME}:${PATH}"

SHELL ["/bin/bash", "-o", "pipefail", "-c"]

# A dated Debian snapshot makes OS packages reproducible across rebuilds.
RUN printf '%s\n' \
      "deb [check-valid-until=no] http://snapshot.debian.org/archive/debian/${DEBIAN_SNAPSHOT} bookworm main" \
      "deb [check-valid-until=no] http://snapshot.debian.org/archive/debian/${DEBIAN_SNAPSHOT} bookworm-updates main" \
      "deb [check-valid-until=no] http://snapshot.debian.org/archive/debian-security/${DEBIAN_SNAPSHOT} bookworm-security main" \
      > /etc/apt/sources.list \
    && rm -f /etc/apt/sources.list.d/debian.sources \
    && apt-get -o Acquire::Check-Valid-Until=false update \
    && apt-get install -y --no-install-recommends \
      bubblewrap \
      ca-certificates \
      curl \
      g++ \
      git \
      iputils-ping \
      make \
      jq \
      libbluetooth3 \
      libbz2-1.0 \
      libdb5.3 \
      libffi8 \
      libgdbm-compat4 \
      libgdbm6 \
      liblzma5 \
      libncursesw6 \
      libreadline8 \
      libsqlite3-0 \
      libssl3 \
      libuuid1 \
      libzstd1 \
      openssh-client \
      procps \
      ripgrep \
      sudo \
      tmux \
      unzip \
      util-linux \
      zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Supply Python for BMAD Loop without importing the Python image's moving
# Debian package graph into the final image.
COPY --from=python /usr/local/ /usr/local/
RUN for python_command in python python3 python3.14; do \
      command_path="$(command -v "${python_command}")"; \
      test -n "${command_path}"; \
      test "$("${command_path}" --version 2>&1)" = "Python ${PYTHON_VERSION}"; \
    done \
    && python3.14 -c \
      'import bz2, compression.zstd, ctypes, curses, dbm.gnu, dbm.ndbm, lzma, readline, socket, sqlite3, ssl, uuid, zlib'

RUN architecture="$(dpkg --print-architecture)" \
    && case "${architecture}" in \
      amd64) gh_architecture="amd64"; gh_sha256="${GH_AMD64_SHA256}" ;; \
      arm64) gh_architecture="arm64"; gh_sha256="${GH_ARM64_SHA256}" ;; \
      *) printf 'Unsupported architecture for GitHub CLI: %s\n' "${architecture}" >&2; exit 1 ;; \
    esac \
    && curl -fsSLo /tmp/gh.tar.gz \
      "https://github.com/cli/cli/releases/download/v${GH_VERSION}/gh_${GH_VERSION}_linux_${gh_architecture}.tar.gz" \
    && printf '%s  %s\n' "${gh_sha256}" /tmp/gh.tar.gz | sha256sum --check --strict - \
    && tar -xzf /tmp/gh.tar.gz \
      --strip-components=2 \
      --directory=/usr/local/bin \
      "gh_${GH_VERSION}_linux_${gh_architecture}/bin/gh" \
    && rm /tmp/gh.tar.gz \
    && gh --version | head -n 1 | grep -F "gh version ${GH_VERSION}"

RUN architecture="$(dpkg --print-architecture)" \
    && case "${architecture}" in \
      amd64) gitleaks_architecture="x64"; gitleaks_sha256="${GITLEAKS_AMD64_SHA256}" ;; \
      arm64) gitleaks_architecture="arm64"; gitleaks_sha256="${GITLEAKS_ARM64_SHA256}" ;; \
      *) printf 'Unsupported architecture for Gitleaks: %s\n' "${architecture}" >&2; exit 1 ;; \
    esac \
    && curl -fsSLo /tmp/gitleaks.tar.gz \
      "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_${gitleaks_architecture}.tar.gz" \
    && printf '%s  %s\n' "${gitleaks_sha256}" /tmp/gitleaks.tar.gz | sha256sum --check --strict - \
    && tar -xzf /tmp/gitleaks.tar.gz --directory=/usr/local/bin gitleaks \
    && rm /tmp/gitleaks.tar.gz \
    && test "$(gitleaks version)" = "${GITLEAKS_VERSION}"

# Android platform-tools client (adb/fastboot only — no SDK, no emulator; the
# emulator lives host-side via Android Studio and is reached adb-over-TCP).
# linux x86_64 archive only; other arches are unsupported (devcontainer is amd64).
RUN architecture="$(dpkg --print-architecture)" \
    && case "${architecture}" in \
      amd64) : ;; \
      *) printf 'Unsupported architecture for Android platform-tools: %s\n' "${architecture}" >&2; exit 1 ;; \
    esac \
    && curl -fsSLo /tmp/platform-tools.zip \
      "https://dl.google.com/android/repository/platform-tools_r${PLATFORM_TOOLS_VERSION}-linux.zip" \
    && printf '%s  %s\n' "${PLATFORM_TOOLS_SHA256}" /tmp/platform-tools.zip | sha256sum --check --strict - \
    && unzip -q /tmp/platform-tools.zip -d /tmp \
    && install -m 0755 /tmp/platform-tools/adb /tmp/platform-tools/fastboot /usr/local/bin/ \
    && rm -rf /tmp/platform-tools /tmp/platform-tools.zip \
    && adb version | grep -F "${PLATFORM_TOOLS_VERSION}-"

RUN test "$(node --version)" = "v${NODE_VERSION}" \
    && test "$(corepack --version)" = "${COREPACK_VERSION}" \
    && corepack enable pnpm \
    && corepack install --global "pnpm@${PNPM_VERSION}+sha512.${PNPM_SHA512}" \
    && test "$(pnpm --version)" = "${PNPM_VERSION}"

COPY --from=uv /uv /uvx /usr/local/bin/
RUN test "$(uv --version | cut -d ' ' -f 1-2)" = "uv ${UV_VERSION}" \
    && test "$(uvx --version | cut -d ' ' -f 1-2)" = "uvx ${UV_VERSION}"

COPY .devcontainer/backup-now /usr/local/bin/backup-now
RUN chown root:root /usr/local/bin/backup-now \
    && chmod 0755 /usr/local/bin/backup-now \
    && bash -n /usr/local/bin/backup-now

# BMAD Loop is pinned to an immutable commit and every direct runtime addition
# is pinned. Project-specific BMAD modules remain owned by the repository.
COPY .devcontainer/bmad-loop-build-constraints.txt /tmp/bmad-loop-build-constraints.txt
RUN UV_TOOL_DIR=/opt/uv-tools \
    UV_TOOL_BIN_DIR=/usr/local/bin \
    UV_PYTHON_DOWNLOADS=never \
    uv tool install \
      --python /usr/local/bin/python3.14 \
      --build-constraints /tmp/bmad-loop-build-constraints.txt \
      --default-index https://pypi.org/simple \
      --index-strategy first-index \
      --keyring-provider disabled \
      --with linkify-it-py==2.1.0 \
      --with markdown-it-py==4.2.0 \
      --with mdit-py-plugins==0.6.1 \
      --with mdurl==0.1.2 \
      --with platformdirs==4.11.0 \
      --with pygments==2.20.0 \
      --with pyte==0.8.2 \
      --with pyyaml==6.0.3 \
      --with rich==15.0.0 \
      --with textual==8.2.8 \
      --with tomlkit==0.15.1 \
      --with typing-extensions==4.16.0 \
      --with uc-micro-py==2.0.0 \
      --with wcwidth==0.8.2 \
      "bmad-loop[tui] @ git+https://github.com/bmad-code-org/bmad-loop.git@${BMAD_LOOP_COMMIT}" \
    && test "$(bmad-loop --version)" = "bmad-loop ${BMAD_LOOP_VERSION}" \
    && rm /tmp/bmad-loop-build-constraints.txt

# Codex is an environment tool. Application and framework dependencies are
# deliberately not global so the repository lockfile remains authoritative.
# pnpm v11 links global packages into its store by content hash, but the default
# store is shadowed at runtime by the persistent 015-pnpm-store volume whose
# hashes come from an earlier image build. A dedicated image-internal store keeps
# the environment tools self-contained so a stale store volume cannot break them.
RUN pnpm add --global --store-dir=/opt/pnpm-global-store --ignore-scripts "@openai/codex@${CODEX_VERSION}" \
    && ! command -v kilo >/dev/null 2>&1 \
    && ! command -v kilocode >/dev/null 2>&1 \
    && pnpm store prune --store-dir=/opt/pnpm-global-store

# OpenCode CLI: extract the exact official npm platform binary without running
# the root wrapper postinstall. SHA-512 pins bind the registry-signed artifact.
# The x64 artifact requires AVX2; the build asserts the exact executable version.
RUN architecture="$(dpkg --print-architecture)" \
    && case "${architecture}" in \
      amd64) opencode_architecture="x64"; opencode_sha512="${OPENCODE_AMD64_SHA512}" ;; \
      arm64) opencode_architecture="arm64"; opencode_sha512="${OPENCODE_ARM64_SHA512}" ;; \
      *) printf 'Unsupported architecture for OpenCode CLI: %s\n' "${architecture}" >&2; exit 1 ;; \
    esac \
    && curl -fsSLo /tmp/opencode.tar.gz \
      "https://registry.npmjs.org/@opencode/cli-linux-${opencode_architecture}/-/cli-linux-${opencode_architecture}-${OPENCODE_VERSION}.tgz" \
    && printf '%s  %s\n' "${opencode_sha512}" /tmp/opencode.tar.gz | sha512sum --check --strict - \
    && tar -xzf /tmp/opencode.tar.gz --directory=/usr/local/bin --strip-components=2 package/bin/opencode \
    && rm /tmp/opencode.tar.gz \
    && test "$(opencode --version)" = "opencode v${OPENCODE_VERSION}"

# Complete native T3 bundle: no npm launcher, lifecycle scripts or writable downloader.
COPY .devcontainer/tools/t3-native-packaging-0.1.11.json /usr/local/share/t3-native-review.json
RUN set -eu; \
    echo '40b9d73fd37087f36326cc8a10318c0177eadf5568f1f5c3d206bf31f8aaab6b  /usr/local/share/t3-native-review.json' | sha256sum --check --strict; \
    case "$(dpkg --print-architecture)" in amd64) t3_arch=x64 ;; arm64) t3_arch=arm64 ;; *) exit 1 ;; esac; \
    curl --fail --silent --show-error --location --proto '=https' --connect-timeout 30 --max-time 300 \
      "https://github.com/pingdotgg/t3code/releases/download/v${T3_VERSION}/t3-${T3_VERSION}-linux-${t3_arch}.tar.gz" -o /tmp/t3.tar.gz; \
    python3 -c 'import hashlib,json,pathlib,sys,tarfile; version,arch=sys.argv[1:]; review=json.load(open("/usr/local/share/t3-native-review.json")); prefix=f"t3-{version}-linux-{arch}"; spec=next(a for a in review["artifacts"] if a["name"]==prefix+".tar.gz"); archive=pathlib.Path("/tmp/t3.tar.gz"); assert version==review["version"]=="0.1.11" and spec["ageEligible"]; assert archive.stat().st_size==spec["size"] and "sha256:"+hashlib.sha256(archive.read_bytes()).hexdigest()==spec["digest"]; t=tarfile.open(archive); members=t.getmembers(); assert 0<len(members)<=4000; assert len({m.name.rstrip("/") for m in members})==len(members); assert all((m.isfile() or m.isdir()) and not m.name.startswith("/") and ".." not in pathlib.PurePosixPath(m.name).parts and pathlib.PurePosixPath(m.name).parts[0]==prefix for m in members); assert sum(m.isfile() for m in members)==spec["regularFileCount"] and sum(m.size for m in members if m.isfile())==spec["expandedBytes"]; assert sorted({pathlib.PurePosixPath(m.name).parts[1] for m in members if len(pathlib.PurePosixPath(m.name).parts)>1})==spec["roots"]; t.extractall("/tmp/t3-release",filter="data"); root=pathlib.Path("/tmp/t3-release")/prefix; binary=root/"t3"; assert binary.stat().st_size==spec["nativeEntrypoint"]["bytes"] and hashlib.sha256(binary.read_bytes()).hexdigest()==spec["nativeEntrypoint"]["sha256"]; pathlib.Path("/opt/t3").mkdir(); root.rename("/opt/t3/"+version)' "${T3_VERSION}" "${t3_arch}"; \
    chown -R root:root /opt/t3; chmod -R u=rwX,go=rX /opt/t3; chmod -R a-w /opt/t3; \
    test -z "$(find /opt/t3 -xdev ! -type l -perm /0222 -print -quit)"; \
    mkdir /tmp/t3-check; \
    test "$(HOME=/tmp/t3-check T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null "/opt/t3/${T3_VERSION}/t3" --version)" = "t3 v${T3_VERSION}"; \
    printf '%s\n' '#!/bin/sh' 'export T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null' \
      "exec /opt/t3/${T3_VERSION}/t3 \"\$@\"" > /usr/local/bin/t3; \
    chown root:root /usr/local/bin/t3; chmod 0555 /usr/local/bin/t3; \
    bash -n /usr/local/bin/t3; \
    rm -rf /tmp/t3-release /tmp/t3-check /tmp/t3.tar.gz
ENV T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null
EXPOSE 3773/tcp

RUN printf '%s\n' \
      'export PATH="${PNPM_HOME}/bin:${PNPM_HOME}:${PATH}"' \
      > /etc/profile.d/pnpm-path.sh \
    && chmod 0644 /etc/profile.d/pnpm-path.sh \
    && printf 'node ALL=(ALL) NOPASSWD:ALL\n' > /etc/sudoers.d/node \
    && chmod 0440 /etc/sudoers.d/node \
    && mkdir -p \
      /home/node/.codex \
      /home/node/.config/opencode \
      /home/node/.credentials/gh \
      /home/node/.local/share/pnpm/store \
      /home/node/.local/share/opencode \
      /home/node/.t3 \
      /home/node/.vscode-server/extensions \
      /home/node/.vscode-server/data/User \
      /workspace \
    && chown -R node:node \
      /home/node/.codex \
      /home/node/.config \
      /home/node/.credentials \
      /home/node/.local \
      /home/node/.t3 \
      /home/node/.vscode-server \
      /workspace \
    && chmod 700 /home/node/.credentials /home/node/.credentials/gh \
    && chmod 700 /home/node/.t3 \
    && chmod -R a+rX "${COREPACK_HOME}"

# Install from the existing Debian snapshot. Discard package-generated host
# identities in the same layer. The runtime receives its identity read-only.
RUN apt-get -o Acquire::Check-Valid-Until=false update \
    && apt-get install -y --no-install-recommends openssh-server \
    && rm -f /etc/ssh/ssh_host_* \
    && rm -rf /var/lib/apt/lists/*

COPY --chmod=0644 <<'SSH_CONFIG' /etc/ssh/sshd_config
AddressFamily inet
Port 22
ListenAddress 127.0.0.1
PidFile /run/t3-vscode-sshd.pid
HostKey /var/lib/t3-editor-ssh/ssh_host_ed25519_key
AuthorizedKeysFile /var/lib/t3-editor-ssh/authorized_keys
AllowUsers node@127.0.0.1
PermitRootLogin no
UsePAM yes
PubkeyAuthentication yes
AuthenticationMethods publickey
PasswordAuthentication no
KbdInteractiveAuthentication no
AllowAgentForwarding no
AllowStreamLocalForwarding no
AllowTcpForwarding local
PermitOpen 127.0.0.1:* localhost:* [::1]:*
GatewayPorts no
X11Forwarding no
PermitTunnel no
Subsystem sftp internal-sftp
SSH_CONFIG
COPY --chmod=0555 <<'SSH_PROXY' /usr/local/bin/t3-editor-ssh-proxy
#!/usr/bin/env python3
"""Bridge OpenSSH proxy stdio to the container's loopback SSH server."""

import contextlib
import os
import socket
import sys
import threading


def forward_input(connection):
    try:
        while chunk := os.read(sys.stdin.fileno(), 65536):
            connection.sendall(chunk)
        connection.shutdown(socket.SHUT_WR)
    except OSError:
        with contextlib.suppress(OSError):
            connection.shutdown(socket.SHUT_RDWR)


with socket.create_connection(("127.0.0.1", 22), timeout=5) as connection:
    connection.settimeout(None)
    threading.Thread(target=forward_input, args=(connection,), daemon=True).start()
    while chunk := connection.recv(65536):
        sys.stdout.buffer.write(chunk)
        sys.stdout.buffer.flush()
SSH_PROXY
COPY --chmod=0555 <<'EDITOR_ENTRYPOINT' /usr/local/bin/t3-editor-entrypoint
#!/usr/bin/bash
set -euo pipefail

if [[ "$#" == 3 && "$1" == /usr/bin/bash &&
      "$2" == /workspace/.devcontainer/post-start.sh && "$3" == --foreground ]]; then
  state=/var/lib/t3-editor-ssh
  if [[ ! -s "$state/authorized_keys" || ! -r "$state/authorized_keys" ]] ||
      ! /usr/bin/sudo -n /usr/bin/test -s "$state/ssh_host_ed25519_key"; then
    printf '%s\n' 'T3 editor SSH: identity is not provisioned; starting T3 without SSH.' >&2
  elif ! /usr/bin/sudo -n /usr/bin/install -d -m 0755 /run/sshd ||
      ! /usr/bin/sudo -n /usr/sbin/sshd -t ||
      ! /usr/bin/sudo -n /usr/sbin/sshd; then
    printf '%s\n' 'T3 editor SSH: service did not start; continuing with T3.' >&2
  fi
fi

exec /usr/local/bin/docker-entrypoint.sh "$@"
EDITOR_ENTRYPOINT
RUN bash -n /usr/local/bin/t3-editor-entrypoint \
    && python3 -c 'from pathlib import Path; p = Path("/usr/local/bin/t3-editor-ssh-proxy"); compile(p.read_text(), str(p), "exec")'

LABEL org.opencontainers.image.title="forgetfuldrinker-dev-container" \
      org.opencontainers.image.description="Reproducible forgetfuldrinker TypeScript development environment" \
      devcontainer.workspace="015"

# Explicit modes keep the public verifier readable after a private worktree checkout.
COPY --chmod=0444 .devcontainer/tools/verify-codex-install.mjs \
     .devcontainer/tools/codex-${CODEX_VERSION}-review.json \
     .devcontainer/tools/codex-${CODEX_VERSION}-admission.json \
     /usr/local/share/codex-install-review/
RUN chmod 0555 /usr/local/share/codex-install-review

USER node
WORKDIR /workspace

# Verify final login-shell paths and bytes after pruning and ownership setup.
RUN --network=none \
    bash -lc 'set -euo pipefail; node /usr/local/share/codex-install-review/verify-codex-install.mjs "${CODEX_VERSION}" "$(command -v codex)"; observed="$(codex --version)"; test "$observed" = "codex-cli ${CODEX_VERSION}"'

# Docker owns headless initialization and the T3 lifecycle.
ENTRYPOINT ["/usr/local/bin/t3-editor-entrypoint"]
CMD ["/usr/bin/bash", "/workspace/.devcontainer/post-start.sh", "--foreground"]
