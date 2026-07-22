# Publishing To GitHub

This folder is meant to be the clean repository content.

From `C:\Users\Admin\Documents\New project`:

```powershell
git add jellyfin-web-restore-kit
git commit -m "Add Jellyfin web restore kit"
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin master
```

If the repository already has an `origin`, skip `git remote add` or update it:

```powershell
git remote set-url origin https://github.com/YOUR_USER/YOUR_REPO.git
```

Recommended repo name:

```text
jellyfin-web-restore-kit
```

