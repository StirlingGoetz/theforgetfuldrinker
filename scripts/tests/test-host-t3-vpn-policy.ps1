# Windows-side policy regression. This only evaluates the pure range function.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../../.devcontainer/host-t3-vpn-policy.ps1')

function ConvertTo-IntegerAddress([string]$Address) {
    [long]$value = 0
    foreach ($octet in [Net.IPAddress]::Parse($Address).GetAddressBytes()) {
        $value = 256 * $value + $octet
    }
    return $value
}

foreach ($subnet in '10.12.34.0/24', '172.16.4.0/24', '192.168.25.0/24') {
    $policy = Get-T3VpnPolicy -Cidr $subnet
    if ($policy.Cidr -ne $subnet -or $policy.BlockIPv4.Count -ne 3) { throw 'Unexpected policy shape' }
    $start = ConvertTo-IntegerAddress ($subnet.Split('/')[0])
    $segments = @(
        [pscustomobject]@{ Start = $start; End = $start + 255 }
        [pscustomobject]@{ Start = 2130706432L; End = 2147483647L }
        foreach ($range in $policy.BlockIPv4) {
            $low, $high = $range.Split('-')
            [pscustomobject]@{ Start = ConvertTo-IntegerAddress $low; End = ConvertTo-IntegerAddress $high }
        }
    )
    [long]$next = 0
    foreach ($segment in ($segments | Sort-Object Start)) {
        if ($segment.Start -ne $next -or $segment.End -lt $next) { throw 'Overlapping or missing IPv4 range' }
        $next = $segment.End + 1
    }
    if ($next -ne 4294967296L) { throw 'Incomplete IPv4 coverage' }
}

foreach ($invalid in '', '0.0.0.0/0', '127.0.0.0/24', '172.32.0.0/24', '192.169.1.0/24', '10.300.0.0/24', '10.12.34.7/24', '10.12.34.0/16', '10.01.0.0/24') {
    $rejected = $false
    try { $null = Get-T3VpnPolicy -Cidr $invalid } catch { $rejected = $true }
    if (-not $rejected) { throw 'An invalid subnet was accepted' }
}
Write-Output 'PASS: three complete IPv4 partitions and nine invalid subnet cases'
