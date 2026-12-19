@echo off
rem Libera memoria, limpa caches e otimiza os apps da TV da sala (seguro; nada e apagado).
call "%~dp0ambiente.bat"
"%ADB%" connect %TV_SALA%
"%ADB%" -s %TV_SALA% shell "dumpsys meminfo | grep -E 'Free RAM|Used RAM'"
"%ADB%" -s %TV_SALA% shell "am force-stop com.android.vending; am kill-all; pm trim-caches 999G"
"%ADB%" -s %TV_SALA% shell cmd package bg-dexopt-job
"%ADB%" -s %TV_SALA% shell "dumpsys meminfo | grep -E 'Free RAM|Used RAM'"
pause
