# WSL coding backup implementation

This package implements the approved two-tier encrypted Restic design.

## Data flow

1. Restic runs as `stirling` inside Ubuntu WSL.
2. Fast snapshots are written to an ext4 repository in `D:\Backups\WSL\coding-backup.vhdx`.
3. Restic copies encrypted snapshots to `E:\Documents\Coding\Backup\WSL-Archives`.
4. Google Drive for desktop continuously uploads the opaque E: repository because `E:\Documents` is already synced.

There is no plaintext staging archive. Docker named volumes are mounted read-only into a short-lived helper container and streamed directly into Restic. Running devcontainers are not stopped or paused.

## Manual backup commands

Inside project 010, 014, or 015 devcontainers:

```bash
backup-now          # fast selective point-in-time backup
backup-now --full   # recovery-complete project and declared-volume backup
backup-now --status # latest/current status for this project
```

`backup-now` remains attached and prints phase output plus a five-second elapsed-time heartbeat until completion. Add `--detach` to retain submit-and-return behavior; the backup continues in WSL and can be checked with `backup-now --status`.

Restic operations are deliberately serialized to protect repository integrity and keep disk and Docker I/O predictable. If another project backup is active, `backup-now` immediately reports that the request is queued, remains attached with a waiting status, and automatically begins streaming live output when its turn starts. Multiple requests are therefore safe, but they do not run concurrently.

The fallback path after a future container rebuild is:

```bash
/workspace/.git/codex-backup/backup-now
```

The client writes a small request into its own existing workspace bind mount. The WSL broker consumes that request and fixes the project identity from the directory. The client receives no Restic password, repository access, network listener, or Docker socket.

## Schedule

- Daily at 2:00 AM: full backup of projects 010, 014, and 015, then copy to E:.
- Sunday at 3:00 AM: full backup, copy, integrity checks, retention, and pruning.
- Hourly: copy any new D: snapshots to E:.
- Every six hours: validate task results, mount/broker health, snapshot freshness and replica parity, Google Drive process health, and D:/E: free-space thresholds.
- At sign-in: mount the dedicated ext4 VHDX with the user's elevated token, then start the per-project backup request broker.

Windows-side task launch logs are stored in:

```text
C:\ProgramData\WSLCodingBackup\logs
```

Tasks run when the user session is available, start missed work when possible, serialize all Restic work with one lock, and do not rebuild or stop containers.

All scheduled actions start through the GUI-subsystem launcher `C:\ProgramData\WSLCodingBackup\Invoke-InvisibleWSLCodingBackup.vbs`, which creates the PowerShell 7 worker hidden from its first frame. They retain the interactive Windows identity required by WSL without creating or briefly flashing a console window over the desktop.

The health task writes `C:\ProgramData\WSLCodingBackup\logs\windows-health.log`. It displays a Windows message only for a new fault signature, or once per 24 hours while the same fault remains unresolved. A healthy run clears the alert state automatically. It does not inspect backup contents or expose the Restic passphrase.

## Retention

Snapshots are grouped by host, path, and tags. Each group retains the newest 30 plus 14 daily, 12 weekly, and 12 monthly points. Weekly maintenance prunes unreferenced repository data.

## Recovery-critical note

The operational passphrase copy is stored under the current Windows profile using DPAPI. The recovery passphrase must also be saved in the user's password manager. The DPAPI file by itself is not sufficient after loss of the Windows profile.

## Verification and operations

```bash
backup-coding --status
backup-coding --check
backup-coding --check --secondary
/home/stirling/.local/bin/backup-health
```

Logs are private to the WSL user under:

```text
/home/stirling/.local/state/wsl-coding-backup/logs
```

Completion of `backup-coding --replicate` means the encrypted E: repository is complete locally. Google Drive upload is a later, asynchronous step; confirm the Drive client reports **Up to date** before treating the cloud copy as current.

## File recovery

After mounting the D: VHDX, restore from the fast local repository:

```bash
restic --repo /mnt/wsl/coding-backup/restic-repo \
  --password-command /home/stirling/.local/lib/wsl-coding-backup/restic-password-command \
  snapshots

restic --repo /mnt/wsl/coding-backup/restic-repo \
  --password-command /home/stirling/.local/lib/wsl-coding-backup/restic-password-command \
  restore SNAPSHOT_ID --target /a/separate/restore/directory
```

If D: is lost, point `--repo` at `/mnt/e/Documents/Coding/Backup/WSL-Archives`. On a replacement PC, install Restic and supply the recovery passphrase from the password manager directly when Restic prompts; the old DPAPI file is not required.

Named-volume snapshots contain one encrypted tar stream per volume. Restore into a newly created empty Docker volume by piping `restic dump` into a short-lived read/write helper container. Never restore over a running volume without first reviewing the target and stopping the application that owns it.
