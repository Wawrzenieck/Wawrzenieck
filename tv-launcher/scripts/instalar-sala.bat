@echo off
call "%~dp0ambiente.bat"
"%ADB%" connect %TV_SALA%
"%ADB%" -s %TV_SALA% install -r "%RAIZ%\tv-sala\FreeMyTV.apk"
rem A TCL bloqueia o inicio automatico de apps novos; sem isto a tela inicial nao abre sozinha.
"%ADB%" -s %TV_SALA% shell appops set io.freemytv APP_AUTO_START allow
"%ADB%" -s %TV_SALA% shell input keyevent KEYCODE_HOME
pause
