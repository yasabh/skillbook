# Desktop apps: versions and names

Read with `SKILL.md` when a desktop app (Wails, Electron, any installer) gets a
version, a release or a name. MUST/NEVER = hard rule; SHOULD = default.

- MUST: SemVer `X.Y.Z` set in one place (e.g. `wails.json` productVersion); a release
  is a git tag `vX.Y.Z`. The UI shows `vX.Y`; hover shows `X.Y.Z · build <sha>`.
- File names follow each OS: Windows PascalCase without spaces
  (`<Name>.exe`, installer `<Name>-X.Y.Z-setup.exe`, uninstaller
  `uninstall.exe`); macOS `Display Name.app`. The version goes only in the installer
  name, NEVER in the exe or the install folder.
- The display name is what users search for (company + purpose), not the repo's code
  name.
- NEVER rename internal IDs on a rebrand (keychain service, network adapter, log dir):
  stored keys and OS rules hang on them.
- Sign only on `main`, with a runner scoped to the repo; PR builds stay unsigned.
- NSIS: per-user data (WebView2 in %APPDATA%) needs `SetShellVarContext current`;
  the all-users context points $AppData at ProgramData.
- NSIS: check the app is closed at the start of the install and uninstall Sections, NOT in
  `.onInit` (the user can open the app while the first page waits); in silent mode wait, don't ask.
