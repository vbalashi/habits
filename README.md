# Habits

A self-hosted editor for printable family habit trackers. Give each person a different list, illustration and color, then print the selected profile. Check off habits on paper. Use the globe in the header to choose Russian, English or Dutch. The adjacent button cycles through light, dark and system themes, shown as a sun, moon or monitor. Both settings stay in your browser. The preview follows the theme. Printouts and downloaded PDFs keep a white background.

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
2. Open **Habits** to edit or reorder up to 24 habits. Leave some blank for handwriting.
3. Pick a week, two weeks, 30 days or a calendar month. **Date range** accepts any range from 1 to 30 days, including both endpoints.
4. Choose a grid, circles or stars and one of 22 illustrations, or leave the header plain.
5. Use **Print** for the selected person. Select landscape A4, 100% scale, and disable browser headers and footers. Use **Download PDF** for a ready-to-print file, either directly or in **Family PDF**.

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

## Sheet layout and PDF

Choose a font per profile. Inter is the default. [Lora](public/Lora-LICENSE.txt), [Nunito](public/Nunito-LICENSE.txt) and [Manrope](public/Manrope-LICENSE.txt) are bundled from Google Fonts under the SIL Open Font License. With circles or stars, enable **Leave space for notes** to move the outlines up.

Each profile supports 24 habits with up to 96 characters each. Use Enter for a line break. The editor wraps text automatically and shows page breaks as you type. A page fits up to 12 short rows. Longer labels get extra height when they would otherwise shrink below about 10 pt. The same layout drives preview, printing and download.

**Download PDF** creates landscape A4 pages in your browser, with one 300 dpi image per page. **Print** uses only the active profile. For a combined file, open **Family PDF**, select people and optionally use the same period for everyone. On iPad, open the downloaded PDF and choose Share → Print.

## Type and preview

Open **Name font** to see your profile name in every style. **Habit font** previews your first habit. Choose any face to keep it independent of the name, or select **Auto** to restore the recommended pairing. Both choices are saved per profile.

The **Show week numbers** switch controls ISO week labels in the editor, printouts and PDF. Week numbers sit in the upper left corner of each Monday. Month labels stay visible. Week numbers are on by default. Both this setting and **Leave space for notes** are saved per profile. Prata, Brygada 1918, Playfair Display and Neucha work across the sheet. Decorative headings use a separate face for the dates and rows. Yeseva One, Great Vibes and Viaoda Libre pair with Lora, Poiret One with Manrope, Marck Script with Nunito and Unbounded with Inter.

The settings and multi-page preview scroll independently. Use the edge arrows to move up or down when more content is available. The plus button next to the profile pencil adds a person.

Additional typefaces from [Google Fonts](https://github.com/google/fonts) are bundled locally as WOFF2 under the SIL Open Font License. Individual notices follow.

[Prata](public/prata-LICENSE.txt), [Brygada 1918](public/brygada1918-LICENSE.txt), [Playfair Display](public/playfairdisplay-LICENSE.txt), [Neucha](public/neucha-LICENSE.txt), [Yeseva One](public/yesevaone-LICENSE.txt), [Poiret One](public/poiretone-LICENSE.txt), [Great Vibes](public/greatvibes-LICENSE.txt), [Marck Script](public/marckscript-LICENSE.txt), [Unbounded](public/unbounded-LICENSE.txt), [Viaoda Libre](public/viaodalibre-LICENSE.txt).
