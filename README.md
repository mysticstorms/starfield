# Starfield on GitHub

Two folders, two repositories:

| Folder | Repository | Who can see it |
| --- | --- | --- |
| `starfield` | Public | Anyone. It's the app, cats and term dates, with no courses in it |
| `starfield-data` | Private | Only you. It's your planner |

Do this part on your laptop.

## 1. The private one

1. On github.com, press +, then New repository. Name it `starfield-data` and choose **Private**. Create it.
2. Choose "uploading an existing file", drag in `planner.json` from the `starfield-data` folder, and press Commit changes.

## 2. The app

1. Make another new repository named `starfield` and choose **Public**.
2. Choose "uploading an existing file". Open the `starfield` folder, select everything **inside** it and drag it in. Wait for all 98 files, then press Commit changes.
3. Go to Settings, then Pages. Under Branch choose `main` and `/ (root)`, then Save.
4. After a minute or two the app is at `https://YOUR-NAME.github.io/starfield/`

## 3. Connect each device

1. Open that address and tap "Not connected" under the date.
2. Follow "Get a key" on that screen. On GitHub, pick **only** `starfield-data`, and check that Contents says Read and write.
3. Paste the key and press Connect. Your courses appear.

Make a separate key on each device. The key page suggests 180 days, which lasts past the end of term. When a key stops working the app tells you, and your planner stays on the device until you add a new one.

## 4. Install it on your Samsung

Open the address in Chrome, then the menu (three dots), "Add to Home screen", "Install". Connect it as above.

## Good to know

- The app saves on the device first, then to GitHub about 4 seconds after your last change. It looks for other devices' changes every 30 seconds while open.
- If two devices changed different things, both are kept. If they changed the very same detail, the one that syncs last wins.
- Backups: open `planner.json` in the private repository and press History. Every save is there.
- Never put a key in either repository or in a chat. To cancel one: GitHub Settings, Developer settings, Personal access tokens, Fine-grained tokens.
- All your GitHub Pages sites share one address, so only host code you trust on that account. Code on another of your pages could read the key.
- Term and college dates are at the top of `planner.js`.
- If you change a picture, raise the number in `starfield-v1` in `sw.js`, so your devices fetch it.
