$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'host-t3-vpn-policy.ps1')
$policy = Get-T3VpnPolicy

function Get-FirewallRuleText {
    param([Parameter(Mandatory)][string]$DisplayName)
    $lines = @(& netsh.exe advfirewall firewall show rule name="$DisplayName" verbose 2>&1)
    if ($LASTEXITCODE -ne 0 -or ($lines -join "`n") -match 'No rules match') {
        throw "Required Windows Firewall rule is missing: $DisplayName. From an elevated PowerShell at the repository root, run: & '.devcontainer/install-host-t3-firewall.ps1'"
    }
    return ($lines -join "`n")
}

function Assert-RuleField {
    param(
        [Parameter(Mandatory)][string]$Text,
        [Parameter(Mandatory)][string]$Pattern,
        [Parameter(Mandatory)][string]$Description
    )
    if ($Text -notmatch $Pattern) {
        throw "Windows Firewall rule drifted: $Description"
    }
}

$allow = Get-FirewallRuleText 'ForgetfulDrinker T3 VPN Allow (TCP 3775)'
$blockV4 = Get-FirewallRuleText 'ForgetfulDrinker T3 Block Non-VPN IPv4 (TCP 3775)'
$blockV6 = Get-FirewallRuleText 'ForgetfulDrinker T3 Block IPv6 (TCP 3775)'

foreach ($rule in @($allow, $blockV4, $blockV6)) {
    Assert-RuleField $rule '(?m)^Enabled:\s+Yes\s*$' 'rule must be enabled'
    Assert-RuleField $rule '(?m)^Direction:\s+In\s*$' 'direction must be inbound'
    Assert-RuleField $rule '(?m)^Profiles:\s+Domain,Private,Public\s*$' 'every profile must be covered'
    Assert-RuleField $rule '(?m)^Protocol:\s+TCP\s*$' 'protocol must be TCP'
    Assert-RuleField $rule '(?m)^LocalPort:\s+3775\s*$' 'local port must be 3775'
    Assert-RuleField $rule '(?m)^Edge traversal:\s+No\s*$' 'edge traversal must be disabled'
}

Assert-RuleField $allow ('(?m)^RemoteIP:\s+' + [regex]::Escape($policy.Cidr) + '\s*$') 'allow source must be the OpenVPN subnet'
Assert-RuleField $allow '(?m)^Program:\s+C:\\Program Files\\Docker\\Docker\\resources\\com\.docker\.backend\.exe\s*$' 'allow must be scoped to Docker backend'
Assert-RuleField $allow '(?m)^Action:\s+Allow\s*$' 'VPN rule must allow'

Assert-RuleField $blockV4 ('(?m)^RemoteIP:\s+' + [regex]::Escape(($policy.BlockIPv4 -join ',')) + '\s*$') 'IPv4 block ranges must exclude only VPN and loopback'
Assert-RuleField $blockV4 '(?m)^Action:\s+Block\s*$' 'non-VPN IPv4 rule must block'
Assert-RuleField $blockV6 '(?m)^RemoteIP:\s+(?=[^\r\n]*::/1)(?=[^\r\n]*8000::/1)[^\r\n]+$' 'IPv6 block ranges must cover both halves'
Assert-RuleField $blockV6 '(?m)^Action:\s+Block\s*$' 'IPv6 rule must block'

$listeners = @(Get-NetTCPConnection -LocalPort 3775 -State Listen -ErrorAction SilentlyContinue)
if ($listeners.Count -gt 0) {
    $published = @(& docker.exe ps --filter 'label=devcontainer.workspace=015' --format '{{.Ports}}' 2>&1)
    if ($LASTEXITCODE -ne 0) {
        throw 'Cannot verify whether the existing TCP 3775 listener belongs to project 015.'
    }
    if (($published -join "`n") -notmatch '0\.0\.0\.0:3775->3773/tcp') {
        throw 'Host TCP 3775 is already occupied by a process other than the existing project 015 devcontainer.'
    }
}

Write-Output 'PASS: project 015 T3 host firewall and port boundary verified.'
