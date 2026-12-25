import csv
import math
from collections import defaultdict
from pathlib import Path


SOURCE = Path(__file__).with_name("film.csv")
DESTINATION = Path(__file__).with_name("forecasts.csv")
S_VALUES = [2**i for i in range(9)]
K_VALUES = [0.5 * 2**i for i in range(9)]
H_VALUES = [7, 14, 30, 60, 120, 240, 480, 960]
SEARCH_VALUES = (S_VALUES, K_VALUES, H_VALUES)


def read_film():
    with SOURCE.open(newline="", encoding="utf-8") as source:
        rows = []
        for item in csv.DictReader(source):
            rows.append({
                "match": int(item["match"]),
                "day": int(item["day"]),
                "ability": item["ability"],
                "agent": item["agent"],
                "map": item["map"],
                "player": item["player"],
                "rounds": int(item["rounds"]),
                "seen": [int(value) for value in item["seen"].split()],
            })
    return rows


def beta_binomial_log_probability(n, seen, p, certainty):
    alpha = certainty * p
    beta = certainty * (1 - p)
    return (
        math.lgamma(n + 1) - math.lgamma(seen + 1) - math.lgamma(n - seen + 1)
        + math.lgamma(seen + alpha) + math.lgamma(n - seen + beta)
        - math.lgamma(n + alpha + beta) + math.lgamma(alpha + beta)
        - math.lgamma(alpha) - math.lgamma(beta)
    )


def estimate(case, strength, spread, half_life):
    day, rounds, _, league_rate, history = case
    weighted_seen = 0.0
    total_weight = 0.0
    for old_day, old_rounds, old_seen in history:
        weight = (old_rounds * (spread + 1) / (spread + old_rounds)
                  * 2 ** (-(day - old_day) / half_life))
        weighted_seen += weight * old_seen / old_rounds
        total_weight += weight
    probability = (strength * league_rate + weighted_seen) / (strength + total_weight)
    variance = (1 / (spread + 1) + spread / (spread + 1)
                / (strength + total_weight + 1))
    certainty = 1 / variance - 1
    return probability, certainty


def score(cases, parameters):
    strength, spread, half_life = parameters
    return sum(
        beta_binomial_log_probability(
            case[1], case[2], *estimate(case, strength, spread, half_life)
        )
        for case in cases
    )


def learn(cases, initial=(16, 32, 60)):
    current = list(initial)
    current_score = score(cases, current)
    while True:
        best = current
        best_score = current_score
        for dimension, choices in enumerate(SEARCH_VALUES):
            index = choices.index(current[dimension])
            for neighbor in (index - 1, index + 1):
                if 0 <= neighbor < len(choices):
                    candidate = current.copy()
                    candidate[dimension] = choices[neighbor]
                    candidate_score = score(cases, candidate)
                    # Stable ties make the unspecified search tie-break reproducible.
                    if candidate_score > best_score:
                        best, best_score = candidate, candidate_score
        if best == current:
            return tuple(current)
        current, current_score = best, best_score


def interval(probability, certainty, rounds=12):
    alpha = certainty * probability
    beta = certainty * (1 - probability)
    probabilities = []
    for seen in range(rounds + 1):
        log_probability = (
            math.lgamma(rounds + 1) - math.lgamma(seen + 1)
            - math.lgamma(rounds - seen + 1) + math.lgamma(seen + alpha)
            + math.lgamma(rounds - seen + beta) - math.lgamma(rounds + alpha + beta)
            + math.lgamma(alpha + beta) - math.lgamma(alpha) - math.lgamma(beta)
        )
        probabilities.append(math.exp(log_probability))
    low = next(k for k in range(rounds + 1) if sum(probabilities[:k + 1]) > 0.1)
    high = max(k for k in range(rounds + 1) if sum(probabilities[k:]) > 0.1)
    return low, high


def main():
    rows = read_film()
    matches = defaultdict(list)
    for row_index, row in enumerate(rows):
        matches[row["match"]].append((row_index, row))

    league = {}
    player_film = defaultdict(list)
    features = {}
    training_cases = []
    training_pairs = defaultdict(set)

    for match in sorted(matches):
        current_rows = matches[match]
        pending = []
        for row_index, row in current_rows:
            # Ability keeps numbered spots distinct; every record is on defense.
            scope = (row["ability"], row["agent"], row["map"])
            player_key = scope + (row["player"],)
            league_rounds, league_seen = league.get(scope, (0, [0] * len(row["seen"])))
            history = player_film[player_key]
            player_rounds = sum(old[1] for old in history)
            spots = []
            eligible = league_rounds >= 80 and player_rounds >= 8
            for spot, seen in enumerate(row["seen"]):
                rate = (league_seen[spot] + 0.5 / (len(row["seen"]) + 1)) / (league_rounds + 0.5)
                spot_history = tuple((old_day, old_rounds, old_seen[spot])
                                     for old_day, old_rounds, old_seen in history)
                case = (row["day"], row["rounds"], seen, rate, spot_history)
                spots.append(case)
                if 16 <= match < 64:
                    training_pairs[row["ability"]].add((row["player"], match))
                    if eligible:
                        training_cases.append((row["ability"], case))
            features[row_index] = (eligible, spots)
            pending.append((scope, player_key, row))

        # A match cannot teach the model before its own forecasts are made.
        for scope, player_key, row in pending:
            old_rounds, old_seen = league.get(scope, (0, [0] * len(row["seen"])))
            league[scope] = (old_rounds + row["rounds"],
                             [a + b for a, b in zip(old_seen, row["seen"])])
            player_film[player_key].append((row["day"], row["rounds"], row["seen"]))

    shared = learn([case for _, case in training_cases])
    parameters = {ability: shared for ability in training_pairs}
    for ability, pairs in training_pairs.items():
        if len(pairs) >= 150:
            parameters[ability] = learn(
                [case for kind, case in training_cases if kind == ability], shared
            )

    with DESTINATION.open("w", newline="", encoding="utf-8") as destination:
        writer = csv.writer(destination)
        writer.writerow(["match", "ability", "map", "player", "spot",
                         "probability", "certainty", "low", "high"])
        for row_index, row in enumerate(rows):
            if row["match"] < 64:
                continue
            eligible, spots = features[row_index]
            if not eligible:
                continue
            strength, spread, half_life = parameters[row["ability"]]
            for spot_index, case in enumerate(spots, start=1):
                probability, certainty = estimate(case, strength, spread, half_life)
                low, high = interval(probability, certainty)
                writer.writerow([
                    row["match"], row["ability"], row["map"], row["player"], spot_index,
                    format(probability, ".17g"), format(certainty, ".17g"), low, high,
                ])


if __name__ == "__main__":
    main()