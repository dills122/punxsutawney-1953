# Punxsutawney, 1953

A living painting of downtown Punxsutawney, Pennsylvania, seen from an upstairs window at the corner of Mahoning and Findley. It opens live, on the town's own clock and calendar, the same moment for everybody who tunes in. The sun crosses, neon and shop windows come on, it rains or snows some days, and people stroll through at their own pace. Lean in anywhere.

**[See it live](https://dills122.github.io/punxsutawney-1953/)**

[![Six moments through the year](pictures/moving.webp)](https://dills122.github.io/punxsutawney-1953/)

## In the picture

Move the mouse, or tap, for the controls. Scroll or pinch to lean in, drag to look around.

- **Live** is how it opens, and how to come back to now
- **Watch a day** runs one whole day, start to finish
- **The track** along the bottom moves to another hour
- **The Daybook** goes to another date, season or weather, lists what is worth seeing, and finds the townspeople
- **The paper** opens this week's Lantern
- **Sound** is off until you ask for it, with a slider each for the radio, the street and the town

Click somebody to see who they are and what they are up to.

## What goes on

- **About thirty people have names,** with jobs, habits and friends. They stop to talk, catch colds, court and marry. The town remembers from January 1, 1953 on and never resets. [Who they are](TOWNSPEOPLE.md).
- **1953 has the same calendar as 2026,** and the town grows older along with us: 2027 is 1954 there.
- **The Punxsutawney Lantern** comes out every Thursday and prints only what really happened in the painting that week. Click a story to go and see it.
- **The wall.** Al and Pete paint a new ad over the men's wear shop four times a year, by hand, over several dry days.
- **The curb.** Cars back into a space, people get out, shop, come back with a parcel, and pull away when there is a gap.
- **Boots** is the shoe store's cat, ginger with four white paws. She spends the day on top of the mailbox, keeps an eye on the pigeons across the street, and goes in for lunch and when it rains.
- **Groundhog Day** is on February 2, and the size of the crowd goes by the weekday. There are also New Year's Eve, Easter hats, payday Saturdays, summer thunderstorms, valley fog, and fireworks on the Fourth.

Nobody's day is scripted. [Ordinary Hours](https://github.com/dills122/ordinary-hours) works out each day from a few habits, so days differ and people meet, or just miss each other. The weather is made up too: it follows the time of year, not the forecast.

## Films

Seven short ones, [all on one page](https://dills122.github.io/punxsutawney-1953/films/). They have no sound; the painting does.

[![The Moores and the Steeles](live/films/families.jpg)](https://dills122.github.io/punxsutawney-1953/films/#families)<br>**[The Moores and the Steeles](https://dills122.github.io/punxsutawney-1953/films/#families)**, 1:37<br>In real time: a Saturday trip to town from Plumville, a load of coal going down the chute, a Friday evening soda, and the walk to church.

| | |
|---|---|
| [![An autumn day](live/films/a-day.jpg)](https://dills122.github.io/punxsutawney-1953/films/#a-day)<br>**[An autumn day](https://dills122.github.io/punxsutawney-1953/films/#a-day)**, 0:50<br>One Saturday in October, from before dawn to after midnight. | [![Groundhog Day](live/films/groundhog-day.jpg)](https://dills122.github.io/punxsutawney-1953/films/#groundhog-day)<br>**[Groundhog Day](https://dills122.github.io/punxsutawney-1953/films/#groundhog-day)**, 1:45<br>The signs go up, the crowd comes early, and the club marches down Mahoning. |
| [![New Year's Eve](live/films/new-years-eve.jpg)](https://dills122.github.io/punxsutawney-1953/films/#new-years-eve)<br>**[New Year's Eve](https://dills122.github.io/punxsutawney-1953/films/#new-years-eve)**, 1:00<br>Paper hats, a hush at midnight, and colored paper in the air. | [![Spring](live/films/spring.jpg)](https://dills122.github.io/punxsutawney-1953/films/#spring)<br>**[Spring](https://dills122.github.io/punxsutawney-1953/films/#spring)**, 1:02<br>From bare March to a warm evening in May. |
| [![Summer](live/films/summer.jpg)](https://dills122.github.io/punxsutawney-1953/films/#summer)<br>**[Summer](https://dills122.github.io/punxsutawney-1953/films/#summer)**, 1:39<br>A thunderstorm, the festival, and fireworks on the Fourth. | [![Fog and the veterans](live/films/fog-and-veterans.jpg)](https://dills122.github.io/punxsutawney-1953/films/#fog-and-veterans)<br>**[Fog and the veterans](https://dills122.github.io/punxsutawney-1953/films/#fog-and-veterans)**, 0:34<br>Fog in the valley until it burns off, and the banners on the lamp posts. |

## Stills

| | |
|---|---|
| ![A summer evening](pictures/summer-evening.jpg) | ![A Saturday in October](pictures/autumn-saturday.jpg) |
| ![Snow on a December evening](pictures/december-evening.jpg) | ![The club comes down Mahoning on Groundhog Day](pictures/groundhog-day.jpg) |

## What is true

The corner is real. G. C. Murphy's and McCrory's were here, and so was Everett Moore Coal. The buildings follow old postcards and photographs, and what no picture showed is a guess. Every person is made up, the two families with last names included. So are the ads on the wall, the paper, and what goes on inside the shops. Two things came to town long after 1953 and hang here anyway: the Groundhog Festival and the veterans' banners. The veterans on them are made up as well.

An artist's impression. None of the businesses, clubs or families named had a part in it.

## Run it here

Needs Node 22 and a recent browser. Nothing to install, though the pictures and films make it a big download.

```bash
cd live && node serve.mjs 4350
```

Then open <http://127.0.0.1:4350>. The checks that keep people from vanishing or walking through things are in [`live/`](live/README.md).

## How it is made

The street, the buildings, the cars and the people are built from code in Blender, from map data and old pictures. Blender renders the empty town once for each season, as separate pictures of its light: the sky, the street lamps, the shops, and every window. The page mixes those for the minute on the town's clock, adds the sun with real shadows, puts in live people, dogs and cars, then paints the whole frame in layers of brushwork, again and again.

## Credit

- Streets and building outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The map files made from them (`place.json`, `routes.json` and `ways.json` in `live/data/`) are under the same license.
- The buildings were worked up by eye from old postcards and from [Doug Kerr's 2012 street photographs](https://commons.wikimedia.org/wiki/File:Punxsutawney,_Pennsylvania_(7087054333).jpg) (CC BY-SA 2.0). No photograph is used in the painting.
- Brushwork from [Open All Night](https://github.com/dills122/open-all-night), days kept by [Ordinary Hours](https://github.com/dills122/ordinary-hours), drawn with [three.js](https://threejs.org), all MIT.
- Recorded sounds by Joseph Sardin of [BigSoundBank](https://bigsoundbank.com) and four pieces by HoliznaCC0, all CC0 ([each one, with its source](live/sounds/Sources.json)). *Warm Stone* and *After Eleven* were made with OpenAI Sound for [another painting](https://github.com/dills122/capitol-park). Bells, birds, the coal train and the rest are made by the page.
- Lettering in Cormorant, Gloock and Outfit, under the SIL Open Font License (`live/fonts/`).
- Everything else here is under the [MIT License](LICENSE).
