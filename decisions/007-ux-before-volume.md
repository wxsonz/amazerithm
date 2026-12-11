# 007 The shape of the page, settled before the catalog grows

Status: accepted
Date: 2026-12-11

## Context
The page worked for five cards. Seven things would have broken, or needed
redoing, with thirty: the rack held one row; a card could only be read by
hovering it; bots were told apart by colour alone; nothing on a card said
whether the method fits the subject; the show could not be stopped; loading
and unloading followed three different rules; and the page had no place for
what is planned.

## Choice
1. **The rack scales by shelf.** Maps, bots and chips stay side by side, each
   tray saying how many cards it holds. A tray takes the room its cards ask
   for; when the rack is too narrow each shelf scrolls on its own, with an
   arrow on the side where cards are out of sight. On a narrow screen the
   whole rack is one row a finger moves sideways.
2. **A card is read without loading it.** A panel beside the screen always
   shows one card in full: the one pointed at, else the one last asked about.
   Every card has a "?" that puts it there, by mouse, key or finger; arrows
   in the panel go through the whole catalog; its button loads the card.
3. **A bot is its sign; the colour belongs to its place.** Each bot card
   carries a sign of its own. A bot gets the colour of the place it takes on
   the screen (four places, four colours per palette) and keeps it until it
   is ejected. Its card, its row in the race and its trail share that colour.
4. **Every card carries a mark**: fits the subject, fits in part, or fails,
   as a word on a colour. The sentence behind it is in the panel.
5. **The show can be run by hand.** Under the screen: race again, a step
   back, play or pause, a step on, and a slider over the whole show (the map
   being drawn, then the race) with a notch where one ends and the other
   starts. Moving the slider stops time.
6. **One rule for cards.** A card that is out goes in when pressed; a card
   that is in comes out when pressed. Ejecting the map empties the screen. A
   card dropped on the screen only ever goes in. One pair of words
   everywhere: load, eject.
7. **Room for what comes.** (How each of these turned out: decisions 008
   to 011. The second screen was not built; the verdict went on the screen,
   not in the side panel; naming a visitor's approach is a box, not a page.)
   - A second screen, for two maps side by side, goes next to the first in
     `.screens`; the keys that run the show sit under both.
   - A new kind of card (tools such as the chisel and the pins) is a new row
     of `TRAYS` in `ui/drawer` and a new tray on the rack.
   - What a tool acts on is a cell of the maze, so the scene will need to
     turn a pointer position into a cell (see decision 002).
   - Facts about the maze itself (dead ends, loops, the verdict against the
     subject) go in the side panel, above the race.
   - The output file in hex is another way to look at the same maze: a key
     next to "Top view".
   - Naming a visitor's own approach from their files is a page of its own,
     reached from the top row.

## Why
- Nothing is hidden behind a tab: the visitor sees maps and bots at once,
  which is the idea of the page (a map, and bots on it).
- Reading and loading are separate acts, so a phone can do both.
- Colour by place means the catalog can hold any number of bots while only
  four colours ever have to stay apart.
- A mark that is a word does not depend on telling green from red.

## Cost
- A bot's colour is not the same from one race to the next. The sign is what
  a visitor learns to recognise.
- The side panel is tall. With four bots on a 720-pixel-high screen the race
  list scrolls.
- On a phone the rack does not show bots until the maps have been moved
  past.
