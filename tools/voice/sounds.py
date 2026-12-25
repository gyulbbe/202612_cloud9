"""
Letters to sounds, in the notation that Kokoro's English voices were trained on.

The table that turns the sounds of espeak-ng into it is the one of misaki (https://github.com/hexgrad/misaki, Apache License 2.0).
"""
import re

import espeakng_loader
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
EspeakWrapper.set_library(espeakng_loader.get_library_path())
_espeak = EspeakBackend("en-us", preserve_punctuation=True, with_stress=True, tie="^")

_NOTATION = sorted({
    "ʔˌn̩": "tᵊn", "ʔn̩": "tᵊn", "ʔn": "tᵊn", "ʔ": "t", "a^ɪ": "I", "a^ʊ": "W", "d^ʒ": "ʤ", "e^ɪ": "A", "e": "A", "t^ʃ": "ʧ",
    "ɔ^ɪ": "Y", "ə^l": "ᵊl", "ʲo": "jo", "ʲə": "jə", "ʲ": "", "ɚ": "əɹ", "r": "ɹ", "x": "k", "ç": "k", "ɐ": "ə", "ɬ": "l", "̃": "",
}.items(), key=lambda pair: -len(pair[0]))
_AFTERWARD = (("o^ʊ", "O"), ("ɜːɹ", "ɜɹ"), ("ɜː", "ɜɹ"), ("ɪə", "iə"), ("ː", ""), ("o", "ɔ"), ("ɾ", "T"), ("^", ""), ("ɹɹ", "ɹ"))

# Read as text, "A Site" is any site.
_LETTERS = {"A": "ˈA", "B": "bˈi", "C": "sˈi"}
_STAND_IN, _ITS_SOUND = "Zed", r"z[ˈˌ]?ɛd"


def _plain(text):
    s = _espeak.phonemize([text])[0].strip()
    for a, b in _NOTATION:
        s = s.replace(a, b)
    s = re.sub(r"(\S)̩", r"ᵊ\1", s).replace("̩", "")
    for a, b in _AFTERWARD:
        s = s.replace(a, b)
    return s


def sounds(text):
    letters = []

    def hold(match):
        letters.append(_LETTERS[match[0]])
        return _STAND_IN

    parts = re.split(_ITS_SOUND, _plain(re.sub(r"\b[ABC]\b", hold, text)))
    if len(parts) != len(letters) + 1:
        raise ValueError(f"lost a letter in {text!r}: {parts}")
    return "".join(part + letter for part, letter in zip(parts, letters + [""]))
