$ErrorActionPreference = 'Stop'

$ruleNames = @(
    'ForgetfulDrinker-T3-VPN-Allow-TCP-3775'
    'ForgetfulDrinker-T3-NonVPN-Block-TCP-3775-IPv4'
    'ForgetfulDrinker-T3-Block-TCP-3775-IPv6'
)

if (Get-NetFirewallRule -Name $ruleNames -ErrorAction SilentlyContinue) {
    throw 'A planned project 015 T3 firewall rule already exists; refusing to overwrite it.'
}

$createdNames = @()
try {
    New-NetFirewallRule `
        -Name 'ForgetfulDrinker-T3-VPN-Allow-TCP-3775' `
        -DisplayName 'ForgetfulDrinker T3 VPN Allow (TCP 3775)' `
        -Description 'Allow project 015 T3 through Docker only from ASUS OpenVPN clients.' `
        -Direction Inbound `
        -Action Allow `
        -Enabled True `
        -Profile Any `
        -Protocol TCP `
        -LocalPort 3775 `
        -RemoteAddress '10.8.0.0/24' `
        -Program 'C:\Program Files\Docker\Docker\resources\com.docker.backend.exe' `
        -EdgeTraversalPolicy Block `
        -ErrorAction Stop | Out-Null
    $createdNames += 'ForgetfulDrinker-T3-VPN-Allow-TCP-3775'

    New-NetFirewallRule `
        -Name 'ForgetfulDrinker-T3-NonVPN-Block-TCP-3775-IPv4' `
        -DisplayName 'ForgetfulDrinker T3 Block Non-VPN IPv4 (TCP 3775)' `
        -Description 'Block project 015 T3 TCP 3775 from non-VPN IPv4 sources, retaining loopback.' `
        -Direction Inbound `
        -Action Block `
        -Enabled True `
        -Profile Any `
        -Protocol TCP `
        -LocalPort 3775 `
        -RemoteAddress '0.0.0.0-10.7.255.255','10.8.1.0-126.255.255.255','128.0.0.0-255.255.255.255' `
        -EdgeTraversalPolicy Block `
        -ErrorAction Stop | Out-Null
    $createdNames += 'ForgetfulDrinker-T3-NonVPN-Block-TCP-3775-IPv4'

    New-NetFirewallRule `
        -Name 'ForgetfulDrinker-T3-Block-TCP-3775-IPv6' `
        -DisplayName 'ForgetfulDrinker T3 Block IPv6 (TCP 3775)' `
        -Description 'Block IPv6 access to project 015 T3 TCP 3775.' `
        -Direction Inbound `
        -Action Block `
        -Enabled True `
        -Profile Any `
        -Protocol TCP `
        -LocalPort 3775 `
        -RemoteAddress '::/1','8000::/1' `
        -EdgeTraversalPolicy Block `
        -ErrorAction Stop | Out-Null
    $createdNames += 'ForgetfulDrinker-T3-Block-TCP-3775-IPv6'

    Write-Output 'PASS: project 015 T3 firewall boundary installed.'
}
catch {
    foreach ($createdName in $createdNames) {
        Remove-NetFirewallRule -Name $createdName -ErrorAction SilentlyContinue
    }
    throw
}
