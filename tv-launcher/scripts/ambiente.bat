@echo off
rem Caminhos e enderecos usados pelos outros scripts. Ajuste aqui.
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-17"
set "ANDROID_HOME=C:\Android"
set "GITBASH=C:\Program Files\Git\bin\bash.exe"
rem IP:porta da TV da sala e do box (mudam a cada conexao no hotspot)
set "TV_SALA=10.136.32.51:5555"
set "TV_BOX=0.0.0.0:5555"
rem adb: o do SDK, ou o que ja existe em platform-tools
set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"
if not exist "%ADB%" set "ADB=%USERPROFILE%\platform-tools\adb.exe"
set "RAIZ=%~dp0.."
