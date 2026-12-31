@echo off
rem Build the demo API and site into deploy\vm\dist. Nothing is built on the VM.
setlocal
cd /d "%~dp0"
if exist dist rmdir /s /q dist
dotnet publish ..\..\backend\src\CtrlValue.Api -c Release -r linux-x64 --self-contained false -o dist\api --nologo -v quiet || exit /b 1
pushd ..\..\frontend\ctrlvalue
if not exist node_modules (call npm ci || exit /b 1)
call npx ng build --configuration demo --output-path "%~dp0dist\site" || exit /b 1
popd
move dist\site\browser dist\web >nul || exit /b 1
rmdir /s /q dist\site
echo Built dist\api and dist\web
