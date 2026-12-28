"""How far past prices alone say where the NI milk price is going. Run from the repository root."""
import json

series = json.load(open('public/data/milk_series.json'))
p = series['price_ppl']
months = [(2000 + i // 12, i % 12 + 1) for i in range(len(p))]

for h in (1, 3, 6):
    pairs = [(p[i] - p[i - h], p[i + h] - p[i]) for i in range(h, len(p) - h) if p[i] != p[i - h]]
    same = sum((a > 0) == (b > 0) for a, b in pairs) / len(pairs)
    print(f'{h} months: the price kept moving the same way {same:.0%} of the time')

# The range that held 8 times in 10 up to each month, tested on what came next.
for h in (3, 6):
    inside = tested = 0
    for i in range(120, len(p) - h):
        past = sorted(p[j + h] - p[j] for j in range(i - h))
        inside += past[int(0.1 * len(past))] <= p[i + h] - p[i] <= past[int(0.9 * len(past))]
        tested += 1
    print(f'{h} months: a "likely 80%" range from history held {inside / tested:.0%} of the time')

for name, month in (('May', 5), ('November', 11)):
    ratios = []
    for i, (year, m) in enumerate(months):
        in_year = [p[j] for j, (y, _) in enumerate(months) if y == year]
        if m == month and len(in_year) == 12:
            ratios.append(p[i] / (sum(in_year) / 12))
    print(f"{name}: {sum(ratios) / len(ratios) - 1:+.0%} against its year's average")
