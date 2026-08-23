Markdown
# ToanFocus - Pomodoro Gamified Focus Hub

A desktop application designed to supercharge productivity by merging the proven Pomodoro technique with RPG-style gamification and immersive "Chill Zone" environments. Built with React, Vite, and Tauri for a native macOS experience.

## 🧠 The Psychology Behind the App

This application leverages behavioral psychology to turn procrastination into motivation:

*   **Positive Reinforcement & Variable Ratio Schedule:** Instead of just checking off a box, completing a focus session rewards the user with "Gacha Tickets" and Coins. Opening Card Packs provides randomized rewards (variable ratio), triggering dopamine release similar to a game, which builds a habit loop for studying.
*   **The Zeigarnik Effect:** Uncompleted tasks cause cognitive tension. The integrated Task Management system helps offload this mental burden, allowing for deeper focus.
*   **Visual Progression:** The "Leaderboard & Journey Diary" (Heatmap) visualizes daily consistency. Building a visual "streak" creates an aversion to breaking the chain, encouraging daily practice.
*   **Flow State Induction:** The "Chill Zone" features customizable background videos and ambient Lofi music. This creates a dedicated digital environment that signals the brain it's time to enter a state of deep work (Flow).

## ✨ Key Features

*   **Gamified Pomodoro Timer:** 
    *   Customizable work/break intervals.
    *   Hard-coded layout preventing UI shifts.
    *   "Cancel/Reset" functionality built-in for flexible time management.
*   **Smart Task Manager:** 
    *   Scrollable, isolated task list that doesn't break the layout.
    *   Categorize tasks (All, In Progress, Done).
*   **Reward System (Card Packs & Inventory):** 
    *   Earn tickets by completing Pomodoro sessions.
    *   Open digital Card Packs to collect items, XP, and coins.
    *   Manage collected items in a built-in Inventory UI.
*   **Immersive Chill Zone:** 
    *   Local media playback (`video_default.mp4`, `music_default.mp3`).
    *   Customizable background opacity slider (0% to 100%) for optimal text readability.
*   **Local Storage Data:** 
    *   All user progress, inventory, and task data are stored locally for privacy and offline capability.

## 🛠️ Tech Stack

*   **Frontend:** React 18, Vite
*   **Styling:** Tailwind CSS
*   **Desktop Framework:** Tauri (Rust)
*   **State Management:** React Hooks & LocalStorage

## 🚀 Installation & Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18 or higher)
*   [Rust](https://www.rust-lang.org/) (Required for Tauri build)
*   macOS build dependencies (Xcode Command Line Tools)

### Run Locally (Development)

1. Clone the repository:
   ```bash
   git clone https://github.com/ttoan666/Focus-app
   cd toanfocus-app
Install dependencies:

Bash
npm install
Add default media files:
Place your video_default.mp4 and music_default.mp3 inside the /public directory.

Run the web environment:

Bash
npm run dev
Build for macOS (.dmg)
Generate the application icon (requires app-icon.png in the root folder):

Bash
npx tauri icon app-icon.png
Build the web assets:

Bash
npm run build
Package the Tauri application:

Bash
npx tauri build
The final .dmg installer will be located in src-tauri/target/release/bundle/dmg/.

📂 Project Structure
Plaintext
├── public/                 # Static assets (video_default.mp4, music_default.mp3)
├── src/                    # React frontend source code
│   ├── components/         # Reusable UI components (Timer, TaskList, CardPack, etc.)
│   ├── App.jsx             # Main application layout
│   └── index.css           # Tailwind entry point
├── src-tauri/              # Tauri backend configuration (Rust)
│   ├── tauri.conf.json     # App identifier, window controls, build scripts
│   └── src/                # Rust backend logic
├── package.json            # Node dependencies
└── vite.config.ts          # Vite configuration