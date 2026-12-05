from collections import Counter
from pathlib import Path
import csv

root = Path(__file__).resolve().parents[1]
def rows(relative_path):
    with (root / relative_path).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file, delimiter="\t"))

manifest = rows("docs/ROUTES.tsv")
inventory = rows("docs/analysis/CLICKSLICE-URL-INVENTORY.tsv")
paths = {row["path"] for row in manifest}
assert len(paths) == len(manifest)
assert len({row["competitor_url"] for row in inventory}) == len(inventory)
for row in inventory:
    assert all(p in paths for p in row["rankingfy_destination_or_hub"].split("; ")), row
for name in ("AGENTS.md", "CLAUDE.md", "BOOTSTRAP-PROMPT.md", "docs/DESIGN-MOTION.md",
             "docs/SEARCH-AND-CAMPAIGNS.md", "docs/VERIFICATION.md"):
    assert (root / name).stat().st_size > 0
print(f"{len(inventory)} unique competitor URLs. {len(paths)} Rankingfy routes.")
print(dict(Counter(row["status"] for row in manifest)))
