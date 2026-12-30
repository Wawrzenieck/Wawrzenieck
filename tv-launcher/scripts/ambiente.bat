@echo off
rem Caminhos e enderecos usados pelos outros scripts. Ajuste aqui (copiar-para-o-pc.ps1 nao mexe neste arquivo no PC).
rem JDK e Android SDK: scripts\baixar-ferramentas.ps1 baixa os dois para D:\Android
set "JAVA_HOME=D:\Android\jdk-17"
set "ANDROID_HOME=D:\Android"
set "GITBASH=C:\Program Files\Git\bin\bash.exe"
rem IP:porta da TV da sala e do box (mudam a cada conexao no hotspot)
set "TV_SALA=0.0.0.0:5555"
set "TV_BOX=0.0.0.0:5555"
rem adb: o do SDK, ou o que ja existe em platform-tools
set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"
if not exist "%ADB%" set "ADB=%USERPROFILE%\platform-tools\adb.exe"
set "RAIZ=%~dp0.."
