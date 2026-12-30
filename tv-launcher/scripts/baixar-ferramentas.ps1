# Baixa as ferramentas para compilar (JDK 17 e Android SDK), portateis, em D:\Android. Nao instala nada no Windows.
param([string]$Destino = "D:\Android")
$ErrorActionPreference = "Stop"; $ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$tmp = Join-Path $Destino "tmp"
New-Item -ItemType Directory -Force -Path $tmp, "$Destino\build-tools", "$Destino\platforms" | Out-Null

if (-not (Test-Path "$Destino\jdk-17\bin\javac.exe")) {
  $rel = Invoke-RestMethod "https://api.github.com/repos/adoptium/temurin17-binaries/releases/latest" -Headers @{ "User-Agent" = "tv-launcher" }
  $z = $rel.assets | Where-Object { $_.name -like "OpenJDK17U-jdk_x64_windows_hotspot_*.zip" } | Select-Object -First 1
  $s = $rel.assets | Where-Object { $_.name -eq "$($z.name).sha256.txt" } | Select-Object -First 1
  "JDK: $($z.name)"
  Invoke-WebRequest $z.browser_download_url -OutFile "$tmp\jdk.zip" -UseBasicParsing
  Invoke-WebRequest $s.browser_download_url -OutFile "$tmp\jdk.sha" -UseBasicParsing
  $quer = ((Get-Content "$tmp\jdk.sha" -Raw) -split "\s+")[0]
  if ((Get-FileHash "$tmp\jdk.zip" -Algorithm SHA256).Hash -ne $quer) { throw "JDK: soma SHA-256 nao confere" }
  Expand-Archive "$tmp\jdk.zip" "$tmp\jdk" -Force
  Move-Item (Get-ChildItem "$tmp\jdk" -Directory | Select-Object -First 1).FullName "$Destino\jdk-17"
}
"JDK ok"

$xml = [xml](Invoke-WebRequest "https://dl.google.com/android/repository/repository2-3.xml" -UseBasicParsing).Content
function Pacote($caminho, $pasta) {
  if (Test-Path $pasta) { return }
  $p = $xml.SelectNodes("//*[local-name()='remotePackage']") | Where-Object { $_.path -eq $caminho } | Select-Object -First 1
  $a = $p.archives.archive | Where-Object { -not $_.'host-os' -or $_.'host-os' -eq "windows" } | Select-Object -First 1
  $url = "https://dl.google.com/android/repository/" + $a.complete.url
  $sum = if ($a.complete.checksum.'#text') { $a.complete.checksum.'#text' } else { $a.complete.checksum }
  "$caminho : $($a.complete.url)"
  Invoke-WebRequest $url -OutFile "$tmp\p.zip" -UseBasicParsing
  if ((Get-FileHash "$tmp\p.zip" -Algorithm SHA1).Hash -ne $sum) { throw "${caminho}: soma SHA-1 nao confere" }
  if (Test-Path "$tmp\p") { Remove-Item "$tmp\p" -Recurse -Force }
  Expand-Archive "$tmp\p.zip" "$tmp\p" -Force
  Move-Item (Get-ChildItem "$tmp\p" -Directory | Select-Object -First 1).FullName $pasta
}
Pacote "build-tools;34.0.0" "$Destino\build-tools\34.0.0"
Pacote "platforms;android-34" "$Destino\platforms\android-34"
Remove-Item $tmp -Recurse -Force
"PRONTO"
