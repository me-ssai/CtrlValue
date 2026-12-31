# Store the demo's Cloudflare tunnel token in Key Vault as ctrlvalue-tunnel-token.
# Paste it at the hidden prompt. It is never shown or logged. Then run deploy.cmd again.
#   powershell -NoProfile -ExecutionPolicy Bypass -File deploy\vm\set-tunnel-token.ps1
$ErrorActionPreference = 'Stop'
$line = Get-Content (Join-Path $PSScriptRoot 'vm.env') | Where-Object { $_ -like 'KEY_VAULT=*' }
$vault = ($line -split '=', 2)[1].Trim()
if (-not $vault) { throw 'KEY_VAULT is not set in vm.env' }

$secure = Read-Host 'Paste the tunnel token (eyJ...)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
if (-not $value.Trim()) { throw 'Empty token' }
$value = ($value.Trim() -split '\s+')[-1]   # also accepts the whole "cloudflared ... <token>" line

$tmp = [IO.Path]::GetTempFileName()   # in the user's own temp folder
try {
    [IO.File]::WriteAllText($tmp, $value)
    az keyvault secret set --vault-name $vault --name ctrlvalue-tunnel-token --file $tmp --encoding utf-8 --output none
    if ($LASTEXITCODE -ne 0) { throw 'Could not store the token' }
    Write-Host 'Stored ctrlvalue-tunnel-token'
} finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
