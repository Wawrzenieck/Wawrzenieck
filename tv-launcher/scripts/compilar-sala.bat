@echo off
call "%~dp0ambiente.bat"
if not exist "%RAIZ%\chaves\freemytv.keystore" (
  echo Falta chaves\freemytv.keystore. Sem ela a versao nova nao instala por cima da atual.
  pause
  exit /b 1
)
"%GITBASH%" "%~dp0compilar.sh" sala "%JAVA_HOME%" "%ANDROID_HOME%" "%RAIZ%"
pause
