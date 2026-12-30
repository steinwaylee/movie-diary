"""Read only diary.csv from a Letterboxd ZIP. Emit a private review queue."""
import argparse
import csv
import datetime as dt
import io
import json
import sys
import zipfile
from pathlib import Path


def extract(archive, year):
    with zipfile.ZipFile(archive) as z:
        with z.open("diary.csv") as raw:
            reader = csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))
            required = {"Name", "Year", "Rating", "Watched Date"}
            if not required.issubset(reader.fieldnames or []):
                raise ValueError("diary.csv 缺少必要字段")
            rows = []
            for row in reader:
                if not row["Watched Date"]:
                    continue
                date = dt.date.fromisoformat(row["Watched Date"])
                if date.year != year:
                    continue
                rows.append({
                    "title": row["Name"],
                    "year": int(row["Year"]) if row["Year"] else None,
                    "date": date.strftime("%m.%d"),
                    "rating": float(row["Rating"]) if row["Rating"] else None,
                })
    return sorted(rows, key=lambda row: row["date"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("year", type=int)
    args = parser.parse_args()
    rows = extract(args.archive, args.year)
    print(json.dumps(rows, indent=2, ensure_ascii=False))
    print(f"{args.year} 年共 {len(rows)} 条日记，未评分 {sum(r['rating'] is None for r in rows)} 条。", file=sys.stderr)


if __name__ == "__main__":
    main()
