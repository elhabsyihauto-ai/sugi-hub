; Menghapus aplikasi ikut menghapus tanda "menyala bersama Windows". Saat memperbarui, tandanya dibiarkan.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.suhudigital.sugiparalel"
  ${endIf}
!macroend
