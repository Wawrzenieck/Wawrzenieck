# Baixa o projeto TV Launcher do GitHub para D:\Code\Software\TV Launcher
# e junta os arquivos que so existem neste PC (chave de assinatura, fundo da tela de Natal, scripts antigos).
param([string]$Commit = "ccr-b9f04522-9pg6af", [string]$Destino = "D:\Code\Software\TV Launcher")
$ErrorActionPreference = "Stop"
$pt = Join-Path $env:USERPROFILE "platform-tools"
$tmp = Join-Path $env:TEMP "tv-launcher-$Commit"
New-Item -ItemType Directory -Force -Path $Destino, $tmp | Out-Null

Write-Host "Baixando o projeto..."
$zip = Join-Path $tmp "repo.zip"
Invoke-WebRequest "https://codeload.github.com/wawrzenieck/wawrzenieck/zip/$Commit" -OutFile $zip -UseBasicParsing
Expand-Archive $zip -DestinationPath $tmp -Force
$origem = Get-ChildItem $tmp -Directory | Where-Object { Test-Path (Join-Path $_.FullName "tv-launcher") } | Select-Object -First 1
# Os enderecos e caminhos deste PC (scripts\ambiente.bat) ficam como estao.
$amb = Join-Path $Destino "scripts\ambiente.bat"; $guardado = $null
if (Test-Path $amb) { $guardado = [IO.File]::ReadAllBytes($amb) }
Copy-Item (Join-Path $origem.FullName "tv-launcher\*") $Destino -Recurse -Force
if ($guardado) { [IO.File]::WriteAllBytes($amb, $guardado) }

Write-Host "Juntando os arquivos deste PC..."
$ks = Join-Path $pt "freemytv.keystore"
if (Test-Path $ks) { Copy-Item $ks (Join-Path $Destino "chaves\freemytv.keystore") -Force; "  chave de assinatura: ok" }
else { "  ATENCAO: nao achei $ks. Sem ela as versoes novas nao instalam por cima das atuais." }
$bg = Join-Path $pt "natal-bg"
if (Test-Path $bg) { Copy-Item (Join-Path $bg "*") (Join-Path $Destino "tv-sala-fundo") -Recurse -Force; "  fundo da tela de Natal: ok" }
$antigos = Join-Path $Destino "scripts\antigos"
New-Item -ItemType Directory -Force -Path $antigos | Out-Null
Get-ChildItem -Path (Join-Path $pt "*") -File -Include *.ps1, *.bat -ErrorAction SilentlyContinue | Copy-Item -Destination $antigos -Force
"  scripts antigos: ok"

Remove-Item $tmp -Recurse -Force
Write-Host ""
Write-Host "Pronto: $Destino"
Write-Host "Leia o README.md de la para compilar e instalar."
