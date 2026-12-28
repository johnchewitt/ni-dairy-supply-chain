"""Turns DAERA's milk price and production workbook into public/data/milk_series.json.

Run from the repository root, with the spreadsheet downloaded from
https://www.daera-ni.gov.uk/publications/milk-price-and-production-statistics-2000-onwards

    python3 scripts/build-milk-series.py "Milk Price and Production.xlsx" 2026-12-03

The second argument is the release date printed in the workbook. Needs openpyxl.
"""
import json
import sys

import openpyxl

MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
URL = 'https://www.daera-ni.gov.uk/publications/milk-price-and-production-statistics-2000-onwards'
# DAERA's "Milk Price and Production Statistics: Methodology, Notes and Revisions Policy", in our words.
NOTES = [
    'The price is the average paid to Northern Ireland farms: the value of all raw milk bought, divided by its litres. It is not any one processor\'s price.',
    'It includes retrospective bonuses paid so far and has transport charges taken off.',
    'Figures come from a compulsory monthly survey of milk buyers. Some smaller buyers are surveyed once a year.',
    'Prices for the latest 12 months are provisional, because later bonuses change them. Production for the latest month is provisional.',
    'Months are built from whole weeks, so some have five. Compare a month with the same month a year earlier, not with the month before.',
]


def read(sheet):
    """Each month's value, keyed by (year, month), from a table with years across and months down."""
    rows = [list(r) for r in sheet.iter_rows(values_only=True)]
    header = next(r for r in rows if 2000 in r)
    month_col = header.index(2000) - 1
    values = {}
    for row in rows:
        if len(row) > month_col and row[month_col] in MONTHS:
            month = MONTHS.index(row[month_col]) + 1
            for col, year in enumerate(header):
                if isinstance(year, int) and col < len(row) and isinstance(row[col], (int, float)):
                    values[(year, month)] = row[col]
    return values


def yearly(sheet):
    """The "Year" row as DAERA publishes it. For the current year it is the year to date."""
    rows = [list(r) for r in sheet.iter_rows(values_only=True)]
    header = next(r for r in rows if 2000 in r)
    row = next(r for r in rows if len(r) > header.index(2000) - 1 and r[header.index(2000) - 1] == 'Year')
    return [round(row[col], 4) for col, year in enumerate(header) if isinstance(year, int)]


def kept_direction(price, months_ahead):
    """Share of months where the move over the last few months carried on over the next few."""
    h = months_ahead
    pairs = [(price[i] - price[i - h], price[i + h] - price[i]) for i in range(h, len(price) - h) if price[i] != price[i - h]]
    return round(100 * sum((a > 0) == (b > 0) for a, b in pairs) / len(pairs))


def main(path, released):
    book = openpyxl.load_workbook(path, data_only=True, read_only=True)
    price, production = read(book['Milk Pricing']), read(book['Milk Production'])
    months = sorted(price)
    assert months == sorted(production), 'price and production cover different months'
    expected = [(2000 + i // 12, i % 12 + 1) for i in range(len(months))]
    assert months == expected, 'a month is missing'
    series = [price[m] for m in months]
    out = {
        'source': 'DAERA, Northern Ireland milk price and production statistics',
        'url': URL,
        'released': released,
        'from': '%d-%02d' % months[0],
        'to': '%d-%02d' % months[-1],
        'price_provisional_months': 12,
        'production_provisional_months': 1,
        'notes': NOTES,
        'outlook_note': (
            'These figures record what was paid. They are not a forecast. Tested on every month since 2000, the '
            f'direction of the last 3 months carried on over the next 3 only {kept_direction(series, 3)}% of the time, '
            f'and over 6 months {kept_direction(series, 6)}% of the time.'
        ),
        # DAERA's own yearly averages, which differ by up to 0.06p from averaging the months.
        'annual_price_ppl': yearly(book['Milk Pricing']),
        'price_ppl': [round(price[m], 4) for m in months],
        'production_m_litres': [round(production[m], 4) for m in months],
    }
    with open('public/data/milk_series.json', 'w') as f:
        json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
    print(len(months), 'months,', out['from'], 'to', out['to'])


if __name__ == '__main__':
    main(*sys.argv[1:3])
