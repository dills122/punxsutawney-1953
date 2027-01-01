# Punxsutawney, live

The painted corner, moving, at any hour. Everything the page needs is in this folder.

    node serve.mjs 4350                                 # then open http://127.0.0.1:4350
    node check.mjs [walk|doors|curb|truck|friends|regulars|family|wall|room|wait|turns|pram|bench|hog|eve|storm|july|day|detail|calm|zoom|speed]
                                                        # nobody snaps, vanishes or walks through things; SEASON=winter, SKY=falling
    node land.mjs summer 500                            # lands at 500 random moments of three years, to see whether anything breaks
    node moves.mjs                                      # limbs keep their length, feet stay put
    node proof.mjs [words|true|same|pages] 1 160        # the paper: spelling, truth, layout
    node --test sound.test.mjs                          # the sound follows the street
    node kit/page/opening/prepare.mjs                   # after changing anything in data/, or any import: packs and lists the files
    node kit/page/opening/try.mjs                       # opens the page the way visitors do: slow line, phone, later visit, missing files
    node look.mjs outdir 1600x900 name:1000:1.4,.4,.2::18.5   # one picture: moment, center x, center y, height seen, then the hour
    node film.mjs out.mp4 1920x1080 27 "1000;.8889,.5,1@0;…" "5@0;25@27"   # a clip, and how the day runs in it

`walk`, `doors`, `curb`, `truck`, `friends`, `regulars`, `family` and a few more need only Node. The others look at real pictures and need Chrome; give its path in `CHROME` if it is not found.

The page opens live. `?date=2026-10-17` opens on a date, `&at=18:30` at an hour, `&sky=falling` in the rain or snow, `&who=ray` next to somebody.

| File | What it does |
|---|---|
| `clock.js`, `controls.js`, `daybook.js`, `view.js` | the time in the picture, the buttons, what is worth seeing on a day, leaning in |
| `book.js`, `today.js`, `words.js`, `regulars.js`, `looks.js` | the townspeople: what the town remembers, where everybody goes today, what is said about them, what they wear |
| `family.js`, `callers.js` | the Moores and the Steeles, and when the Steeles drive in |
| `paper.js`, `week.js`, `lantern.js` | the Lantern: its stories, the facts they are made from, how it looks |
| `cast.js`, `people.js`, `folk.js`, `manner.js`, `figures.js` | who is out, and how they walk, wait and talk |
| `traffic.js`, `parking.js` | the signal, the cars, the coal truck, the curb |
| `hog.js`, `newyear.js`, `fireworks.js`, `storm.js`, `banners.js`, `signs.js`, `wall.js` | special days, weather, and what hangs or is painted over the street |
| `day.js`, `season.js`, `shade.js`, `glow.js`, `street.js`, `stage.js`, `paint.js` | light, seasons, shadows, and the brushwork |
| `start.js`, `glimpse.js`, `needs.js`, `opening.config.mjs`, `kit/page/opening/` | how it opens: the finished picture of the hour is painted in, or comes out of a blur, until the living one is there |
| `sound.js`, `corner.js`, `noises.js`, `music.js`, `kit/` | what you hear from where you look, and the controls shared with the other paintings |
