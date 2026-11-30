<p align="center">
  <img src="docs/images/icon.png" width="120" alt="Takibi Note icon">
</p>

<h1 align="center">Takibi Note</h1>

<p align="center"><a href="README.md">日本語</a> ｜ <b>English</b></p>

A planner app you use while gazing at a starry sky and a campfire.
It combines a to-do list, calendar, notes, goals and a Pomodoro timer, and the campsite slowly grows as you get things done.
It is designed for an iPhone in landscape, propped up on your desk.

> The app's interface is in **Japanese only**. The screenshots below show the Japanese UI.

![Today screen](docs/images/today.webp)

**▶ Open the app: <https://abmilin.github.io/takibi-note/>**
(On iPhone, adding it to your Home Screen is recommended → [Using it on iPhone](#using-it-on-iphone))

- **Free, no sign-up**: no login or account needed
- **Your data stays on your device**: there is no server, and your records are never sent anywhere (only if you turn on "Real weather" does the app send the location of the prefecture you chose to a weather service)
- **Works offline**: once opened, it works without a connection

## Why I made this

I needed to work on my graduation thesis, but I just couldn't get motivated at home.
So I made myself a planner I could use while watching a campfire, to make sitting down at my desk a little more inviting.

---

## Contents

- [Screenshots](#screenshots)
- [Using it on iPhone](#using-it-on-iphone)
- [Features](#features)
- [How XP works](#how-xp-works)
- [Security by design](#security-by-design)
- [Known limitations](#known-limitations)
- [Feedback and bug reports](#feedback-and-bug-reports)
- [Running it yourself](#running-it-yourself)
- [Credits and license](#credits-and-license)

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
| ![Christmas](docs/images/scene-christmas.webp)<br>**Seasonal events**: Christmas, New Year, Tanabata and more | ![Snow](docs/images/scene-snow.webp)<br>**Snow**: on winter nights, it sometimes snows |
| ![Rainbow](docs/images/scene-rainbow.webp)<br>**Rainbow**: appears when the rain stops | ![Morning omikuji](docs/images/omikuji.webp)<br>**Morning omikuji**: a fortune only for early risers |
| ![Burn](docs/images/burn.webp)<br>**Burn your worries**: what you write is never saved | ![Request](docs/images/request.webp)<br>**Visitor requests**: small, gentle goals for the day |
| ![Steps](docs/images/steps.webp)<br>**Steps (subtasks)**: shown only when you tap | ![Year in review](docs/images/year-summary.webp)<br>**Year in review**: the campfire presents your year |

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

- **Left menu**: Today, Timer, To-do, Calendar, Notes, Goals, Camp, Review, Settings, plus Search, Burn, Bedtime and Scenery
  - On short screens (such as an iPhone in landscape), the buttons keep an easy-to-tap size and the menu scrolls vertically. "⌃" and "⌄" appear at the edges when there is more to see
- **Right panel**: the screen for the selected feature
- **Center**: the campfire scene (it reacts when you touch it)
- **Top**: a small timer, so you can start a Pomodoro or check the time left from any screen
- **Scenery only**: hides the menu and panel so you can just enjoy the view
- In portrait, the app asks you to turn your iPhone sideways

### Today

- **Greeting**: changes with the time of day
- **The first thing you picked last night**: the "first thing for tomorrow" you chose at bedtime shows at the top in the morning, ready to start as a Pomodoro
- Choose your **energy level** (low, normal, high) and **where you are** (home, library, …), and it picks **one task to do now** from today's list
  - You can add places in Settings → Places (up to 8). The first three appear as same-size buttons; with four or more, you see two plus **"ほか ▾" (More)**, which opens a sheet of large buttons
  - Tasks set to **"Anywhere"** are suggested wherever you are
  - On low-energy days, it only suggests light tasks
  - "Pick another" shows a different candidate
  - Start it right away with a Pomodoro, or mark it done
  - If the task is split into steps, the next step is shown too
- **Write what you did today**: a quick one-line note
- **Getting ready to go out**: a checklist of steps before leaving home (get dressed, pack your bag, …). Finishing all of them earns XP
- **Today's habits**: check them off right there
- **Upcoming goals**: goals with close deadlines and the days left
- **Today's camp meal**: appears when you finish all of today's to-dos
- **On this day**: notes you wrote one month or one year ago pop up
- The **morning omikuji**, **visitor requests** and **Burn** also live here (see [Extras](#extras))

### Timer (Pomodoro)

- Alternates focus and break periods. You can change the lengths of focus, short break and long break, and how often a long break comes (default: 25 min, 5 min, 15 min, every 4)
- **Start with a task** (optional)
- **Pause, finish early, or stop.** Breaks can be skipped
- Switch between a **digital and an analog clock**
- **Interruptions**: leaving for another app during focus time is counted as an interruption
- **Locking the screen doesn't throw it off**: the timer remembers when it ends, so the time left is correct when you come back
- **Keeps the screen on** while you work (can be turned off)
- Plays an **end sound** (bell, chime, wood or glass)
- Working at an "outside place" such as the library earns more XP

### To-do

- Tabs for **Today, This week, Not done and Done**
- Each task can have a **category** (with a color), **effort** (light or heavy), **place** (anywhere, home, library or a place you added), a **linked goal** and a note
- **Repeating tasks**: daily, weekly (choose the weekdays) or monthly, with an optional end date
- **Split into steps (subtasks)**: break a heavy task into small steps like "decide the headings" or "make one figure" (up to 10)
  - In the list, only a small "1/3" appears under the task name. The steps open only when you tap it
  - When all steps are done, you can finish the task right there
  - If you don't use steps, nothing changes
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
- **Weather**: random, always clear, rain, snow, or real weather
- **XP table**: the XP needed for each step
- **Collection**: badges (44 kinds, 11 of them "secret badges" you can't see until you earn them), visitors, found items, camp meals, fish, marshmallows, wishes and omikuji

### Review

- Browse week by week
- **Campfire diary**: the campfire writes you a letter about your week (Pomodoros, finished to-dos, sessions at outside places such as the library, visiting animals and more)
- **Energy levels** over the week
- **Time spent per category**
- **Activity grass**: the past 20 weeks of activity, shaded by amount
- **Year in review**: between December 25 and January 7, the campfire presents your year one card at a time (total focus time, your best month, your most frequent visitor, your biggest catch and more)
  - The last card can be saved as an image. It contains only numbers, never the contents of your to-dos or notes

### Search, bedtime and reminders

- **Search**: find to-dos, events, notes, goals and your reading list by part of a word. Tap a result to open it
- **Bedtime**: a wind-down screen that appears after the time you set. Record today's energy level and what you did, and look at your reading list
  - **First thing for tomorrow**: pick one of tomorrow's to-dos or write a new one (optional). It shows at the top of Today the next morning
- **Guide**: an introduction shown the first time you open the app (you can see it again from Settings)
- **Backup reminder**: lets you know when you haven't backed up for a while

### Scenery and play

- **The sky follows the clock**: dawn, day, sunset and night
- **A real moon and real meteor showers**: the moon phase is calculated from the actual moon age, and shooting stars increase during meteor showers. Occasionally there is an aurora
- **Weather**
  - **Rain**: raindrops and the sound of rain. Occasionally, distant **thunder** flashes and rumbles a moment later (no flashing when "Animation: reduced" is on; the sound can be turned off in Settings)
  - **Snow**: on winter nights, it sometimes snows instead of rains, and the ground turns slightly white
  - **Rainbow**: when the rain stops during the day, a rainbow appears behind the mountains
  - **Morning fog**: about one day in three, fog drifts near the ground from 5:00 to 8:30
- **Real weather** (opt-in): choose your prefecture in Settings, and the scenery follows the current weather and temperature there
  - Reflects clear, cloudy, rain, snow, fog and thunderstorms (more thunder during storms)
  - The current temperature and today's high and low appear next to the moon name in the bottom left (for example, "新潟 8℃（12℃／3℃）")
  - On cold days, hot days and snowy days, the campfire says something to match
  - Weather comes from [Open-Meteo](https://open-meteo.com/) once an hour. Without a connection, the last result is used for up to 3 hours, then it falls back to random weather
  - **Only the location of the chosen prefecture (around its capital) is sent.** GPS is not used. It's off by default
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

### Extras

- **Good-morning greeting**: the first time you open the app in the morning (4:00–11:00), the campfire flares up and says good morning, and tells you the first thing you picked last night. The omikuji comes after that
- **Morning omikuji**: a perk for early risers. Open the app between 5:00 and 10:00 to draw a fortune (once a day)
  - You get a fortune (from great luck to bad luck) with a short message, a lucky camp meal, a lucky item and a tip for the day
  - After 10:00, you can't draw that day's fortune anymore
- **Burn your worries**: write down something that worries or annoys you, or something you don't want to do, and throw it into the fire. The paper burns up and disappears as sparks
  - **What you write is never saved anywhere** (only the number of times is counted)
- **Visitor requests**: visiting animals sometimes bring a small request you can finish in a day (at most once a day)
  - You choose whether to accept. It's due by the end of the day, and **nothing is lost if you don't finish**
  - Three levels: **easy** (one Pomodoro, one note, …), **normal** (two Pomodoros, two to-dos, …) and **a bit of a push** (four Pomodoros, one heavy task, …)
  - On low-energy days, only easy requests come
  - Finishing one earns XP and a gift (a found item) based on the level
- **Secret badges**: badges whose names and conditions stay hidden until you earn them. They may have something to do with marshmallows, fishing, the omikuji or the weather

### Sound

- **Ambient sounds**: crackling firewood, shooting stars, wind, trees, flowing water and rain. Adjust each one and save your mix with a name
- The fire sounds from the left and the stream from the right (headphones recommended)
- **All sounds are generated by code**; no audio files are used
- There are also sounds for thunder on rainy days, burning paper and fireworks
- Sounds fade out smoothly when you close the app
- You can choose whether sounds play in silent mode (supported iOS versions only)

### Settings

- Pomodoro lengths, clock style, font size, animation (normal / reduced)
- Keep screen on, which screen to open at launch, bedtime reminder time
- Sound (ambient, master volume, mix, end sound, thunder), weather (prefecture for real weather), birthday, names for the campfire and the cat, flame color
- **Places**: add, rename, change the icon, reorder and delete (up to 8). Each place can be marked as an "outside place" (1.5× XP)
  - Home and library can't be deleted (you can rename them and change their icons)
  - Deleting a place turns its to-dos into "Anywhere"; past Pomodoro records are kept
- Manage categories, edit the steps for getting ready to go out
- **Export backup / Restore from backup** (a JSON file; on iPhone, use "Save to Files")
- A list of the open-source licenses used in the app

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
| Fulfill a visitor request (easy / normal / a bit of a push) | 3 / 6 / 10 |

- Working at an **outside place** (the library, or any place you mark as "outside" in Settings) gives **1.5×** XP for Pomodoros and tasks. "Anywhere" tasks use the place you are at
- On **low-energy days**, tasks give **1.5×** XP (credit for pushing through a tough day)
- With a "typical day" (3 Pomodoros, 2 light tasks, 1 heavy task, 1 note), something new appears every 2 days at first and every 3 days toward the end, so everything is unlocked in about six months
- You can check the calculated values in the app under Camp → XP table

---

## Security by design

| What it does | Why |
|---|---|
| No server, no login | Removes any path for your information to leave your device |
| Data is stored only on the device (localStorage) | Only code goes to GitHub, never your records |
| The only outside connection is "Real weather", and it's opt-in | It sends only the location of the chosen prefecture, never your to-dos, notes or other records |
| Content-Security-Policy on the published site | Blocks scripts from other sites. The only address the app may connect to is the weather API (`api.open-meteo.com`) |
| No API key for the weather API | No secret key needs to live in the public code |
| No external images, sounds or fonts | Sounds are synthesized in code and the scene is drawn on a Canvas |
| Only React and Vite (plus TypeScript) as dependencies | Keeps the attack surface small |
| Dependabot (`.github/dependabot.yml`) | Notifies about updates and vulnerabilities in packages and GitHub Actions |
| Minimal GitHub Actions permissions | Only `contents: read` and what Pages needs to publish |
| `.env` and backup files in `.gitignore` | Prevents accidental commits |

When "Real weather" is on, the way the internet works means your device's IP address reaches Open-Meteo when the weather is fetched. If that bothers you, leave it off (with it off, the app makes no outside connections at all).

On the repository side, secret scanning (push protection), no automatic workflow runs for pull requests from outside contributors, and a rule that blocks deleting or force-pushing to `main` are also enabled.

**A backup file contains all of your records. Don't send it to others or put it anywhere public.**

---

## Known limitations

- Data is per device and does not sync between an iPhone and a Mac (syncing would need a server, which this app intentionally avoids)
- Without a server, it can't send notifications (push notifications) while the app is closed
- iPhone browsers can't vibrate, so the timer only plays a sound when it ends
- Keeping the screen on and playing sound in silent mode may behave differently depending on the iOS version
- Meteor shower dates are approximate for each year
- Real weather is per prefecture (around its capital), so it may differ from the actual weather elsewhere in the same prefecture. It's unavailable when the weather service is down
- The interface is in Japanese only

---

## Feedback and bug reports

Thoughts, bug reports, feature ideas — anything is welcome in [Issues](https://github.com/ABmilin/takibi-note/issues).
Click "New issue" and choose "Bug report" or "Feedback / request". Writing in English is fine.

Issues are public, so **please don't include the contents of your backup file or any personal information**.

---

## Running it yourself

### Requirements

- Node.js 20 or later (the LTS version from [nodejs.org](https://nodejs.org/), or `brew install node`)

### Run it on your computer

```bash
git clone https://github.com/ABmilin/takibi-note.git
cd takibi-note
npm install        # first time only
npm run dev        # start the dev server
```

Open the `http://localhost:5173/` address shown in the terminal.
In Chrome's developer tools, set the screen size to an iPhone in landscape (for example, 852 × 393) to see something close to the real device.

### Build

```bash
npm run build      # type check → build to dist/
npm run preview    # serve it at http://localhost:4173/
```

### Publish it on your own GitHub Pages (free)

1. **Fork** this repository
2. In your fork, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**
3. Enable workflows in the **Actions** tab
4. Push to `main`, and it will be published at `https://<username>.github.io/takibi-note/`

The file structure and the author's working notes are in [docs/開発メモ.md](docs/開発メモ.md) (Japanese).

---

## Credits and license

- Designed and coded together with [Claude](https://claude.ai/), Anthropic's AI
- The icon was generated with Gemini
- Weather data: [Open-Meteo.com](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
- No license is specified. You're welcome to read the code, but please don't republish or redistribute it
- The licenses of the bundled open-source packages (such as React) are listed in [licenses.md](https://abmilin.github.io/takibi-note/licenses.md) (also linked from the app's Settings)
