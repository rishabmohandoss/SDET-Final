# Usage: python3 -I scripts/buildAirports.py <ourairports airports.csv>
# Source: https://davidmegginson.github.io/ourairports-data/airports.csv (public domain)
import csv, json, sys
MEDIUM = "ISP HPN SWF ACY ABE MDT BTV MHT BGR ROA CHO ILM AVL GSP CAE GNV TLH VPS ECP DAB MLB EYW MOB HSV MSN LEX CHA BTR XNA FSD FAR RAP BZN MSO JAC RDM EUG MFR PSC SAF FLG MRY SBA CRP MFE AMA LBB MAF ASE EGE DRO ICT SGF CID FWA SBN TVC GRB".split()
dests = json.load(open("data/destinations.json"))
need = {d["nearestAirportIata"] for d in dests}
# Standard time offsets by state, with the airports that differ. TODO confirm.
OFF = {**{s: -5 for s in "CT DE DC FL GA IN KY ME MD MA MI NH NJ NY NC OH PA RI SC VT VA WV".split()},
       **{s: -6 for s in "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI".split()},
       **{s: -7 for s in "AZ CO ID MT NM UT WY".split()}, **{s: -8 for s in "CA NV OR WA".split()}, "AK": -9, "HI": -10, "PR": -4}
SPECIAL = {"PNS": -6, "VPS": -6, "ECP": -6, "ELP": -7, "TYS": -5, "CHA": -5, "EVV": -6, "RAP": -7}
intl = {d["nearestAirportIata"]: d["tzOffsetHours"] for d in dests if d["isInternational"]}
out = {}
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    code = r["iata_code"]
    if not code or r["scheduled_service"] != "yes": continue
    us = r["iso_country"] in ("US", "PR")
    if not (code in need or (us and (r["type"] == "large_airport" or (r["type"] == "medium_airport" and code in MEDIUM)))): continue
    state = r["iso_region"].split("-")[1] if us else ""
    if r["iso_country"] == "PR": state = "PR"
    out[code] = dict(iata=code, name=r["name"], city=r["municipality"], state=state, country=r["iso_country"],
        lat=round(float(r["latitude_deg"]), 5), lng=round(float(r["longitude_deg"]), 5),
        tzOffsetHours=SPECIAL.get(code, OFF[state]) if us else intl[code], isMajor=r["type"] == "large_airport")
missing = need - set(out)
assert not missing, f"missing destination airports: {missing}"
json.dump(sorted(out.values(), key=lambda a: a["iata"]), open("data/airports.json", "w"), indent=1, ensure_ascii=False)
us = [a for a in out.values() if a["country"] in ("US", "PR")]
print("airports", len(out), "US", len(us), "not found from medium list:", sorted(set(MEDIUM) - set(out)))
