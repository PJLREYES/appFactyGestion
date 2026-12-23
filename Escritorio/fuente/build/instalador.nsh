; AppLucia - pasos propios del instalador (NSIS, electron-builder)
; Solo instala la VENTANA de escritorio. La aplicacion y los datos siguen en C:\AppLucia y no se tocan.

!macro customInstall
  IfFileExists "C:\AppLucia\AppLucia.html" alAppOk alAppFalta
  alAppFalta:
    MessageBox MB_ICONINFORMATION|MB_OK "No se ha encontrado C:\AppLucia\AppLucia.html.$\r$\n$\r$\nLa ventana de escritorio se ha instalado igualmente. La primera vez que la abras te pedira la carpeta que contiene AppLucia.html." /SD IDOK
  alAppOk:
!macroend

!macro customUnInstall
  ; Los datos de la carpeta C:\AppLucia NO se borran nunca al desinstalar.
!macroend
