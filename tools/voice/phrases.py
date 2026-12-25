"""Everything a stand-in can hear, by name: "walk/c-garage" is "Go to C Garage." """
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# In VALORANT, to walk is to sneak. Nobody should do that here.
PLACES = {"walk": "Go to {}.", "towards": "Move towards {}.", "from": "From {}.", "wait": "Wait at {}."}
WORDS = {
    "count/three": "Three.", "count/two": "Two.", "count/one": "One.", "count/now": "Now!",
    "say/when-it-starts": "When it starts.", "say/now-play-freely": "Now play freely.",
}


def slug(name):
    """The same as Voice.slug in Kotlin."""
    return re.sub(r"[ /]", "-", name.lower())


def callouts():
    sheets = json.loads((ROOT / "pipeline/src/main/resources/maps.json").read_text(encoding="utf-8"))["maps"]
    side = {"Attacker Side": "Attacker", "Defender Side": "Defender"}
    return sorted({f"{side.get(c['zone'], c['zone'])} {c['name']}" for sheet in sheets for c in sheet["callouts"]})


# As an order, the short word would be misunderstood.
LONGER = {"gravity-well": "gravity well", "slow-orb": "slow orb"}


def abilities():
    """What players call them, as on every screen of the app."""
    text = (ROOT / "web/src/language/en.tsx").read_text(encoding="utf-8")
    kits = text[text.index("export const KITS"):text.index("const LINGO")]
    return {key.strip("'"): word for key, word in re.findall(r"('[a-z-]+'|[a-z]+): '([a-z ]+)'", kits)} | LONGER


def phrases():
    named = {f"{family}/{slug(place)}": words.format(place) for family, words in PLACES.items() for place in callouts()}
    used = {f"use/{key}": f"{word.capitalize()}." for key, word in sorted(abilities().items())}
    return {**named, **used, **WORDS}


if __name__ == "__main__":
    for name, words in phrases().items():
        print(name.ljust(32), words)
