@echo off
set PATH=%PATH%;C:\Program Files\nodejs
%NodeExe% "%~dp0node_modules\.bin\tsc" && %NodeExe% "%~dp0node_modules\.bin\vite" build
