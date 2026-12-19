@echo off
call "%~dp0ambiente.bat"
"%ADB%" connect %TV_BOX%
"%ADB%" -s %TV_BOX% install -r "%RAIZ%\tv-box-sogra\NatalHome.apk"
"%ADB%" -s %TV_BOX% shell input keyevent KEYCODE_HOME
pause
