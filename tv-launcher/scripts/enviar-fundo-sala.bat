@echo off
rem Envia o fundo e o icone do clima da tela de Natal para a TV (ficam fora do app).
call "%~dp0ambiente.bat"
set "DEST=/sdcard/Android/data/io.freemytv/files"
"%ADB%" connect %TV_SALA%
"%ADB%" -s %TV_SALA% push "%RAIZ%\tv-sala-fundo\natal-bg.jpg" %DEST%/natal-bg.jpg
"%ADB%" -s %TV_SALA% push "%RAIZ%\tv-sala-fundo\natal-weather.png" %DEST%/natal-weather.png
pause
