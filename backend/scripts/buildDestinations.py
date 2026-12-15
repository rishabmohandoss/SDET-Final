# Hand written catalog. Tiers, season multipliers, demand, coordinates and climate notes are TODO confirm.
import json
CHECKED = "2026-12-10"
SHAPE = {
 "beach_se": [1.0,1.05,1.2,1.15,1.05,1.0,1.0,0.9,0.8,0.9,0.95,1.05],
 "mild_se":  [0.85,0.9,1.15,1.2,1.1,1.0,0.95,0.9,0.9,1.1,1.05,0.95],
 "tropical": [1.25,1.25,1.25,1.1,0.9,0.9,0.95,0.85,0.8,0.85,1.0,1.25],
 "summer":   [0.8,0.8,0.9,1.0,1.1,1.2,1.25,1.2,1.1,1.0,0.85,0.9],
 "desert":   [1.1,1.2,1.25,1.15,1.0,0.8,0.75,0.75,0.9,1.1,1.1,1.05],
 "even":     [0.95,0.95,1.05,1.05,1.05,1.15,1.15,1.1,1.05,1.0,0.95,1.05],
}
VISA = {
 "CA": ("US citizens do not need a visa or an eTA to travel to Canada. Carry a passport.", "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/entry-requirements-country.html", CHECKED),
 "MX": ("US citizens may not require a visa for tourism or unpaid activities of up to 180 days. Carry a valid passport. Admission is decided at the port of entry.", "https://consulmex.sre.gob.mx/sacramento/index.php/visas-para-extranjeros", CHECKED),
 "BS": ("Travelers who are not Bahamian citizens or residents must present a passport valid for at least six months at entry. Check visa rules before you go.", "https://www.bahamas.com/entry-requirements", CHECKED),
 "CR": ("No visa is listed. The embassy page states a maximum stay of 180 days in one place and 90 days in another, so confirm before a long stay. Passport valid at least one day from entry.", "https://www.embassycr.org/en/no-visa", CHECKED),
 "GB": ("US nationals usually need an Electronic Travel Authorisation (ETA) rather than a visa. It costs 20 pounds and allows visits of up to 6 months.", "https://www.gov.uk/guidance/apply-for-an-electronic-travel-authorisation-eta", CHECKED),
}
VISA["PT"] = ("US citizens are on Portugal's list of nationalities exempt from the Schengen short-stay visa. Check the permitted length of stay before a long trip.", "https://vistos.mne.gov.pt/pt/vistos-schengen/informacao-geral/quem-precisa-de-visto", CHECKED)
SCHENGEN = "Schengen short stays are limited to 90 days in any 180-day period. Confirm on the official site whether a US passport holder needs a visa."
VISA["FR"] = (SCHENGEN, "https://www.diplomatie.gouv.fr/fr/services-aux-etrangers/visiter-la-france/ees-le-nouveau-systeme-europeen-de-gestion-des-frontieres-entre-en-service-le-10-avril-2026", CHECKED)
VISA["IT"] = (SCHENGEN, "https://vistoperitalia.esteri.it/", CHECKED)
VISA["ES"] = (SCHENGEN, "https://www.exteriores.gob.es/Consulados/nuevayork/en/ServiciosConsulares/Paginas/Consular/Condiciones-de-entrada-en-Espana.aspx", CHECKED)
VISA["JP"] = ("Passport holders of some countries need no visa for tourism stays of 90 days or less. This page does not name the US, so confirm on the Ministry of Foreign Affairs list it links to.", "https://www.japan.travel/en/plan/visa-info/", CHECKED)
VISA["IE"] = ("Holidays of less than 90 days are allowed. Travelers from visa required countries must apply first. This page does not say whether the US is one, so confirm before you go.", "https://www.irishimmigration.ie/coming-to-visit-ireland/", CHECKED)
UNCHECKED = {"IS": "https://island.is/en/o/directorate-of-immigration"}
# slug|name|region|country|lat|lng|airport|currency|tz|stay,transport,food,activities|shape|demand|interests|wiki|climate
ROWS = """
charleston-sc|Charleston|South Carolina|US|32.7765|-79.9311|CHS|USD|-5|3,2,3,2|mild_se|1.05|history,food,architecture,beach|Charleston, South Carolina|Mild winters; hot, humid summers with storms.
savannah-ga|Savannah|Georgia|US|32.0809|-81.0912|SAV|USD|-5|2,2,2,2|mild_se|1.0|history,architecture,food,nature|Savannah, Georgia|Warm and humid; spring and fall are the most comfortable.
new-orleans-la|New Orleans|Louisiana|US|29.9511|-90.0715|MSY|USD|-6|2,2,3,2|mild_se|1.05|music,food,nightlife,history|New Orleans|Humid subtropical; summers are very hot, hurricane season June to November.
miami-fl|Miami|Florida|US|25.7617|-80.1918|MIA|USD|-5|3,3,3,3|beach_se|1.1|beach,nightlife,food,art|Miami|Warm all year; rainy and humid June to October.
key-west-fl|Key West|Florida|US|24.5551|-81.7800|EYW|USD|-5|4,2,3,3|beach_se|1.15|beach,nature,nightlife,history|Key West|Warm all year; hurricane season June to November.
orlando-fl|Orlando|Florida|US|28.5384|-81.3792|MCO|USD|-5|2,3,2,4|even|1.05|family|Orlando, Florida|Hot summers with afternoon storms; mild winters.
nashville-tn|Nashville|Tennessee|US|36.1627|-86.7816|BNA|USD|-6|3,2,2,2|mild_se|1.05|music,food,nightlife,history|Nashville, Tennessee|Four seasons; warm, humid summers and cool winters.
austin-tx|Austin|Texas|US|30.2672|-97.7431|AUS|USD|-6|2,2,2,2|mild_se|1.0|music,food,nightlife,nature|Austin, Texas|Very hot summers; mild winters.
san-antonio-tx|San Antonio|Texas|US|29.4241|-98.4936|SAT|USD|-6|2,2,2,2|mild_se|0.95|history,family,food,culture|San Antonio|Hot summers; mild winters.
denver-co|Denver|Colorado|US|39.7392|-104.9903|DEN|USD|-7|2,2,2,2|summer|1.0|hiking,nature,food,art|Denver|Sunny and dry; cold, snowy spells in winter.
santa-fe-nm|Santa Fe|New Mexico|US|35.6870|-105.9378|SAF|USD|-7|3,3,2,2|summer|0.95|art,culture,history,hiking|Santa Fe, New Mexico|High desert; cool nights all year, cold winters.
phoenix-az|Phoenix|Arizona|US|33.4484|-112.0740|PHX|USD|-7|2,3,2,2|desert|1.0|hiking,nature,art|Phoenix, Arizona|Extreme summer heat; pleasant winters.
las-vegas-nv|Las Vegas|Nevada|US|36.1699|-115.1398|LAS|USD|-8|2,2,3,4|desert|1.0|nightlife,food,nature|Las Vegas|Desert; very hot summers and cool winter nights.
san-diego-ca|San Diego|California|US|32.7157|-117.1611|SAN|USD|-8|3,3,3,3|even|1.05|beach,nature,family,food|San Diego|Mild and dry most of the year.
los-angeles-ca|Los Angeles|California|US|34.0522|-118.2437|LAX|USD|-8|3,4,3,3|even|1.1|beach,art,food,nightlife|Los Angeles|Mild, with dry summers and occasional winter rain.
san-francisco-ca|San Francisco|California|US|37.7749|-122.4194|SFO|USD|-8|4,3,4,3|even|1.1|food,art,architecture,nature|San Francisco|Cool and often foggy in summer; mild winters.
seattle-wa|Seattle|Washington|US|47.6062|-122.3321|SEA|USD|-8|3,3,3,3|summer|1.05|nature,food,music,art|Seattle|Dry, mild summers; grey and rainy from fall to spring.
portland-or|Portland|Oregon|US|45.5152|-122.6784|PDX|USD|-8|2,2,2,2|summer|0.95|food,nature,art,hiking|Portland, Oregon|Dry summers; rainy winters.
portland-me|Portland|Maine|US|43.6591|-70.2568|PWM|USD|-5|3,2,3,2|summer|1.0|food,nature,history|Portland, Maine|Pleasant summers; cold, snowy winters.
boston-ma|Boston|Massachusetts|US|42.3601|-71.0589|BOS|USD|-5|4,2,3,3|summer|1.05|history,food,culture,architecture|Boston|Four seasons; cold winters, warm summers.
washington-dc|Washington|District of Columbia|US|38.9072|-77.0369|DCA|USD|-5|3,2,3,1|mild_se|1.05|history,art,culture,architecture|Washington, D.C.|Hot, humid summers; blossom season in early spring.
chicago-il|Chicago|Illinois|US|41.8781|-87.6298|ORD|USD|-6|3,2,3,3|summer|1.0|architecture,food,art,music|Chicago|Warm summers; very cold, windy winters.
asheville-nc|Asheville|North Carolina|US|35.5951|-82.5515|AVL|USD|-5|2,3,2,2|summer|0.95|hiking,nature,food,music|Asheville, North Carolina|Mountain climate; mild summers, busy fall colour season.
honolulu-hi|Honolulu|Hawaii|US|21.3069|-157.8583|HNL|USD|-10|4,3,4,3|tropical|1.1|beach,nature,hiking,family|Honolulu|Warm all year; wetter in winter.
san-juan-pr|San Juan|Puerto Rico|US|18.4655|-66.1057|SJU|USD|-4|3,2,2,2|tropical|1.0|beach,history,food,nightlife|San Juan, Puerto Rico|Tropical; hurricane season June to November.
mexico-city|Mexico City|Mexico City|MX|19.4326|-99.1332|MEX|MXN|-6|2,1,2,2|even|0.95|history,art,food,culture|Mexico City|Mild highland climate; rainy June to September.
cancun|Cancun|Quintana Roo|MX|21.1619|-86.8515|CUN|MXN|-5|3,2,2,3|tropical|1.05|beach,nature,nightlife,family|Cancún|Tropical; hurricane season June to November.
montreal|Montreal|Quebec|CA|45.5019|-73.5674|YUL|CAD|-5|2,2,3,2|summer|1.0|food,culture,history,music|Montreal|Warm summers; long, very cold winters.
toronto|Toronto|Ontario|CA|43.6532|-79.3832|YYZ|CAD|-5|3,2,3,2|summer|1.0|food,art,culture,family|Toronto|Warm summers; cold winters.
vancouver|Vancouver|British Columbia|CA|49.2827|-123.1207|YVR|CAD|-8|3,2,3,2|summer|1.05|nature,hiking,food|Vancouver|Mild; rainy from fall to spring.
nassau|Nassau|New Providence|BS|25.0443|-77.3504|NAS|BSD|-5|4,3,4,3|tropical|1.1|beach,nature,family|Nassau, Bahamas|Warm all year; hurricane season June to November.
san-jose-cr|San Jose|San Jose|CR|9.9281|-84.0907|SJO|CRC|-6|2,2,2,2|tropical|0.95|nature,hiking,culture|San José, Costa Rica|Mild highland climate; rainy May to November.
london|London|England|GB|51.5074|-0.1278|LHR|GBP|0|4,3,3,3|summer|1.15|history,art,culture,architecture|London|Mild and changeable; rain in any season.
paris|Paris|Ile-de-France|FR|48.8566|2.3522|CDG|EUR|1|4,2,3,3|summer|1.15|art,food,history,architecture|Paris|Mild springs and autumns; occasional summer heatwaves.
lisbon|Lisbon|Lisbon|PT|38.7223|-9.1393|LIS|EUR|0|2,1,2,2|summer|1.0|food,history,nature,music|Lisbon|Sunny, dry summers; mild, wetter winters.
rome|Rome|Lazio|IT|41.9028|12.4964|FCO|EUR|1|3,2,3,3|summer|1.1|history,art,food,architecture|Rome|Hot summers; mild winters.
barcelona|Barcelona|Catalonia|ES|41.3874|2.1686|BCN|EUR|1|3,2,2,3|summer|1.1|architecture,beach,food,nightlife|Barcelona|Mediterranean; warm summers and mild winters.
reykjavik|Reykjavik|Capital Region|IS|64.1466|-21.9426|KEF|ISK|0|4,3,4,4|summer|1.05|nature,hiking,culture|Reykjavík|Cool summers with long days; cold, dark winters.
dublin|Dublin|Leinster|IE|53.3498|-6.2603|DUB|EUR|0|3,2,3,2|summer|1.0|history,music,culture,nightlife|Dublin|Mild, damp and changeable all year.
tokyo|Tokyo|Kanto|JP|35.6762|139.6503|HND|JPY|9|3,2,2,3|even|1.15|food,culture,shopping,architecture|Tokyo|Hot, humid summers; cool, dry winters.
""".strip().split("\n")
out = []
for row in ROWS:
    slug,name,region,country,lat,lng,ap,cur,tz,tiers,shape,demand,interests,wiki,climate = row.split("|")
    s,t,f,a = map(int, tiers.split(","))
    intl = country != "US"
    d = dict(slug=slug,name=name,region=region,country=country,isInternational=intl,lat=float(lat),lng=float(lng),
        nearestAirportIata=ap,currency=cur,tzOffsetHours=int(tz),stayTier=s,transportTier=t,foodTier=f,activitiesTier=a,
        seasonMultipliers=SHAPE[shape],demandMultiplier=float(demand),interests=interests.split(","),wikiTitle=wiki,climateNote=climate,active=True)
    if intl:
        if country in VISA: d["visaNote"],d["visaUrl"],d["visaCheckedOn"] = VISA[country]
        else: d.update(visaNote="Check the official requirements", visaUrl=UNCHECKED[country], visaCheckedOn="")
    out.append(d)
assert len(out)==40 and sum(d["isInternational"] for d in out)==15
json.dump(out, open("data/destinations.json","w"), indent=1, ensure_ascii=False)
print("destinations", len(out))
