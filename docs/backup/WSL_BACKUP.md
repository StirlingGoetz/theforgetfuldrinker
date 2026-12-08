# Project backup and recovery

Project 015 uses an operator-managed backup service. The private operator runbook records storage locations, schedules, retention, credentials custody and restoration procedures.

From the configured development container, run `backup-now --status` to inspect the latest status. Use `backup-now` for a selective backup or `backup-now --full` when the project and its declared volumes both need coverage. The command waits while the backup runs. On the configured host, `backup-health` checks the service and its replicas.

Before recovery, identify the snapshot and confirm it contains the requested files or volumes. Restore into an isolated location and verify the recovered contents before replacing any live data. Ask the operator for the private recovery procedure when the service or its credentials are unavailable.
