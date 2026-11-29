# Takibi Note

[日本語](README.md) ｜ **English**

A planner app you use while gazing at a starry sky and a campfire.
It combines a to-do list, calendar, notes, goals and a Pomodoro timer, and the campsite slowly grows as you get things done.
It is designed for an iPhone in landscape, propped up on your desk.

> The app's interface is in **Japanese only**. The screenshots below show the Japanese UI.

![Today screen](docs/images/today.webp)

**▶ Open the app: <https://abmilin.github.io/takibi-note/>**
(On iPhone, adding it to your Home Screen is recommended → [Using it on iPhone](#using-it-on-iphone))

- **Free, no sign-up**: no login or account needed
- **Your data stays on your device**: there is no server, and your records are never sent anywhere
- **Works offline**: once opened, it works without a connection

---

## Contents

- [Screenshots](#screenshots)
- [Using it on iPhone](#using-it-on-iphone)
- [Features](#features)
- [How XP works](#how-xp-works)
- [Security by design](#security-by-design)
- [For developers](#for-developers)
- [Known limitations](#known-limitations)

---

## Screenshots

The tasks and events in the screenshots are sample data.

| | |
|---|---|
| ![Calendar](docs/images/calendar.webp)<br>**Calendar**: month, week and day views showing events, to-dos, notes and Pomodoros together | ![To-do](docs/images/todo.webp)<br>**To-do**: organized by color-coded category, effort, place and goal |
| ![Timer](docs/images/timer.webp)<br>**Pomodoro**: a large timer shown over the scenery while you work | ![Break](docs/images/break.webp)<br>**Break time**: toast a marshmallow over the fire or go fishing in the stream |
| ![Goals](docs/images/goal.webp)<br>**Goals**: days left until the deadline and progress of linked to-dos | ![Review](docs/images/review.webp)<br>**Review**: the campfire writes you a letter about your week |
| ![Camp](docs/images/camp.webp)<br>**Camp**: level, streak and tonight's sky | ![Night sky](docs/images/scene-night.webp)<br>**Scenery only**: watch shooting stars and visiting animals |
| ![Sunset](docs/images/scene-sunset.webp)<br>**The sky follows the clock**: dawn, day, sunset and night | ![Rain](docs/images/scene-rain.webp)<br>**Weather**: it rains now and then |
| ![Christmas](docs/images/scene-christmas.webp)<br>**Seasonal events**: Christmas, New Year, Tanabata and more | |

---

## Using it on iPhone

### Add it to your Home Screen (recommended)

1. Open <https://abmilin.github.io/takibi-note/> in **Safari** on your iPhone
2. Tap the **Share** button (the square with an arrow)
3. Tap **Add to Home Screen**
4. From then on, open it from the icon on your Home Screen
5. Turn your iPhone sideways

### Why add it to your Home Screen?

- **More screen space**: Safari's address and tab bars disappear, and it opens full screen like a regular app
- **Your data is safer**: if you only use it in Safari and don't open it for several days, iOS may delete the site's data. Apps added to the Home Screen are not subject to this
- **Quick to open, works offline**: one tap from the icon, even without a connection

### Things to keep in mind

- **The Home Screen app and Safari keep separate data.** To-dos added in Safari won't appear in the Home Screen app
- **Removing the icon from your Home Screen may also delete your data.** Export a backup first (Settings → Export backup)
- **It does not sync between devices** such as an iPhone and a Mac. To move to a new device, export a backup and import it there

---

## Features

### Layout

- **Left menu**: Today, Timer, To-do, Calendar, Notes, Goals, Camp, Review, Settings, plus Search, Bedtime and Scenery
  - On short screens (such as an iPhone in landscape), the buttons keep an easy-to-tap size and the menu scrolls vertically. "⌃" and "⌄" appear at the edges when there is more to see
- **Right panel**: the screen for the selected feature
- **Center**: the campfire scene (it reacts when you touch it)
- **Top**: a small timer, so you can start a Pomodoro or check the time left from any screen
- **Scenery only**: hides the menu and panel so you can just enjoy the view
- In portrait, the app asks you to turn your iPhone sideways

### Today

- **Greeting**: changes with the time of day
- Choose your **energy level** (low, normal, high) and **where you are** (home or library), and it picks **one task to do now** from today's list
  - On low-energy days, it only suggests light tasks
  - "Pick another" shows a different candidate
  - Start it right away with a Pomodoro, or mark it done
- **Write what you did today**: a quick one-line note
- **Getting ready to go out**: a checklist of steps before leaving home (get dressed, pack your bag, …). Finishing all of them earns XP
- **Today's habits**: check them off right there
- **Upcoming goals**: goals with close deadlines and the days left
- **Today's camp meal**: appears when you finish all of today's to-dos
- **On this day**: notes you wrote one month or one year ago pop up

### Timer (Pomodoro)

- Alternates focus and break periods. You can change the lengths of focus, short break and long break, and how often a long break comes (default: 25 min, 5 min, 15 min, every 4)
- **Start with a task** (optional)
- **Pause, finish early, or stop.** Breaks can be skipped
- Switch between a **digital and an analog clock**
- **Interruptions**: leaving for another app during focus time is counted as an interruption
- **Locking the screen doesn't throw it off**: the timer remembers when it ends, so the time left is correct when you come back
- **Keeps the screen on** while you work (can be turned off)
- Plays an **end sound** (bell, chime, wood or glass)
- Working at the library earns more XP

### To-do

- Tabs for **Today, This week, Not done and Done**
- Each task can have a **category** (with a color), **effort** (light or heavy), **place** (home or library), a **linked goal** and a note
- **Repeating tasks**: daily, weekly (choose the weekdays) or monthly, with an optional end date
- **Every task has a date.** When there are overdue tasks, the app offers to **carry them over to today**, move them to another day, or delete them (it's there to help you tidy up, not to blame you)
- **Categories** can be added, renamed, recolored (15 colors) and deleted. Tasks in a deleted category become uncategorized

### Calendar

- **Month, week and day** views, with a "Today" button to jump back
- **Events**: all-day, timed, multi-day (shown as bars in the category color), and repeating (daily, weekly, monthly)
- Alongside events, it shows **to-dos (open and done), notes, energy levels, Pomodoros, goal deadlines and habits** for each day
- **Filters** let you show only what you want (for example, only events or only Pomodoros)
- The **⤢** button in the top right expands the calendar

### Notes

- Write notes with a date and category
- **Bedtime reading list**: collect things you want to read before bed (papers, slides, …)

### Goals and habits

- **Goals**: set a name, deadline and category. Shows the progress of linked to-dos and the days left
  - Deadlines appear on the calendar as flag bars
  - When you achieve a goal, **fireworks** light up the night sky
- **Habits**: choose the weekdays (or every day) and check them off. Shows how many times you kept it up. You can also check them from the Today screen

### Camp

- **Levels and titles**: earning XP raises your level and gives you titles such as "Fire keeper" and "Star counter"
- **A growing campsite**: something new appears with each level (72 steps in total, about six months at a normal pace)
  - Camping gear: a woodpile, chair, lantern, telescope, guitar, bicycle and more
  - **A cat**: arrives at level 3. Its spot and pose change from day to day, and some days it isn't around
  - String lights: on the tent, in the trees, along the stream and more
  - More stars, more shooting stars, and the ability to make constellations
- **Rearrange your gear**: drag items anywhere you like
- **Make constellations**: connect stars with lines and name your own constellation
- **Streaks and rest tickets**: your streak grows on active days. You get two "rest tickets" per week that are used automatically on days off, so a little rest doesn't break your streak
- **Tonight's sky**: moon phase (moon age), season and meteor showers
- **Weather**: random (rain now and then), always clear, or rain
- **XP table**: the XP needed for each step
- **Collection**: badges (28 kinds), visitors, found items, camp meals, fish, marshmallows and wishes

### Review

- Browse week by week
- **Campfire diary**: the campfire writes you a letter about your week (Pomodoros, finished to-dos, library visits, visiting animals and more)
- **Energy levels** over the week
- **Time spent per category**
- **Activity grass**: the past 20 weeks of activity, shaded by amount

### Search, bedtime and reminders

- **Search**: find to-dos, events, notes, goals and your reading list by part of a word. Tap a result to open it
- **Bedtime**: a wind-down screen that appears after the time you set. Record today's energy level and what you did, and look at your reading list
- **Guide**: an introduction shown the first time you open the app (you can see it again from Settings)
- **Backup reminder**: lets you know when you haven't backed up for a while

### Scenery and play

- **The sky follows the clock**: dawn, day, sunset and night
- **A real moon and real meteor showers**: the moon phase is calculated from the actual moon age, and shooting stars increase during meteor showers. Occasionally there is an aurora
- **Weather**: raindrops and the sound of rain on rainy days
- **Seasonal events**: Christmas, New Year, Tanabata, Halloween, moon viewing (Tsukimi), and your birthday (set in Settings). Falling particles change with the season (cherry blossoms, autumn leaves, snow, …)
- **Touch the scenery**: the campfire, tent, lanterns, moon, stream, sky, cat, visitors and dropped items all react
- **Make a wish on a shooting star**: tap a shooting star while it's falling to write a wish. Mark it as "came true" later
- **The campfire talks**: now and then it says something. Its tone changes with your level (how close you are), and it comments on your numbers and the time of day. You can give it a name
- **Visitors**: a raccoon dog (tanuki), rabbit, hedgehog, fox, owl and deer come to visit
  - When they leave, they sometimes **drop something** (tap the glowing spot to pick it up)
  - Visitors who come often become friends and bring **gifts**
- **Break-time fun**
  - **Marshmallows**: toasted over the fire on every break. How well they turn out is up to luck
  - **Fishing**: tap the stream to fish. What you catch depends on the time, weather and season, and sizes are recorded
- **Camp meals**: appear when you finish all of the day's to-dos (about 250 kinds, including seasonal and birthday-only ones)
- **Flame colors**: unlock gold, blue, forest green, cherry blossom, rainbow and more by reaching levels and collecting badges

### Sound

- **Ambient sounds**: crackling firewood, shooting stars, wind, trees, flowing water and rain. Adjust each one and save your mix with a name
- The fire sounds from the left and the stream from the right (headphones recommended)
- **All sounds are generated by code**; no audio files are used
- Sounds fade out smoothly when you close the app
- You can choose whether sounds play in silent mode (supported iOS versions only)

### Settings

- Pomodoro lengths, clock style, font size, animation (normal / reduced)
- Keep screen on, which screen to open at launch, bedtime reminder time
- Sound (ambient, master volume, mix, end sound), weather, birthday, names for the campfire and the cat, flame color
- Manage categories, edit the steps for getting ready to go out
- **Export backup / Restore from backup** (a JSON file; on iPhone, use "Save to Files")

---

## How XP works

You earn XP for what you do, and the campsite grows. The numbers can be changed in `src/config/xp.ts`.

| Action | XP |
|---|---|
| One Pomodoro (per 25 minutes) | 10 |
| Finish a light task | 5 |
| Finish a heavy task | 15 |
| Write a note (up to 5 per day) | 2 |
| Check a habit | 3 |
| Finish all of the day's to-dos | 10 |
| Finish all steps for going out (once per day) | 10 |

- Working at the **library** gives **1.5×** XP for Pomodoros and tasks
- On **low-energy days**, tasks give **1.5×** XP (credit for pushing through a tough day)
- With a "typical day" (3 Pomodoros, 2 light tasks, 1 heavy task, 1 note), something new appears every 2 days at first and every 3 days toward the end, so everything is unlocked in about six months
- You can check the calculated values in the app under Camp → XP table

---

## Security by design

| What it does | Why |
|---|---|
| No server, no login, no external APIs | Removes any path for your information to leave your device |
| Data is stored only on the device (localStorage) | Only code goes to GitHub, never your records |
| Content-Security-Policy on the published site | Blocks scripts from other sites and any outgoing connections |
| No external images, sounds or fonts | Sounds are synthesized in code and the scene is drawn on a Canvas |
| Only React and Vite (plus TypeScript) as dependencies | Keeps the attack surface small |
| Dependabot (`.github/dependabot.yml`) | Notifies about updates and vulnerabilities in packages and GitHub Actions |
| Minimal GitHub Actions permissions | Only `contents: read` and what Pages needs to publish |
| `.env` and backup files in `.gitignore` | Prevents accidental commits |

On the repository side, secret scanning (push protection), no automatic workflow runs for pull requests from outside contributors, and a rule that blocks deleting or force-pushing to `main` are also enabled.

**A backup file contains all of your records. Do not commit it to GitHub.**

---

## For developers

### Requirements

- Node.js 20 or later (the LTS version from [nodejs.org](https://nodejs.org/), or `brew install node`)
- An editor such as VS Code

### Run it on a Mac

```bash
cd takibi-note
npm install        # first time only
npm run dev        # start the dev server
```

Open the `http://localhost:5173/` address shown in the terminal.
In Chrome's developer tools, set the screen size to an iPhone in landscape (for example, 852 × 393) to see something close to the real device.

To check the production build:

```bash
npm run build      # type check → build to dist/
npm run preview    # serve it at http://localhost:4173/
```

### Check it on an iPhone (same Wi-Fi)

```bash
npm run dev:phone
```

Open the `Network: http://192.168.x.x:5173/` address in Safari on your iPhone.

- **Only use this on a network you trust, such as your home Wi-Fi** (other devices on the same network can see it too). Stop it with `Ctrl + C` when you're done
- In this mode it can't run as a Home Screen app (that requires HTTPS)

### Publish with GitHub Pages (free)

1. Create a **public** repository on GitHub
2. Push this folder
   ```bash
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin https://github.com/<username>/takibi-note.git
   git push -u origin main
   ```
3. In the repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**
4. After a few minutes it is published at `https://<username>.github.io/takibi-note/` (you can follow the progress in the Actions tab)

After that, every push to `main` updates the site automatically.

### Updating from a new zip

> ⚠ Replacing the whole folder in Finder deletes the `.git` folder that connects it to GitHub. **Copy only the contents.**

1. Unzip it and rename the new folder to `takibi-note-new` (so you don't mix it up with your working folder)
2. Open a terminal in your usual `takibi-note` folder and check where you are and the state
   ```bash
   pwd          # make sure this is your usual folder
   git status   # "nothing to commit" means you're good
   ```
3. Copy only the contents over (adjust the path to where `takibi-note-new` is)
   ```bash
   cp -R ../takibi-note-new/. .
   ```
4. Check that it works
   ```bash
   npm install
   npm run dev
   ```
5. Review the changed files and publish
   ```bash
   git status
   git add .
   git commit -m "Describe the change"
   git push
   ```

- After merging a pull request on GitHub, run `git pull` on your Mac before working
- If `git push` is rejected, don't use `--force`; run `git pull` first

Data saved in the browser (to-dos, notes, …) carries over after updating.

### File structure

```
takibi-note/
├─ index.html                 entry HTML
├─ public/
│  ├─ manifest.webmanifest    Home Screen app settings
│  ├─ sw.js                   Service Worker for offline use
│  └─ icons/                  app icons
├─ docs/images/               README screenshots (not included in the app)
├─ src/
│  ├─ main.tsx                startup
│  ├─ App.tsx                 overall layout (view modes, menu)
│  ├─ hooks.ts                timer watcher, keep screen on, sound, notifications
│  ├─ styles.css              styles
│  ├─ types.ts                data types
│  ├─ config/                 ★ numbers and content you may want to tweak
│  │  ├─ xp.ts                  how XP is earned, how fast the campsite grows
│  │  ├─ unlocks.ts             gear, lights, stars and titles that unlock
│  │  ├─ badges.ts              badges
│  │  ├─ fun.ts                 visitors, found items, fish, camp meals, marshmallows
│  │  ├─ fireTalk.ts            campfire lines
│  │  ├─ fireColors.ts          flame colors
│  │  └─ defaults.ts            default settings, color choices
│  ├─ store/
│  │  ├─ store.ts               saving and loading data
│  │  └─ actions.ts             functions that change data (XP is awarded here)
│  ├─ lib/                    calculations (dates, repeats, moon age and meteor showers, weather, streaks, backup)
│  ├─ scene/                  background animation (Canvas)
│  │  ├─ Scene.ts               main draw loop, speech bubbles, visitors, fishing
│  │  ├─ fire.ts                campfire, sparks
│  │  ├─ items.ts               camping gear, tent, fishing rod
│  │  ├─ lights.ts              string lights
│  │  ├─ creatures.ts           visitors, cat, marshmallow
│  │  ├─ events.ts              seasonal decorations
│  │  └─ layout.ts              positions
│  ├─ audio/AudioEngine.ts    ambient and end sounds (synthesized with the Web Audio API)
│  ├─ components/             shared parts (left menu, icons, modals, …)
│  └─ features/               one folder per screen
│     ├─ today/                 Today, getting ready to go out
│     ├─ todo/                  To-do
│     ├─ calendar/              Calendar, events
│     ├─ memo/                  Notes, bedtime reading list
│     ├─ goal/                  Goals, habits
│     ├─ timer/                 Pomodoro
│     ├─ camp/                  Level, badges, constellations, collection, wishes
│     ├─ review/                Review, campfire diary, activity grass
│     ├─ settings/              Settings
│     └─ dialogs/               overdue, bedtime, guide, search
└─ .github/                   automatic publishing (Actions) and Dependabot
```

Visitors, found items, fish, camp meals and marshmallows live in `src/config/fun.ts`, campfire lines in `src/config/fireTalk.ts`, and flame colors in `src/config/fireColors.ts`. You can add to or change them there.

### Things to check on a real device

- [ ] It can be added to the Home Screen and opened
- [ ] The layout holds up in landscape (nothing under the notch or home indicator)
- [ ] The left menu scrolls and is easy to tap
- [ ] Turning it to portrait shows the "turn your iPhone sideways" message
- [ ] The screen doesn't dim while working (Settings → Keep screen on)
- [ ] The timer end sound plays (also check in silent mode)
- [ ] Ambient sounds play, the mix sliders work, and there's no pop when closing
- [ ] Setting the weather to rain shows raindrops and plays the rain sound
- [ ] After locking the screen and coming back, the time left is correct
- [ ] It opens in airplane mode (offline)
- [ ] The animation isn't too heavy and battery use is reasonable (if heavy, use "Animation: reduced")
- [ ] Exporting and then importing a backup restores everything

---

## Known limitations

- Data is per device and does not sync between an iPhone and a Mac (syncing would need a server, which this app intentionally avoids)
- Without a server, it can't send notifications (push notifications) while the app is closed
- iPhone browsers can't vibrate, so the timer only plays a sound when it ends
- Keeping the screen on and playing sound in silent mode may behave differently depending on the iOS version
- Meteor shower dates are approximate for each year
- The interface is in Japanese only
