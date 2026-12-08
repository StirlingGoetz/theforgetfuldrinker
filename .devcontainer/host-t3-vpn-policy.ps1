function Format-T3IPv4([long]$Number) {
    return ((24, 16, 8, 0 | ForEach-Object { ($Number -shr $_) -band 255 }) -join '.')
}

function Get-T3VpnPolicy {
    param([string]$Cidr)
    if (-not $PSBoundParameters.ContainsKey('Cidr')) {
        $config = Join-Path $env:LOCALAPPDATA 'Project015/t3-vpn-cidr.txt'
        if (-not (Test-Path -LiteralPath $config -PathType Leaf)) {
            throw 'Save the operator VPN subnet in Project015/t3-vpn-cidr.txt under LocalAppData first.'
        }
        $Cidr = (Get-Content -LiteralPath $config -Raw -ErrorAction Stop).Trim()
    }
    if ($Cidr -cnotmatch '\A(10|172|192)\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.0/24\z') {
        throw 'Expected a canonical private IPv4 /24 network address.'
    }
    $first, $second, $third = [int]$Matches[1], [int]$Matches[2], [int]$Matches[3]
    if ($second -gt 255 -or $third -gt 255 -or
        ($first -eq 172 -and ($second -lt 16 -or $second -gt 31)) -or
        ($first -eq 192 -and $second -ne 168)) {
        throw 'Expected a subnet inside an RFC 1918 IPv4 range.'
    }
    $start = [long]$first * 16777216 + $second * 65536 + $third * 256
    $before = Format-T3IPv4 ($start - 1)
    $after = Format-T3IPv4 ($start + 256)
    $blocks = if ($first -lt 127) {
        "0.0.0.0-$before", "$after-126.255.255.255", '128.0.0.0-255.255.255.255'
    } else {
        '0.0.0.0-126.255.255.255', "128.0.0.0-$before", "$after-255.255.255.255"
    }
    [pscustomobject]@{ Cidr = $Cidr; BlockIPv4 = $blocks }
}
