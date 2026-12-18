# Habits

A self-hosted editor for printable family habit trackers. Give each person a different list, illustration and color, then print the whole family in one go. Check off habits on paper. Use the sliders in the header to choose Russian, English or Dutch and a light, dark or system theme. Both settings stay in your browser. The sheet stays white.

![A red train from the illustration gallery](public/art/23.webp)

## Quick start

With Docker Compose installed, run:

```sh
git clone https://github.com/vbalashi/habits.git
cd habits
docker compose up -d --build
```

Open [localhost:8080](http://localhost:8080). The default setup binds to the local computer. **Anyone with access can read and edit every profile.** Keep it private and use an authenticated HTTPS proxy if you need remote access.

## Make your first sheet

1. Choose **Create your family** to replace the examples with your first profile. Use **+** to add more people.
2. Open **Habits** to edit or reorder up to 12 rows. Leave some blank for handwriting.
3. Pick a week, two weeks, 30 days or a calendar month. **Date range** accepts any range from 1 to 30 days, including both endpoints.
4. Choose a grid, circles or stars and one of 22 illustrations, or leave the header plain.
5. Use **Print** for one person or **Print all** to choose several. Select landscape A4, 100% scale, and disable browser headers and footers. Choose Save as PDF for a file.

## Data

Profiles and print preferences live in SQLite. Docker stores the database in the `habits-data` volume. Keep that volume when updating. Stop the service before copying the database or use the SQLite backup API. The browser remembers which profile you selected.

## Run without Docker

Python 3.12+ with SQLite is sufficient. There is no JavaScript build step.

```sh
python3 -m unittest
BIND=127.0.0.1 PORT=8080 python3 server.py
```

The default database path outside Docker is `data/habits.sqlite`. Set `DATA_DIR` to change it.

Optional print check with Playwright, Chromium and pypdf installed: run `python3 print_check.py http://127.0.0.1:8080` against a local demo with an empty database.

## Assets

Fonts, icons and illustrations are served locally. See the bundled licenses for [Inter](public/Inter-LICENSE.txt) and [Lucide](public/Lucide-LICENSE.txt). Illustrations were generated with AI.
