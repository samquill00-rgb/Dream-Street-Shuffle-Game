#!/usr/bin/env python3
"""Sync the Twee file to the HTML file.
Updates all <tw-passagedata> elements, the <style id='twine-user-stylesheet'> tag,
and the <script id='twine-user-script'> tag."""

import re
import html
import os
import base64

# Paths are relative to this script's own directory
_here = os.path.dirname(os.path.abspath(__file__))
twee_path = os.path.join(_here, "Dream Street Shuffle.twee")
html_path = os.path.join(_here, "Dream Street Shuffle.html")

# ============================================================
# Audio embedding configuration
# ============================================================
# Each entry is a (placeholder, source-file, mime) tuple. At sync time, every
# placeholder string in the .twee UserScript is replaced with a base64 data URI
# of its source file, so the HTML works from file:// without a server.
#
# The hub theme uses AAC (.m4a) for sample-perfect gapless looping (MP3 has
# encoder padding on the loop seam). Venue ambient beds tolerate MP3 fine —
# they're field recordings at low volume, the seam is masked by texture.
#
# To add a new ambient bed: pick a placeholder name, drop the audio file in
# this directory, add a tuple here, and add a registerAmbientBed({ ... }) call
# in the .twee UserScript using the same placeholder string.
#
# AUDIO_MODE (2026-09-01):
#   "link"  — placeholders become RELATIVE URLS to the audio files sitting
#             beside the html (URL-encoded). The html drops from ~63 MB to a
#             few MB, the audio files cache independently of the build, and
#             the repo stops growing by a full build per commit. Needs an
#             http(s) server (GitHub Pages, the preview server) — fetch()
#             cannot read relative files from file://.
#   "embed" — the old behaviour: base64 data URIs, works from file://.
AUDIO_MODE = "link"
AUDIO_EMBEDS = [
    ("__DSS_MUSIC_DATA_URI__", "Dream Street Shuffle experiment theme loop.m4a", "audio/mp4"),   # 2026-11-04 04:30 (Sam: "I don't like any of them, don't add any"): the untreated original, as before the Burial pass
    ("__DSS_PUB_DATA_URI__",         "the-french-pub-layered-floor.m4a",                     "audio/mp4"),   # 2026-10-17: Sam's own French bar recordings, layered into a seamless 92 s loop (french-live-originals/; polished single-take in polished/, generated bed the-french-pub-ambience.mp3)
    ("__DSS_PILLARS_DATA_URI__",     "indoor-warm-pub-floor.m4a",                            "audio/mp4"),   # 2026-10-18: Sam's French recordings layered as a warm panelled pub over the generated bed (french-live-originals/layered-with-floor/); generated the-pillars-pub-ambience.m4a stays on disk
    ("__DSS_PIANO_DATA_URI__",       "piano-eoin-roe.mp3",                             "audio/mpeg"),
    ("__DSS_GENTS_DATA_URI__",       "the-gents-french-layered.m4a",                   "audio/mp4"),   # 2026-10-17: Sam's recording of the French's gents, layered into a seamless 64 s loop (polished single-take in french-live-originals/polished/, generated bed the-gents-coach-toilet.mp3)
    ("__DSS_COACH_NIGHT_DATA_URI__", "indoor-busy-bar-floor.m4a",                            "audio/mp4"),   # 2026-11-30: now made from Sam's recordings in the real Coach and Horses (coach-live-originals/), same recipe; 2026-10-18: Sam's French recordings layered as a busy bar; generated the-coach-night-ambience.m4a stays on disk
    ("__DSS_SOHO_DAWN_DATA_URI__",   "the-soho-dawn-ambience.m4a",                     "audio/mp4"),
    ("__DSS_GREEN_SEA_DATA_URI__",   "the-green-sea-cafe-ambience.m4a",                "audio/mp4"),
    ("__DSS_GREEN_SEA_MUSIC_DATA_URI__", "green-sea-music.m4a",                        "audio/mp4"),   # 2026-11-14: Sam's own guitar piece for the Green Sea (green-sea-originals/New guitar fill.mp3), 1.6 dB down, 16 bars at 120; the approach, LINE 2 and LINE 2 Oxford
    ("__DSS_CARTHAGE_DATA_URI__",    "the-carthage-cicadas-ambience.m4a",              "audio/mp4"),
    ("__DSS_CARTHAGE_MELODY_DATA_URI__", "carthage-melody.m4a",                            "audio/mp4"),
    ("__DSS_DIDOS_LAMENT_DATA_URI__", "didos-lament.m4a",                               "audio/mp4"),
    ("__DSS_SHELLEY_BUST_DATA_URI__", "shelley-bust-loop.m4a",                      "audio/mp4"),   # 2026-11-14: Sam's own recording for the bust of SHELLEY (shelley-originals/), 19.41 s cut to a whole number of AAC frames, level only
    ("__DSS_PYRE_FIRE_DATA_URI__",   "pyre-fire.m4a",                                  "audio/mp4"),   # 2026-10-31: "Fireplace Sound loop" by PagDev (OpenGameArt, CC0), a 25.98 s crossfaded loop (1218 x 1024 samples at 48 kHz), -31 LUFS; original fire.wav in Claude work
    ("__DSS_CELLAR_DATA_URI__",      "the-cellar-pump-ambience.m4a",                   "audio/mp4"),
    ("__DSS_COLONY_DATA_URI__",      "indoor-colony-room-floor.m4a",                         "audio/mp4"),   # 2026-10-18: Sam's French recordings layered as a small packed room; generated the-colony-ambience.m4a stays on disk
    ("__DSS_TRISHAS_DATA_URI__",     "indoor-quiet-lounge-floor.m4a",                        "audio/mp4"),   # 2026-10-18: Sam's French recordings layered as a quiet lounge; generated the-trishas-ambience.m4a stays on disk
    ("__DSS_HIMALAYA_DATA_URI__",    "the-himalaya-ambience.m4a",                      "audio/mp4"),
    ("__DSS_HIMALAYA_MUSIC_DATA_URI__", "himalaya-music.m4a",                      "audio/mp4"),  # 2026-11-02: Sam's own "Meditation in Tibet", frame-aligned loop
    ("__DSS_CLIMB_MUSIC_DATA_URI__",    "climb-music-cut.m4a",                     "audio/mp4"),  # 2026-11-03: Sam's own Climb music; 2026-11-13 (note 8) the 16-54 s middle cut out (climb-music.m4a is the full take), loops 46-62 s
    ("__DSS_NAZCA_DATA_URI__",       "the-nazca-ambience.m4a",                         "audio/mp4"),
    ("__DSS_NAZCA_MUSIC_DATA_URI__", "nazca-music.m4a",                              "audio/mp4"),   # 2026-11-03: Sam's render of the chill pampa sketch ("Nazca Atmosphere"); plays once, loops bars 5-32 (11.43-91.43 s at 84)
    ("__DSS_EASTER_MUSIC_DATA_URI__", "easter-music.m4a",                            "audio/mp4"),   # 2026-11-04: Sam's own "Easter Island atmosphere" (Logic); the whole 70 s file loops, no loop points
    ("__DSS_RECLAMATION_MUSIC_DATA_URI__", "reclamation-music.m4a", "audio/mp4"),   # 2026-11-04 04:30 (Sam: "I don't like any of them, don't add any"): the untreated original, as before the Burial pass
    ("__DSS_EZEKIEL_MUSIC_DATA_URI__", "ezekiel-music.m4a",                          "audio/mp4"),   # 2026-11-04: Sam's Dream Street theme five times, maximalist build; once through, loops statements IV-V (100-164 s); ezekiel + synthesis + sanctum pages
    ("__DSS_BED_SOHO_STREET_URI__", "bed-soho-street.m4a", "audio/mp4"),   # 2026-11-05 afternoon: the one Soho bed, from Sam's Dean Street theme (Music sketches/Beat scene/tools/compose_soho.py); the fourteen bed-*-music.m4a of the nightwork stay on disk, unlinked
    ("__DSS_BED_SOHO_WALL_URI__",   "bed-soho-wall.m4a",   "audio/mp4"),   # the same song through a pub wall
    ("__DSS_NAZCA_RACE_MUSIC_DATA_URI__", "nazca-race-hudmo.m4a", "audio/mp4"),   # 2026-11-04 (Burial pass): Hudson Mohawke trap-rave at 140 on the pampa tune; nazca-race-music.m4a (the Springsteen one) stays on disk; intro once, loops bars 5-36
    ("__DSS_EASTER_DATA_URI__",      "the-easter-island-ambience.m4a",                 "audio/mp4"),
    ("__DSS_PYRAMID_DATA_URI__",     "the-pyramid-ambience.m4a",                       "audio/mp4"),
    ("__DSS_JEFFREY_TUNE_DATA_URI__", "jeffreys-tune.m4a",                           "audio/mp4"),   # 2026-11-03: Sam's Jeffrey hum, cleaned and levelled (the Coach and Horses; the Pyramid chamber hint stays synthesised)
    ("__DSS_PYRAMID_MUSIC_DATA_URI__", "pyramid-music.mp3",                          "audio/mpeg"),  # 2026-11-03: Sam's arranged Pyramid sketch ("Egypt atmosphere game"), played by section from the passages (scored bed)
    ("__DSS_PYRAMID_RUN_MUSIC_DATA_URI__", "pyramid-run-rustie.m4a", "audio/mp4"),   # 2026-11-04 (Burial pass): Rustie glitter-trap at 160 on Sam's arpeggio groups; pyramid-run-music.m4a (chiptune) stays on disk; intro once, loops bars 5-36
    ("__DSS_CHIPPY_DATA_URI__",      "the-chippy-ambience.m4a",                        "audio/mp4"),   # 2026-11-03: generated (tools_make_beds_extra.py): extractor, fryer, till, door; the Halibut had no bed
    ("__DSS_BOOKSHOP_DATA_URI__",    "the-bookshop-ambience.m4a",                      "audio/mp4"),   # 2026-11-03: generated: shut room, mantel clock, pages, the road through the glass; Cecil Court shops had only ticks
    ("__DSS_EZEKIEL_DATA_URI__",     "the-ezekiel-ambience.m4a",                       "audio/mp4"),
    ("__DSS_RONNIES_MUSIC_DATA_URI__", "ronnies-firebird-jazz.m4a",                    "audio/mp4"),
    ("__DSS_MINIGAME_DATA_URI__",    "fight-halftime.m4a",                             "audio/mp4"),   # 2026-11-04 (Burial pass): the cellar fight's bed is a dark halftime at 140 (Music sketches/Beat scene); the-minigame-retro.m4a stays on disk
    ("__DSS_PONGMINI_DATA_URI__", "pong-actress-warm.m4a", "audio/mp4"),   # 2026-11-04: Sam (04:20): the Actress track on Pong instead of the HudMo one, at Pong's level; played at 1.12x. 2026-11-13 (Sam, note 24: "a tiny bit too different" from the office music): darkened toward the office track (lowpass 2.4 kHz, -4 dB shelf over 3.5 kHz, +2 dB at 180 Hz; spectral centre 1578 -> 642 Hz, office 464), same loudness; pong-actress.m4a stays on disk
    ("__DSS_JAZZMINI_DATA_URI__", "the-jazzmini-loop.m4a", "audio/mp4"),   # 2026-11-04 04:30 (Sam: "I don't like any of them, don't add any"): the untreated original, as before the Burial pass
    ("__DSS_COWGAME_DATA_URI__", "the-cowgame-loop.m4a", "audio/mp4"),   # 2026-11-04 04:30 (Sam: "I don't like any of them, don't add any"): the untreated original, as before the Burial pass
    ("__DSS_WALTZ_DATA_URI__",       "the-cecil-court-waltz.m4a",                      "audio/mp4"),   # 2026-11-05 (Sam: "I want the waltz music to be as it was before"): the original back; cecil-court-waltz-burial.m4a (2026-11-04 Burial pass, 32.000 s) stays on disk, unlinked
    ("__DSS_INTERVAL_RADIO_DATA_URI__", "the-interval-radio.m4a",                       "audio/mp4"),
    ("__DSS_LACKLAND_DATA_URI__",    "lacklands-office-music.m4a",                     "audio/mp4"),
    ("__DSS_DOORWAY_STREAM_DATA_URI__", "the-doorway-stream.mp3",                       "audio/mpeg"),
    # 2026-10-18: Sam's French transition clips (french-live-originals/tools/cut_transitions.sh), played once between street and venue
    ("__DSS_TR_ENTER_DATA_URI__",    "french-enter-bar.m4a",                           "audio/mp4"),
    ("__DSS_TR_LEAVE_DATA_URI__",    "french-leave-bar.m4a",                           "audio/mp4"),
    ("__DSS_TR_DOWN_DATA_URI__",     "french-stairs-down.m4a",                         "audio/mp4"),
    ("__DSS_TR_UP_DATA_URI__",       "french-stairs-up.m4a",                           "audio/mp4"),
    ("__DSS_STREET_DATA_URI__",      "the-street-layered-floor.m4a",                   "audio/mp4"),
    # 2026-11-11: Sam's street recording (New Recording 150, five clips in street-live-originals/), cut by tools_street_clips.py
    ("__DSS_STREET_WET_DATA_URI__",  "street-wet-loop.m4a",                            "audio/mp4"),   # under the street bed on outdoor pages
    ("__DSS_HARP_ALLEY_THEME_DATA_URI__", "harp-alley-theme.m4a",                      "audio/mp4"),   # 2026-11-14: Sam's own guitar and bass for Brydges Place (harp-originals/ProfJoshThemeBASS.mp3), 1 dB up, 32 bars at 130; the six harp-alley pages
    ("__DSS_FRENCH_WHOLE_TONE_DATA_URI__", "french-piano-approach.m4a",               "audio/mp4"),   # 2026-11-25 (Sam: "I have just written new music for the french approach ... write it in to replace what was there before"): his piano piece (french-piano-originals/French piano.mp3), 0.2 s of lead-in trimmed, 1,354,752 samples (1323 x 1024) so the AAC loop seam holds, a quarter-second fade at the end, levelled to about -19.5 LUFS as the piece before it. Before: whole-tone-french.m4a (2026-11-22), still in the folder
    ("__DSS_LACKLAND_BELL_DATA_URI__", "lackland-doorbell.m4a",                        "audio/mp4"),   # Lackland's door, Frith Street
    ("__DSS_LACKLAND_STEPS_DATA_URI__", "lackland-steps-out.m4a",                      "audio/mp4"),   # walking off from his door
    ("__DSS_PILLARS_SHANTY_DATA_URI__", "pillars-shanty.m4a",                          "audio/mp4"),   # 2026-11-11: Sam's "Drunken sailor" (shanty-originals/, tools_shanty.py), once on the Pillars approach
    ("__DSS_PUB_PASS_DATA_URI__",    "pub-pass-loop.m4a",                              "audio/mp4"),   # walking past an open pub, club or bar on the Soho map
    ("__DSS_MAP_CAB_DATA_URI__",     "map-cab-wet.m4a",                                "audio/mp4"),   # the cab on the Soho map, and the window spot in rooms
    # 2026-10-23: CC0 sounds from OpenGameArt (SOUND-SOURCES.md), cut in the session scratchpad
    ("__DSS_DOORWAY_DROPS_DATA_URI__", "doorway-piss.m4a",                             "audio/mp4"),   # Sam's recording (2026-11-02): one 30 s stream, each doorway starts at its own point; was doorway-drops.m4a ("Water Drops", CeoxBlackj)
    ("__DSS_VOMIT_DATA_URI__",       "vomit-sickness.m4a",                             "audio/mp4"),   # "Sick Noises" by frosty ham: the retch hold
    ("__DSS_REVO_DATA_URI__",        "revo-shout.m4a",                                 "audio/mp4"),   # 2026-11-14: Sam's own shout "Revo!" for the naked runner (revo-originals/), trimmed and turned down
    ("__DSS_EATING_DATA_URI__",      "eating-chips.m4a",                               "audio/mp4"),   # 2026-11-25: Sam's own recording of eating (eating-originals/New Recording 169.m4a), the silent second at each end cut, rumble under 90 Hz off, evened and brought up
    ("__DSS_WORM_TUNE_DATA_URI__",   "worm-comic-theme.m4a",                           "audio/mp4"),   # 2026-11-25: the worm game's comic loop, made from Sam's own Dean Street theme (the experiment theme loop) played 1.68 times as fast and as high, band-limited, with a 9 Hz tremolo; 614,400 samples (600 x 1024)
    ("__DSS_REVO_ONE_DATA_URI__",    "revo-shout-one.m4a",                             "audio/mp4"),   # 2026-11-14: the first shout alone, for the two shorter runs
    ("__DSS_MINIMUM_DATA_URI__",     "minimum-miaow.m4a",                              "audio/mp4"),   # 2026-11-20: Sam's own miaow for MINIMUM, the shop cat (minimum-originals/), 3 semitones up, warmed, a small room's reverb
    ("__DSS_PUB_CALLS_DATA_URI__",   "pub-calls.m4a",                                  "audio/mp4"),   # 2026-11-14: four of Sam's own odd shouts in one sheet, 4.5 s a slot, for the pubs' hubbub
    ("__DSS_GLASS_SMASH_DATA_URI__", "glass-window-smash.m4a",                         "audio/mp4"),   # "Glass Break" by Till Behrend: smashed map windows
    ("__DSS_COIN_DROP_DATA_URI__",   "coin-drop.m4a",                                  "audio/mp4"),   # 2026-11-05: Sam's coin drop (hjm-coindrop_v1.wav), the Donkey toss on Dean Street
    ("__DSS_TRAIN_OUT_DATA_URI__",   "train-out-of-waterloo-burial.mp3",               "audio/mpeg"),  # 2026-12-06: Sam's own "Last Train out of Waterloo" (train-out-originals/) after the Burial treatment he asked for (treat.py --noloop --crackle 0.18: hall, a light crackle, lid, wow; no rain; 2026-12-07, "make the crackle less": was 0.45), at the plain file's loudness; from the train pulling out until it fades, then the piano. The plain file is train-out-of-waterloo.mp3: swap the name here to go back
    ("__DSS_GLOBE_LID_DATA_URI__",   "globe-lid-open.m4a",                             "audio/mp4"),   # 2026-11-19: Sam's "Bar opening.mp3" (globe-originals/), O'Flatterly's globe bar lid
    # 2026-10-30: Kenney Impact Sounds, RPG Audio and UI Audio (CC0), cut into 1.5 s-slot sheets; see sfxTake in the UserScript
    ("__DSS_SFX_IMPACT_DATA_URI__",  "sfx/sfx-impact.m4a",                             "audio/mp4"),
    ("__DSS_SFX_STEPS_DATA_URI__",   "sfx/sfx-steps.m4a",                              "audio/mp4"),
    ("__DSS_SFX_RPG_DATA_URI__",     "sfx/sfx-rpg.m4a",                                "audio/mp4"),
    ("__DSS_SFX_UI_DATA_URI__",      "sfx/sfx-ui.m4a",                                 "audio/mp4"),
    ("__DSS_SFX_DRIPS_DATA_URI__",   "sfx/sfx-drips.m4a",                              "audio/mp4"),   # 2026-10-31: eight drips cut from "Dripping water loop" by Independent.nu (OpenGameArt, CC0), Copper's cellar
    ("__DSS_FIGHT_ANNOUNCER_DATA_URI__", "fight-announcer.m4a",                       "audio/mp4"),   # 2026-10-30: Kenney Voiceover Pack: Fighter (CC0), eight ring-MC calls in 2 s slots for the cellar fight
    ("__DSS_SNOW_STEPS_DATA_URI__",  "climb-snow-steps.m4a",                           "audio/mp4"),   # "42 Snow and Gravel Footsteps" by Corsica_S: eight steps, one per second, for The Climb   # 2026-10-18 night: the street outside any venue (outdoor + street-night passages), Sam's outside-the-French recording under the generated late-night street
]

# ============================================================
# Image embedding configuration
# ============================================================
# Same pattern as audio: placeholders in the .twee (used in CSS or HTML) are
# replaced with base64 data URIs of the source PNG. Means the game works from
# file:// or anywhere, and an asset can't go 404 because it's part of the HTML.
IMAGE_EMBEDS = [
    ("__DSS_COIN_HEADS_DATA_URI__", "coin-heads-relief.webp", "image/webp"),  # 2026-11-11 (Sam, note 1: "a relic from the old versions"): a Cycles relief, patina heads (tools_coin/: prep_heights.py, coin_render.py); the svg stays on disk. Was:  # 2026-09-11: Sam's face PNG set into the struck vector frame; coin-heads.png stays on disk
    ("__DSS_COIN_TAILS_DATA_URI__", "coin-tails-relief.webp", "image/webp"),  # 2026-11-11: the relief reverse, same render. Was:  # 2026-09-11: vector relief reverse; coin-tails.png is the old Google-sourced quill, kept on disk
]

# ============================================================
# 1. Parse the Twee file
# ============================================================

with open(twee_path, "r", encoding="utf-8") as f:
    twee_content = f.read()

# Match passage headers — with or without metadata JSON
# Patterns:
#   :: Name [tags] {"position":"x,y","size":"w,h"}
#   :: Name [tags]
#   :: Name {"position":"x,y","size":"w,h"}
#   :: Name
passage_pattern = re.compile(
    r'^:: (.+?)(?:\s+\[([^\]]*)\])?(?:\s+(\{[^\n]+\}))?\s*$',
    re.MULTILINE
)

passages = []
stylesheet_content = None
userscript_content = None
matches = list(passage_pattern.finditer(twee_content))

for i, match in enumerate(matches):
    name = match.group(1).strip()
    tags = match.group(2) or ""
    metadata = match.group(3) or ""

    # Get passage content (everything between this header and the next)
    start = match.end()
    if i + 1 < len(matches):
        end = matches[i + 1].start()
    else:
        end = len(twee_content)

    content = twee_content[start:end].strip()

    # Skip special passages
    if name == "StoryTitle" or name == "StoryData":
        continue

    if name == "StoryStylesheet" or name == "UserStylesheet" or tags.strip() == "stylesheet":
        stylesheet_content = content
        continue

    if name == "UserScript" or tags.strip() == "script":
        userscript_content = content
        continue

    # Skip header/footer tag-only passages without position metadata
    if tags.strip() in ("header", "footer") and not metadata:
        # Still include as a passage but with default position
        pass

    # Parse position and size from metadata
    pos_match = re.search(r'"position"\s*:\s*"([^"]+)"', metadata) if metadata else None
    size_match = re.search(r'"size"\s*:\s*"([^"]+)"', metadata) if metadata else None
    position = pos_match.group(1) if pos_match else "0,0"
    size = size_match.group(1) if size_match else "100,100"

    passages.append({
        "name": name,
        "tags": tags.strip(),
        "position": position,
        "size": size,
        "content": content
    })

print(f"Parsed {len(passages)} passages from Twee file")
if stylesheet_content:
    print(f"Found stylesheet ({len(stylesheet_content)} chars)")
if userscript_content:
    print(f"Found UserScript ({len(userscript_content)} chars)")

# ============================================================
# 1b. Build a passage-graph JSON for the astral reveal
# ============================================================
# Harlowe consumes <tw-passagedata> elements at boot, so we can't read the
# graph at runtime. Instead we bake it here: for every passage we emit
# {name, x, y, tags, links}. The userscript replaces __DSS_PASSAGE_GRAPH__
# with this JSON literal, and the astral reveal reads it directly.
#
# Special / display-only passages are excluded so the constellation
# matches the actual night's network of stops, not the SVG-builder utility
# passages.
import json
_GRAPH_SKIP = {
    "StoryInit", "StoryData", "UserScript",
    "UserStylesheet", "StoryStylesheet",
    "Lily SVG", "Deco Divider", "Build Notebook",
    "Dawn Rule SVG top", "Dawn Rule SVG eclipse", "Dawn Rule SVG bottom",
    "French Rule SVG h24", "French Rule SVG h60", "Ronnies Rule SVG h14",
    "Ending Vines SVG",
    # Now-orphaned passages — gameplay no longer routes through them after
    # recent flow rewires. Skipping them keeps the constellation tight
    # around stops the player actually reaches.
    "Dream to Dean",        # superseded by The Interval (forced wake path)
    "Eat Shelleys Liver",   # superseded by inline notebook "Eat it" button
    "Failure: Trisha's",    # now unreachable; Trisha's gates at the hub
}
_link_re      = re.compile(r"\[\[([^\[\]]+?)\]\]")
_goto_re      = re.compile(r"\(go-to:\s*[\"']([^\"']+)[\"']")
_linkgoto_re  = re.compile(r"\(link-goto:\s*[\"'][^\"']*[\"']\s*,\s*[\"']([^\"']+)[\"']")
_graph_passages = [p for p in passages if p["name"] not in _GRAPH_SKIP]
_name_to_idx = {p["name"]: i for i, p in enumerate(_graph_passages)}
_graph_json = []
for src_idx, p in enumerate(_graph_passages):
    px, py = (p["position"].split(",") + ["0", "0"])[:2]
    try:
        px, py = float(px), float(py)
    except ValueError:
        px, py = 0.0, 0.0
    targets = set()
    # [[A]], [[A|B]], [[A->B]]
    for m in _link_re.finditer(p["content"]):
        inner = m.group(1)
        if "|" in inner:
            t = inner.split("|")[-1]
        elif "->" in inner:
            t = inner.split("->")[-1]
        else:
            t = inner
        targets.add(t.strip())
    for m in _goto_re.finditer(p["content"]):
        targets.add(m.group(1).strip())
    for m in _linkgoto_re.finditer(p["content"]):
        targets.add(m.group(1).strip())
    link_idxs = sorted({_name_to_idx[t] for t in targets
                        if t in _name_to_idx and _name_to_idx[t] != src_idx})
    _graph_json.append({
        "n": p["name"],
        "x": px, "y": py,
        "t": p["tags"],
        "l": link_idxs,
    })
_graph_payload = "window._DSS_PASSAGE_GRAPH = " + json.dumps(_graph_json, separators=(",", ":")) + ";"
print(f"Baked passage graph: {len(_graph_json)} nodes, "
      f"{sum(len(p['l']) for p in _graph_json)} links")

# ============================================================
# 2. Update the HTML file
# ============================================================

with open(html_path, "r", encoding="utf-8") as f:
    html_content = f.read()

# Build new passage data elements
def encode_content(text):
    """Encode passage content for HTML storage."""
    text = text.replace("&", "&amp;")
    text = text.replace("<", "&lt;")
    text = text.replace(">", "&gt;")
    text = text.replace('"', "&quot;")
    text = text.replace("'", "&#x27;")
    return text

passage_elements = []
for i, p in enumerate(passages, start=1):
    encoded = encode_content(p["content"])
    tags_attr = f' tags="{html.escape(p["tags"])}"' if p["tags"] else ""
    elem = (f'<tw-passagedata pid="{i}" name="{html.escape(p["name"])}"'
            f'{tags_attr}'
            f' position="{p["position"]}" size="{p["size"]}">'
            f'{encoded}</tw-passagedata>')
    passage_elements.append(elem)

# Find the startnode — look for the "Title" passage
startnode = "1"
for i, p in enumerate(passages, start=1):
    if p["name"] == "Title":
        startnode = str(i)
        break

print(f"Start node (Title): PID {startnode}")

# Replace startnode in tw-storydata
html_content = re.sub(
    r'startnode="\d+"',
    f'startnode="{startnode}"',
    html_content
)

# --- Embed images as base64 data URIs (both for CSS and inline HTML) ---
# Build the substitutions once; apply to stylesheet, userscript, AND passages
# so any reference to the placeholder anywhere ends up as a full data: URI.
image_replacements = []
for placeholder, source_file, mime in IMAGE_EMBEDS:
    image_path = os.path.join(_here, source_file)
    if not os.path.exists(image_path):
        print(f"WARNING: image file not found: {image_path} — {placeholder} not embedded")
        continue
    with open(image_path, "rb") as imf:
        img_b64 = base64.b64encode(imf.read()).decode("ascii")
    data_uri = "data:" + mime + ";base64," + img_b64
    image_replacements.append((placeholder, data_uri, source_file, len(img_b64)))
    print(f"Embedded image: {source_file} ({len(img_b64)//1024} KB base64) -> {placeholder}")

def _embed_images(text):
    for placeholder, data_uri, _src, _kb in image_replacements:
        text = text.replace(placeholder, data_uri)
    return text

# Replace the stylesheet
if stylesheet_content:
    # Raw CSS — NOT html-encoded, because it lives inside a <style> tag
    # (same as <script> tags, browsers don't decode HTML entities in <style>)
    encoded_css = _embed_images(stylesheet_content)
    css_match = re.search(
        r'(<style role="stylesheet" id="twine-user-stylesheet" type="text/twine-css">).*?(</style>)',
        html_content,
        flags=re.DOTALL
    )
    if css_match:
        html_content = html_content[:css_match.start()] + css_match.group(1) + encoded_css + css_match.group(2) + html_content[css_match.end():]
        print("Updated stylesheet")
    else:
        print("WARNING: Could not find twine-user-stylesheet tag in HTML")

# Replace the UserScript (raw JS — NOT html-encoded, because it lives inside a <script> tag)
if userscript_content:
    # --- Embed each audio file as a base64 data URI ---
    # Iterate AUDIO_EMBEDS; each placeholder in the userscript is replaced
    # with a full data: URI. Keeps the .twee small and lets the HTML run from
    # file:// without local-file restrictions.
    from urllib.parse import quote
    for placeholder, source_file, mime in AUDIO_EMBEDS:
        audio_path = os.path.join(_here, source_file)
        if not os.path.exists(audio_path):
            print(f"WARNING: audio file not found: {audio_path} — {placeholder} not embedded")
            continue
        if AUDIO_MODE == "link":
            data_uri = quote(source_file)
            note = f"Linked audio: {source_file} ({os.path.getsize(audio_path)//1024} KB on disk) -> {placeholder}"
        else:
            with open(audio_path, "rb") as af:
                audio_b64 = base64.b64encode(af.read()).decode("ascii")
            data_uri = "data:" + mime + ";base64," + audio_b64
            note = f"Embedded audio: {source_file} ({len(audio_b64)//1024} KB base64) -> {placeholder}"
        if placeholder in userscript_content:
            userscript_content = userscript_content.replace(placeholder, data_uri)
            print(note)
        else:
            print(f"WARNING: placeholder {placeholder} not found in UserScript — {source_file} not embedded")

    # --- Bake the passage-graph JSON into the userscript ---
    # The astral reveal at Centre Point needs the actual passage positions
    # and link relationships. Harlowe drops <tw-passagedata> at boot so we
    # can't read them at runtime; we substitute the JSON in here instead.
    if "__DSS_PASSAGE_GRAPH__" in userscript_content:
        userscript_content = userscript_content.replace("__DSS_PASSAGE_GRAPH__", _graph_payload)
        print(f"Embedded passage graph -> __DSS_PASSAGE_GRAPH__")
    else:
        print(f"WARNING: __DSS_PASSAGE_GRAPH__ placeholder not in UserScript — astral reveal will be empty")

    # --- Embed images into the userscript too (for inline <img src=> via JS) ---
    userscript_content = _embed_images(userscript_content)

    js_match = re.search(
        r'(<script role="script" id="twine-user-script" type="text/twine-javascript">).*?(</script>)',
        html_content,
        flags=re.DOTALL
    )
    if js_match:
        html_content = html_content[:js_match.start()] + js_match.group(1) + userscript_content + js_match.group(2) + html_content[js_match.end():]
        print("Updated UserScript")
    else:
        print("WARNING: Could not find twine-user-script tag in HTML")

# Replace all passage data — scope the cleanup regex to ONLY the
# <tw-storydata>...</tw-storydata> block. Previously the regex ran over
# the whole HTML, which meant any literal occurrence of "<tw-passagedata>"
# inside a JS comment or string in the userscript would match and the
# non-greedy `.*?` would scan forward to the next "</tw-passagedata>",
# wiping out the entire passagedata block (and sometimes the closing
# </tw-storydata> tag itself). Slicing the storydata bounds first
# guarantees the cleanup can't escape that block.
_sd_open = re.search(r'<tw-storydata[^>]*>', html_content)
_sd_close = html_content.find('</tw-storydata>', _sd_open.end()) if _sd_open else -1
if _sd_open and _sd_close >= 0:
    _sd_inner = html_content[_sd_open.end():_sd_close]
    _sd_inner = re.sub(r'<tw-passagedata[^>]*>.*?</tw-passagedata>', '', _sd_inner, flags=re.DOTALL)
    # Collapse the blank lines the removed passages leave behind, otherwise
    # every sync adds ~230 empty lines to the html and they accumulate forever.
    _sd_inner = re.sub(r'\n[ \t]*\n+', '\n', _sd_inner)
    html_content = html_content[:_sd_open.end()] + _sd_inner + html_content[_sd_close:]
else:
    print("WARNING: could not locate <tw-storydata>…</tw-storydata> block — skipping passage cleanup")

# Insert new passages before </tw-storydata>
new_passages_str = _embed_images("\n".join(passage_elements))
html_content = html_content.replace("</tw-storydata>", new_passages_str + "\n</tw-storydata>")

# ── Boot veil ──────────────────────────────────────────────────────────────
# The build is ~50MB (embedded audio); on a first or hard-refreshed load the
# browser shows a long white blank while it parses. This veil sits directly
# after <body> so it paints immediately, and dissolves once Harlowe has
# rendered the first passage (45s failsafe). Marker-wrapped so each sync
# replaces the previous copy.
BOOT_VEIL = (
    "<!--DSS-BOOT-VEIL-START-->"
    '<div id="dss-boot-veil"><div class="bv-inner">'
    '<div class="bv-title">DREAM<br>STREET<br>SHUFFLE</div>'
    '<div class="bv-lamp"></div>'
    "</div></div><style>"
    "#dss-boot-veil{position:fixed;top:0;left:0;right:0;bottom:0;background:#0d0b09;"
    "z-index:2147483647;display:flex;align-items:center;justify-content:center;"
    "opacity:1;transition:opacity 1.1s ease;}"
    "#dss-boot-veil .bv-inner{text-align:center;}"
    "#dss-boot-veil .bv-title{font-family:Georgia,serif;font-weight:bold;font-size:2.1em;"
    "line-height:1.04;letter-spacing:0.14em;color:#c8a86a;"
    "text-shadow:0 0 18px rgba(200,168,106,0.25);}"
    "#dss-boot-veil .bv-lamp{width:7px;height:7px;border-radius:50%;background:#e8c060;"
    "margin:26px auto 0;animation:bvPulse 2.2s ease-in-out infinite;}"
    "@keyframes bvPulse{0%,100%{opacity:0.35;box-shadow:0 0 10px 2px rgba(232,192,96,0.3);}"
    "50%{opacity:1;box-shadow:0 0 22px 7px rgba(232,192,96,0.6);}}"
    "</style><script>(function(){var t0=Date.now();var iv=setInterval(function(){"
    "var ready=document.querySelector('tw-passage');"
    "if(ready||Date.now()-t0>45000){clearInterval(iv);"
    "var v=document.getElementById('dss-boot-veil');"
    "if(v){v.style.opacity='0';setTimeout(function(){if(v.parentNode)v.parentNode.removeChild(v);},1200);}}"
    "},150);})();</script>"
    "<!--DSS-BOOT-VEIL-END-->"
)
# ── Favicon ────────────────────────────────────────────────────────────────
# The only failed request on any load was /favicon.ico (2026-09-16). A tiny
# inline SVG: the lamp, a gold glow on Soho dark. Marker-wrapped so each sync
# replaces the previous copy.
FAVICON = (
    "<!--DSS-FAVICON-START-->"
    '<link rel="icon" href="data:image/svg+xml,'
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' rx='6' fill='%230d0b09'/%3E"
    "%3Ccircle cx='16' cy='13' r='9' fill='%23e8c060' opacity='0.18'/%3E"
    "%3Ccircle cx='16' cy='13' r='5' fill='%23e8c060' opacity='0.45'/%3E"
    "%3Ccircle cx='16' cy='13' r='2.4' fill='%23ffe6a0'/%3E"
    "%3Crect x='15.2' y='18' width='1.6' height='11' fill='%23c8a86a'/%3E"
    "%3C/svg%3E"
    '">'
    "<!--DSS-FAVICON-END-->"
)
html_content = re.sub(r"<!--DSS-FAVICON-START-->.*?<!--DSS-FAVICON-END-->", "", html_content, flags=re.S)
html_content = html_content.replace("<title>Dream Street Shuffle</title>", "<title>Dream Street Shuffle</title>" + FAVICON, 1)

html_content = re.sub(r"<!--DSS-BOOT-VEIL-START-->.*?<!--DSS-BOOT-VEIL-END-->", "", html_content, flags=re.S)
html_content = html_content.replace("<body>", "<body>" + BOOT_VEIL, 1)

# ── Preview / jump boot hook ───────────────────────────────────────────────
# Reads the URL before Harlowe boots and, once the first passage has rendered,
# navigates to a target passage through Harlowe's own link handler.
#   ?start=test1..test4   opens the dev menu's test start points (2026-11-12).
#   ?start=nazca          (himalayas, nazca, easter, pyramid, ezekiel) opens the
#                         matching "Preview <World>" passage in the twee, which
#                         seeds the story state and steps into that world. Any
#                         other value is taken as a passage name. The query
#                         string is left in the URL, so a refresh starts the
#                         same world again instead of returning to the title.
#   #dss-debug-jump=Name  the older testing form: jumps to that passage, then
#                         strips the hash (a refresh returns to the title).
# The hook used to be hand-edited in the html; since 2026-09-23 it lives here
# and is marker-wrapped so each sync replaces the previous copy.
PREVIEW_BOOT = (
    "<!--DSS-PREVIEW-BOOT-START-->"
    '<script id="dss-debug-boot">\n'
    "(function(){\n"
    "  var target = null;\n"
    "  var h = window.location.hash.match(/dss-debug-jump=([^&]*)/);\n"
    "  if (h) {\n"
    "    target = decodeURIComponent(h[1]);\n"
    "    window.history.replaceState(null, '', window.location.pathname + window.location.search);\n"
    "  }\n"
    "  var q = window.location.search.match(/[?&]start=([^&]*)/);\n"
    "  if (!target && q) {\n"
    "    var s = decodeURIComponent(q[1].replace(/\\+/g, ' ')).trim();\n"
    "    var WORLDS = { himalayas: 'Preview Himalayas', nazca: 'Preview Nazca', easter: 'Preview Easter Island',\n"
    "                   pyramid: 'Preview Pyramid', ezekiel: 'Preview Ezekiel',\n"
    "                   test1: 'Test Start 1', test2: 'Test Start 2', test3: 'Test Start 3', test4: 'Test Start 4' };\n"
    "    target = WORLDS[s.toLowerCase()] || s;\n"
    "  }\n"
    "  if (!target) return;\n"
    "  window.__dssDebugJumpTarget = target;\n"
    "  var tries = 0;\n"
    "  var iv = setInterval(function(){\n"
    "    if (++tries > 200) { clearInterval(iv); return; }\n"
    "    if (!window.__dssDebugJumpTarget || typeof jQuery === 'undefined') return;\n"
    "    var story = jQuery('tw-story');\n"
    "    if (!story.length || !story.find('tw-passage').length) return;\n"
    "    clearInterval(iv);\n"
    "    var t = window.__dssDebugJumpTarget; delete window.__dssDebugJumpTarget;\n"
    "    /* Harlowe reads linkPassageName from the tw-expression around a tw-link. */\n"
    "    var expr = jQuery('<tw-expression style=\"display:none\"></tw-expression>');\n"
    "    var link = jQuery('<tw-link tabindex=\"0\">JUMP</tw-link>');\n"
    "    expr.append(link); story.find('tw-passage').first().append(expr);\n"
    "    expr.data('linkPassageName', t);\n"
    "    link.trigger('click');\n"
    "  }, 50);\n"
    "})();\n"
    "</script>"
    "<!--DSS-PREVIEW-BOOT-END-->"
)
html_content = re.sub(r"<!--DSS-PREVIEW-BOOT-START-->.*?<!--DSS-PREVIEW-BOOT-END-->\n?", "", html_content, flags=re.S)
# the pre-2026-09-23 hand-edited copy, if this html still carries it
html_content = re.sub(r'<script id="dss-debug-boot">.*?</script>\n?', "", html_content, count=1, flags=re.S)
_engine = '<script title="Twine engine code"'
if html_content.count(_engine) == 1:
    html_content = html_content.replace(_engine, PREVIEW_BOOT + "\n\n" + _engine, 1)
    print("Placed the preview boot hook before the Twine engine")
else:
    print("WARNING: could not find the Twine engine script tag — preview boot hook not placed")

# Write the updated HTML
with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"Wrote {len(passages)} passages to HTML file")
print("Done!")
