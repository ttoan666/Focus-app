# TFocus

A macOS focus timer with a task list, ambient scenes and a study journal. TFocus uses React 19, TypeScript, Vite, Tailwind CSS v4, Motion and Tauri v2. Tasks, study progress, rewards and media preferences are stored on this device.

## Use TFocus

- Select a task and start a focus session. The session summary shows time and rewards, with options to take a break or open a reward pack.
- Open **Không gian học → Thư viện media** to pick a file, drop a file or paste a direct media URL. Local imports are copied into the app's WebView storage. A failed video falls back to the scene gradient. Failed music falls back to silence, with a retry control.
- Open **Tiến trình** to see study time by week, sessions per task, quests and milestones. **Phần thưởng** opens the card pack, gift inventory and shop.
- Enable automatic Zen or disable UI sounds in **Cài đặt**.

| Shortcut | Action |
|---|---|
| `⌘⇧F` | Toggle Zen |
| `⌘↵` | Start or pause the timer |
| `⌘N` | Focus the new-task field |
| `Esc` | Close the current dialog or leave Zen |

## Develop and package

Use a Node version supported by the Vite dependencies, Rust and the Xcode command-line tools.

```sh
npm ci
npm run dev
npm run lint
npm run build
npx tauri dev
npx tauri build --bundles app,dmg
```

On macOS, the app and disk image are generated under `src-tauri/target/release/bundle/`. Keep the bundle identifier `com.toanfocus.app` when packaging an in-place update so TFocus can reopen the existing WebView data.
