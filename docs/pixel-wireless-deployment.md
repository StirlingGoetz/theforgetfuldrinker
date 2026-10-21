# Physical Pixel wireless debug deployment

Validated 2026-10-20 on project 015, Windows PowerShell 7, Pixel 9 Pro XL, Android 17. This owner-operated procedure does not change the project-owned AVD automation contract.

## Safety and budgets

- Use only the running 015-dev-container. Stop if absent; do not rebuild the image.
- Preserve existing repository edits, branches, workflows, other projects, and all other devices.
- Never start/stop the shared ADB server inside a container. Host repair needs owner authorization; note sibling containers before the interruption.
- Re-derive the phone serial and prove identity before EVERY mutation. Wireless serial suffixes change. Never use a remembered serial or substitute an emulator.
- Use install -r to preserve app data. No pm clear, uninstall, phone-setting changes, or forced IDE termination.
- A force-stop needs separate explicit owner approval. The recovery approved during validation is not standing authorization.
- Gate each phase. Diagnose a failure, attempt one evidence-based repair, and stop if it still fails.
- Allow Gradle 20 minutes, wireless installation 10 minutes, and Metro startup **5 minutes**. Poll ongoing processes; short tool-call timeouts must not kill them.
- Keep the Pixel awake and unlocked before launching. No AVD is required.

All commands below are single-line host PowerShell commands. Container work uses docker exec with a single-quoted Bash payload so PowerShell cannot interpolate Bash variables.

## 1. Shared host ADB server

Use the existing client; do not update it. The validated host and pinned container clients were both 37.0.1.

~~~powershell
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
docker ps --filter label=devcontainer.workspace=015 --format '{{.Names}} {{.Status}}'
docker ps --format '{{.Names}} {{.Status}}'
Get-NetTCPConnection -LocalPort 5037 -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess
Get-ScheduledTask -TaskName 'adb-tcp-listener' | Select-Object TaskName,State,Actions,Settings
Get-NetFirewallRule -DisplayName 'adb-over-TCP (devcontainers)' | Select-Object DisplayName,Enabled,Direction,Action
~~~

Expected: **0.0.0.0:5037**, with an enabled inbound Allow firewall rule. Containers reach tcp:host.docker.internal:5037.

### Repair only when needed: prevent the Android Studio race

Android Studio's ADB service restarted a default loopback server during the restart gap, defeating both the scheduled task and a direct -a launch. Its idea.log recorded ADB reinitialization at the replacement server's startup time.

1. Gracefully exit Android Studio, including its Welcome window. Closing Device Manager alone can leave Studio running. Preserve unsaved work; do not force-kill it.
2. Confirm Get-Process studio64 -ErrorAction SilentlyContinue returns no process.
3. Note running sibling devcontainers and obtain owner authorization for the shared interruption.
4. If task changes need elevation, use **one elevated PowerShell session** for the repair batch. Routine deployments do not need UAC.

Preserve the existing task's account and at-logon trigger. **Task Scheduler's Hidden flag does not hide a console window.** Launch a hidden PowerShell supervisor which creates ADB with UseShellExecute=false and CreateNoWindow=true, waits for it, and returns its exit code. The task remains running for the server's lifetime. Keep Hidden=true and ExecutionTimeLimit=PT0S as task settings.

~~~powershell
$launchCode = '$ErrorActionPreference = ''Stop''; $si = [System.Diagnostics.ProcessStartInfo]::new(); $si.FileName = ''C:\Users\Stirling\AppData\Local\Android\Sdk\platform-tools\adb.exe''; $si.UseShellExecute = $false; $si.CreateNoWindow = $true; foreach ($arg in @(''-a'',''-P'',''5037'',''nodaemon'',''server'')) { $si.ArgumentList.Add($arg) }; $p = [System.Diagnostics.Process]::Start($si); $p.WaitForExit(); exit $p.ExitCode'; $encodedLaunch = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($launchCode)); $t = Get-ScheduledTask -TaskName 'adb-tcp-listener'; $t.Actions = @(New-ScheduledTaskAction -Execute 'C:\Program Files\PowerShell\7\pwsh.exe' -Argument ("-NoLogo -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand " + $encodedLaunch)); $t.Settings.Hidden = $true; $t.Settings.ExecutionTimeLimit = 'PT0S'; Set-ScheduledTask -InputObject $t
~~~

The inner ADB command remains `adb.exe -a -P 5037 nodaemon server`. The encoded argument is UTF-16LE PowerShell source generated above, not a secret. There is no separate launcher file to lose. Use the existing host ADB path and PowerShell 7 installation; do not install dependencies.

If ADB already listens on 0.0.0.0 and the phone route works, updating the task definition does not require stopping the running instance. The new launcher applies on its next start. Preserve the connection; do not restart merely to test the change. For an existing visible console, an elevated operator can hide only the verified ADB process's window without terminating it:

~~~powershell
$l = @(Get-NetTCPConnection -LocalPort 5037 -State Listen); if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '0.0.0.0') { throw 'Unexpected listener' }; $p = Get-Process -Id $l[0].OwningProcess; if ($p.Path -ne $adb -or $p.MainWindowHandle -eq 0) { throw 'ADB path/window mismatch' }; Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class AdbConsoleWindow { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd); }'; [void][AdbConsoleWindow]::ShowWindow($p.MainWindowHandle, 0); if ([AdbConsoleWindow]::IsWindowVisible($p.MainWindowHandle)) { throw 'Console remains visible' }
~~~

Record the ADB PID before and after hiding; require it to remain unchanged, then verify the phone identity, reverse list, and Metro status. This one-time window change uses no device mutations. Batch it with the task correction in one elevated session to minimize UAC prompts. Do not close the console window: closing it terminates the live server.

If the task is missing, arrange an owner-approved at-logon task for the owner's account with that exact action and settings. Do not invent another account or store credentials.

Only when repairing a loopback bind, stop the verified loopback ADB listener, wait five seconds, then start the task:

~~~powershell
$ErrorActionPreference = 'Stop'; $l = @(Get-NetTCPConnection -LocalPort 5037 -State Listen); if ($l.Count -ne 1 -or $l[0].LocalAddress -ne '127.0.0.1' -or (Get-Process -Id $l[0].OwningProcess).ProcessName -ne 'adb') { throw 'Unexpected listener; stop and inspect' }; Stop-Process -Id $l[0].OwningProcess; Start-Sleep -Seconds 5; Start-ScheduledTask -TaskName 'adb-tcp-listener'
~~~

If there is no listener, start the configured task without stopping anything. Verify the socket before invoking any ADB client; a plain client can auto-start a loopback daemon.

~~~powershell
$until = (Get-Date).AddSeconds(30); do { $l = @(Get-NetTCPConnection -LocalPort 5037 -State Listen -ErrorAction SilentlyContinue); if ($l.LocalAddress -contains '0.0.0.0') { break }; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $until); if ($l.LocalAddress -notcontains '0.0.0.0') { throw 'ADB bind gate failed' }; $l | Select-Object LocalAddress,OwningProcess
if (-not (Get-NetFirewallRule -DisplayName 'adb-over-TCP (devcontainers)' -ErrorAction SilentlyContinue)) { New-NetFirewallRule -DisplayName 'adb-over-TCP (devcontainers)' -Direction Inbound -Protocol TCP -LocalPort 5037 -Action Allow }
~~~

Create the firewall rule only if absent and authorized. Keep Studio closed until the all-interfaces listener is established; do not assume Studio cannot restart it during a later outage.

### Wireless reconnection

~~~powershell
& $adb -H 127.0.0.1 -P 5037 devices -l
~~~

The paired phone may reconnect automatically. If absent, ask the owner for the current IP:port shown under Wireless debugging, assign it to $phoneEndpoint, and run:

~~~powershell
& $adb -H 127.0.0.1 -P 5037 connect $phoneEndpoint
~~~

Never reuse a stale endpoint. Connection is the bootstrap exception to pre-connection identity proof; prove identity immediately afterward before any device mutation. If unauthorized, the owner must accept the phone prompt.

**Gate 1:** container running, stable all-interfaces listener, enabled firewall rule, and physical phone listed as device.

## 2. Phone identity and container bridge

Define this helper once in the current PowerShell session. Explicit remote-server mode avoids starting a replacement daemon.

~~~powershell
function Get-VerifiedPixel { $rows = @(& $adb -H 127.0.0.1 -P 5037 devices -l); if ($LASTEXITCODE -ne 0) { throw 'ADB listing failed' }; $phones = @($rows | Where-Object { $_ -match 'model:Pixel_9_Pro_XL(?:\s|$)' -and $_ -notmatch '^emulator-' }); if ($phones.Count -ne 1) { throw 'Expected exactly one physical Pixel' }; $s = ($phones[0] -split '\s+')[0]; $state = (& $adb -H 127.0.0.1 -P 5037 -s $s get-state | Out-String).Trim(); $model = (& $adb -H 127.0.0.1 -P 5037 -s $s shell getprop ro.product.model | Out-String).Trim(); $os = (& $adb -H 127.0.0.1 -P 5037 -s $s shell getprop ro.build.version.release | Out-String).Trim(); if ($state -ne 'device' -or $model -ne 'Pixel 9 Pro XL' -or $os -notmatch '^17') { throw 'Pixel identity failed' }; Write-Host "Verified $s | $state | $model | Android $os"; return $s }
Get-VerifiedPixel
docker exec -w /workspace 015-dev-container bash -lc 'ADB_SERVER_SOCKET=tcp:host.docker.internal:5037 adb devices -l'
~~~

The listing uses **model:Pixel_9_Pro_XL**, but getprop ro.product.model returns **Pixel 9 Pro XL with spaces**. This was verified and accepted by the owner. Require exactly one non-emulator match, state device, that exact property, and an OS release beginning with 17. Future OS changes require an explicit identity-contract update.

**Gate 2:** the same phone is visible from host and container, with all identity checks passing. No emulator needs to be started.

## 3. Build the APK inside the container

~~~powershell
docker exec -w /workspace 015-dev-container bash -lc 'test -d /opt/android-sdk && echo SDK-OK; java -version 2>&1 | head -1; git status --short'
~~~

The image is JDK/SDK-less by design. If absent, provision OpenJDK 17 via apt inside this container, install official Android command-line tools at /opt/android-sdk/cmdline-tools/latest after checking the official archive checksum, and accept SDK licenses. Install platform-tools, platforms;android-36, and build-tools;35.0.0 with sdkmanager. Preserve the pinned ADB client on PATH; do not update the host SDK or rebuild the image. Gradle may provision its required NDK, CMake, and Build Tools 36.

The [earlier build receipt](temp/apk-build-c0892ff-r001.md) provides provisioning context; its artifact hash is historical.

~~~powershell
docker exec -w /workspace 015-dev-container bash -lc 'cd apps/mobile && corepack pnpm install --frozen-lockfile'
docker exec -w /workspace 015-dev-container bash -lc 'cd apps/mobile && pnpm exec expo prebuild --platform android --no-install'
docker exec -w /workspace 015-dev-container bash -lc 'cd apps/mobile/android && export ANDROID_HOME=/opt/android-sdk; timeout 1200 ./gradlew assembleDebug --console=plain > /tmp/015-pixel-gradle.log 2>&1; rc=$?; tail -12 /tmp/015-pixel-gradle.log; exit $rc'
docker exec -w /workspace 015-dev-container bash -lc 'stat -c "%s bytes %n" apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk; sha256sum apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk; git status --short'
~~~

apps/mobile/android/ is ignored and regenerated by prebuild. Preserve pre-existing tracked edits and compare status before/after. The debug APK has no embedded JS bundle; Metro is required.

**Gate 3:** Gradle exits zero with BUILD SUCCESSFUL; APK exists with current size/SHA256 recorded. Never accept an older APK after a failed build.

## 4. Headless Metro and phone route

~~~powershell
curl.exe --max-time 5 -s http://127.0.0.1:8015/status
~~~

Reuse a healthy existing Metro. Before starting another, check whether startup is already in progress:

~~~powershell
docker exec -w /workspace 015-dev-container bash -lc 'ps -eo pid,ppid,etime,pcpu,args | grep "[e]xpo/bin/cli start"'
~~~

If absent:

~~~powershell
docker exec -d -w /workspace 015-dev-container bash -lc 'EXPO_UNSTABLE_HEADLESS=1 pnpm --filter mobile start > /tmp/015-pixel-metro.log 2>&1'
$until = (Get-Date).AddMinutes(5); do { $status = curl.exe --max-time 3 -s http://127.0.0.1:8015/status; if ($LASTEXITCODE -eq 0 -and $status -eq 'packager-status:running') { break }; Start-Sleep -Seconds 5 } while ((Get-Date) -lt $until); if ($status -ne 'packager-status:running') { throw 'Metro readiness failed' }; $status
~~~

The installed Expo 57 CLI supports EXPO_UNSTABLE_HEADLESS=1, which skips graphical React Native DevTools. Its executable otherwise logs missing libatk-1.0.so.0 in this container. No GUI dependencies are needed. Headless logging is sparse; add EXPO_DEBUG=1 only for diagnosis during a deliberate restart of the task-owned Metro process.

Metro watches the whole workspace. The validated checkout contained 61 GB across 19 worktrees, with 12 dependency trees. The process remained active and became ready after roughly two minutes. A 60-second timeout was insufficient. Do not delete worktrees, change watch paths, or install GUI libraries merely because initial startup is quiet.

Docker publishes container 8081 as **host loopback 8015**. The device route must be 8081 to **8015**, not 8081 to 8081. Do not add VS Code forwarding.

~~~powershell
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial reverse tcp:8081 tcp:8015; if ($LASTEXITCODE -ne 0) { throw 'Reverse failed' }
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial reverse --list
~~~

**Gate 4:** packager-status:running and the verified phone lists tcp:8081 tcp:8015. Leave Metro running for debug use.

## 5. Install, launch, and verify

Install through the container bridge, proving identity immediately before installation:

~~~powershell
docker exec -w /workspace 015-dev-container bash -lc 'set -e; export ADB_SERVER_SOCKET=tcp:host.docker.internal:5037; listing=$(adb devices -l); mapfile -t phones < <(printf "%s\n" "$listing" | grep -E "model:Pixel_9_Pro_XL( |$)" | grep -v "^emulator-"); test "${#phones[@]}" -eq 1 || exit 1; serial=${phones[0]%%[[:space:]]*}; test "$(adb -s "$serial" get-state | tr -d "\r")" = device; test "$(adb -s "$serial" shell getprop ro.product.model | tr -d "\r")" = "Pixel 9 Pro XL"; os=$(adb -s "$serial" shell getprop ro.build.version.release | tr -d "\r"); [[ "$os" == 17* ]] || exit 1; printf "Verified %s | Pixel 9 Pro XL | Android %s\n" "$serial" "$os"; timeout 600 adb -s "$serial" install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk'
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial shell am start -n com.forgetfuldrinker/.MainActivity
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial shell pidof com.forgetfuldrinker
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial logcat -d -s ReactNativeJS:* | Select-Object -Last 10
~~~

Allow the first bundle to load. A native PID alone is insufficient: require JS startup traffic and inspect the actual screen.

### Blank screen and one cold-launch recovery

A black capture may mean the phone is asleep. Read dumpsys power for mWakefulness and ask the owner to wake/unlock it; do not automate unlocking or change settings. Inspect app-only logcat using the current app PID.

During validation, the first launch while dozing left the native process alive but its React context unready. Bringing the activity forward reused that process. After unlocking and explicit approval for **one app-only force-stop**, a cold launch loaded JS. This is an observed recovery, not proof that every blank screen has that cause.

Only after separate explicit approval:

~~~powershell
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial shell am force-stop com.forgetfuldrinker
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial shell am start -n com.forgetfuldrinker/.MainActivity
~~~

For script-loading/network errors, recheck status and reverse list, then re-prove identity before reapplying the reverse and relaunching once. Do not clear app data.

Capture two PNGs ten seconds apart. PowerShell 7.4+ preserves binary native stdout redirection. Unique names preserve earlier captures:

~~~powershell
$captureStem = Join-Path $env:USERPROFILE ("fd-phone-launch-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
$serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial exec-out screencap -p > "$captureStem.png"
Start-Sleep -Seconds 10; $serial = Get-VerifiedPixel; & $adb -H 127.0.0.1 -P 5037 -s $serial exec-out screencap -p > "$captureStem-10s.png"
Get-Item -LiteralPath "$captureStem.png","$captureStem-10s.png" | Select-Object FullName,Length
~~~

Open both captures; require app content rather than a lock screen or blank surface. Recheck PID and current-process logcat for script-loading errors or fatal exceptions.

**Gate 5:** successful install, process alive, ReactNativeJS startup traffic, visible app UI, and both screenshots present. The validated JS message was Running "main" with {"rootTag":1,"initialProps":{},"fabric":true}. Report only available lines; do not fabricate ten if fewer exist.

## Closeout and retained outputs

Report final listener/task action, firewall state, current serial/model/OS, APK size/SHA256, Metro status/route, install/launch outcome, last available ten ReactNativeJS lines, screenshots, failed/recovered gates, and approved exceptions.

Leave Metro and the verified route active for debug use. Retain the APK, required container toolchain, requested screenshots, and active Metro log, explaining their purposes. After verification, delete only task-created installer archives, one-use scripts, completed intermediate logs, probes, and incomplete copies. Preserve user files, live app data, existing caches, backup repositories, and other worktrees. Check relevant backup coverage/freshness before creating recovery copies; this procedure needs no redundant disk/VHDX backup.

Historical build evidence (2026-10-20): 252,149,814 bytes; SHA256 5152262283c00966a74a3b08dbfd64a7df842f7aac97a7e6601fbe8752ad8913. Record a new hash for every new build.
