import csv
import math
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path


LEARN_MATCHES = 64
WARMUP_MATCHES = LEARN_MATCHES // 4
OUTPUT_HEADER = (
    "match",
    "ability",
    "map",
    "player",
    "spot",
    "probability",
    "certainty",
    "low",
    "high",
)
S_VALUES = tuple(2**i for i in range(9))
KAPPA_VALUES = tuple(0.5 * 2**i for i in range(9))
HALF_LIFE_VALUES = (7, 14, 30, 60, 120, 240, 480, 960)
START = (S_VALUES.index(16), KAPPA_VALUES.index(32), HALF_LIFE_VALUES.index(60))


@dataclass(frozen=True)
class Record:
    match: int
    day: int
    ability: str
    agent: str
    map: str
    player: str
    rounds: int
    seen: tuple[int, ...]


@dataclass(frozen=True)
class Example:
    match: int
    day: int
    ability: str
    map: str
    player: str
    spot: int
    rounds: int
    observed: int
    league_rate: float
    history: tuple[tuple[int, int, tuple[int, ...]], ...]


def read_records(path):
    with path.open(newline="", encoding="utf-8") as source:
        return [
            Record(
                int(row["match"]),
                int(row["day"]),
                row["ability"],
                row["agent"],
                row["map"],
                row["player"],
                int(row["rounds"]),
                tuple(int(value) for value in row["seen"].split()),
            )
            for row in csv.DictReader(source)
        ]


def make_examples(records):
    matches = defaultdict(list)
    for record in records:
        matches[record.match].append(record)

    player_history = defaultdict(list)
    league_rounds = defaultdict(int)
    league_seen = defaultdict(int)
    learning = []
    future = []

    for match, match_records in matches.items():
        for record in match_records:
            family = (record.ability, record.agent, record.map)
            history = tuple(player_history[family + (record.player,)])
            player_rounds = sum(item[1] for item in history)
            league_n = league_rounds[family]

            if match >= WARMUP_MATCHES:
                destination = learning if match < LEARN_MATCHES else future
                if league_n >= 80 and player_rounds >= 8:
                    for spot, observed in enumerate(record.seen, start=1):
                        league_rate = (
                            league_seen[(family, spot)]
                            + 0.5 / (len(record.seen) + 1)
                        ) / (league_n + 0.5)
                        destination.append(
                            Example(
                                match,
                                record.day,
                                record.ability,
                                record.map,
                                record.player,
                                spot,
                                record.rounds,
                                observed,
                                league_rate,
                                history,
                            )
                        )

        # A match cannot teach the forecast for another player in that match.
        for record in match_records:
            family = (record.ability, record.agent, record.map)
            player_history[family + (record.player,)].append(
                (record.day, record.rounds, record.seen)
            )
            league_rounds[family] += record.rounds
            for spot, observed in enumerate(record.seen, start=1):
                league_seen[(family, spot)] += observed

    return learning, future


def beta_binomial_log_probability(observed, rounds, p, certainty):
    alpha = certainty * p
    beta = certainty * (1 - p)
    return (
        math.lgamma(rounds + 1)
        - math.lgamma(observed + 1)
        - math.lgamma(rounds - observed + 1)
        + math.lgamma(observed + alpha)
        + math.lgamma(rounds - observed + beta)
        - math.lgamma(rounds + alpha + beta)
        + math.lgamma(alpha + beta)
        - math.lgamma(alpha)
        - math.lgamma(beta)
    )


def forecast_parameters(example, indices):
    s = S_VALUES[indices[0]]
    kappa = KAPPA_VALUES[indices[1]]
    half_life = HALF_LIFE_VALUES[indices[2]]
    weighted_seen = []
    weights = []

    for day, rounds, seen in example.history:
        if rounds == 0:
            continue
        weight = (
            rounds
            * (kappa + 1)
            / (kappa + rounds)
            * 2 ** (-(example.day - day) / half_life)
        )
        if example.spot <= len(seen):
            rate = seen[example.spot - 1] / rounds
        else:
            rate = 0.0
        weights.append(weight)
        weighted_seen.append(weight * rate)

    film_weight = math.fsum(weights)
    p = (s * example.league_rate + math.fsum(weighted_seen)) / (s + film_weight)
    variance = 1 / (kappa + 1) + kappa / (kappa + 1) / (s + film_weight + 1)
    certainty = 1 / variance - 1
    return p, certainty


def score(examples, indices, ability=None):
    terms = []
    for example in examples:
        if ability is not None and example.ability != ability:
            continue
        p, certainty = forecast_parameters(example, indices)
        terms.append(
            beta_binomial_log_probability(
                example.observed, example.rounds, p, certainty
            )
        )
    return math.fsum(terms)


def tune(examples, start, ability=None):
    current = start
    current_score = score(examples, current, ability)

    while True:
        neighbors = set()
        for dimension, values in enumerate(
            (S_VALUES, KAPPA_VALUES, HALF_LIFE_VALUES)
        ):
            for change in (-1, 1):
                position = current[dimension] + change
                if 0 <= position < len(values):
                    candidate = list(current)
                    candidate[dimension] = position
                    neighbors.add(tuple(candidate))

        best = current
        best_score = current_score
        # Keeping the first equal-scoring neighbor makes the search repeatable.
        for candidate in sorted(neighbors):
            candidate_score = score(examples, candidate, ability)
            if candidate_score > best_score:
                best = candidate
                best_score = candidate_score

        if best == current:
            return current
        current = best
        current_score = best_score


def beta_binomial_range(p, certainty, rounds=12):
    log_probabilities = [
        beta_binomial_log_probability(k, rounds, p, certainty)
        for k in range(rounds + 1)
    ]
    probabilities = [math.exp(value) for value in log_probabilities]
    normalizer = math.fsum(probabilities)
    probabilities = [value / normalizer for value in probabilities]

    cumulative = 0.0
    low = rounds
    for k, probability in enumerate(probabilities):
        cumulative += probability
        if cumulative > 0.10:
            low = k
            break

    cumulative = 0.0
    high = 0
    for k in range(rounds, -1, -1):
        cumulative += probabilities[k]
        if cumulative > 0.10:
            high = k
            break
    return low, high


def main():
    directory = Path(__file__).resolve().parent
    learning, future = make_examples(read_records(directory / "film.csv"))

    common = tune(learning, START)
    settings = {}
    for ability in sorted({example.ability for example in learning}):
        pairs = {
            (example.match, example.player)
            for example in learning
            if example.ability == ability
        }
        settings[ability] = (
            tune(learning, common, ability) if len(pairs) >= 150 else common
        )

    with (directory / "forecasts.csv").open(
        "w", newline="", encoding="utf-8"
    ) as destination:
        writer = csv.writer(destination, lineterminator="\n")
        writer.writerow(OUTPUT_HEADER)
        for example in future:
            p, certainty = forecast_parameters(example, settings[example.ability])
            low, high = beta_binomial_range(p, certainty)
            writer.writerow(
                (
                    example.match,
                    example.ability,
                    example.map,
                    example.player,
                    example.spot,
                    repr(p),
                    repr(certainty),
                    low,
                    high,
                )
            )


if __name__ == "__main__":
    main()
