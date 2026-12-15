// Sample data from the wireframes. This is the single source of truth for the app.

export type Destination = {
  id: string; name: string; region: string; label: string; wiki: string; price: number; cost: string;
  tags: string[]; best: string; scope: 'Domestic' | 'International'; area: string; summary: string;
};

export const DESTINATIONS: Destination[] = [
  { id: 'charleston', name: 'Charleston', region: 'South Carolina', label: 'Charleston, South Carolina', wiki: 'Rainbow_Row|Charleston,_South_Carolina', price: 2530, cost: '$$', tags: ['Food', 'History', 'Scenic'], best: 'Oct–Nov, Mar–May', scope: 'Domestic', area: 'Southeast', summary: 'Charleston is a port city on the South Carolina coast, founded in 1670. It is known for its preserved antebellum architecture, cobblestone streets and Lowcountry cooking.' },
  { id: 'mexico-city', name: 'Mexico City', region: 'Mexico', label: 'Mexico City, Mexico', wiki: 'Zócalo|Mexico_City', price: 2310, cost: '$$', tags: ['Food', 'History', 'Art'], best: 'Mar–May, Oct–Nov', scope: 'International', area: 'West', summary: 'Mexico City is a high altitude capital with world class museums, historic plazas and one of the best food scenes anywhere.' },
  { id: 'new-orleans', name: 'New Orleans', region: 'Louisiana', label: 'New Orleans, Louisiana', wiki: 'French_Quarter|New_Orleans', price: 3290, cost: '$$', tags: ['Food', 'History'], best: 'Feb–May', scope: 'Domestic', area: 'Southeast', summary: 'New Orleans is known for the French Quarter, live music and Creole cooking along the Mississippi River.' },
  { id: 'savannah', name: 'Savannah', region: 'Georgia', label: 'Savannah, Georgia', wiki: 'Forsyth_Park|Savannah,_Georgia', price: 2180, cost: '$$', tags: ['History', 'Scenic'], best: 'Mar–May, Oct–Nov', scope: 'Domestic', area: 'Southeast', summary: 'Savannah is a walkable city of shaded squares, oak lined streets and nineteenth century houses.' },
  { id: 'acadia', name: 'Acadia', region: 'Maine', label: 'Acadia, Maine', wiki: 'Acadia_National_Park', price: 1900, cost: '$$', tags: ['Scenic', 'Outdoors'], best: 'Jun–Sep', scope: 'Domestic', area: 'Northeast', summary: 'Acadia National Park covers much of Mount Desert Island, with granite peaks above a rocky Atlantic shore.' },
  { id: 'lisbon', name: 'Lisbon', region: 'Portugal', label: 'Lisbon, Portugal', wiki: 'Alfama|Lisbon', price: 3400, cost: '$$', tags: ['Food', 'Scenic'], best: 'Apr–Jun, Sep', scope: 'International', area: 'Northeast', summary: 'Lisbon spreads across seven hills above the Tagus River, with tiled facades, trams and old fishing quarters.' },
  { id: 'hudson', name: 'Hudson', region: 'New York', label: 'Hudson, New York', wiki: 'Hudson,_New_York', price: 1420, cost: '$$', tags: ['Art', 'Scenic'], best: 'Sep–Oct', scope: 'Domestic', area: 'Northeast', summary: 'Hudson is a small river town known for antiques, galleries and Hudson Valley views.' },
  { id: 'charlottesville', name: 'Charlottesville', region: 'Virginia', label: 'Charlottesville, Virginia', wiki: 'Monticello|Charlottesville,_Virginia', price: 1750, cost: '$$', tags: ['History', 'Scenic'], best: 'Sep–Nov', scope: 'Domestic', area: 'Southeast', summary: 'A college town near the Blue Ridge, home to Monticello and Virginia wine country.' },
  { id: 'charlotte', name: 'Charlotte', region: 'North Carolina', label: 'Charlotte, North Carolina', wiki: 'Charlotte,_North_Carolina', price: 1820, cost: '$$', tags: ['Food'], best: 'Apr–May, Oct', scope: 'Domestic', area: 'Southeast', summary: 'North Carolina’s largest city, with food halls, museums and a lively downtown.' },
  { id: 'key-west', name: 'Key West', region: 'Florida', label: 'Key West, Florida', wiki: 'Key_West', price: 2700, cost: '$$$', tags: ['Beaches', 'Food'], best: 'Nov–Apr', scope: 'Domestic', area: 'Southeast', summary: 'The southernmost city in the continental United States, with warm water and sunset piers.' },
];
export const destination = (id?: string) => DESTINATIONS.find((d) => d.id === id) ?? DESTINATIONS[0];

export type Attraction = {
  id: string; name: string; tags: string; blurb: string; price: string; visit: string; wiki: string; about: string; address: string;
};

export const ATTRACTIONS: Attraction[] = [
  { id: 'fort-sumter', name: 'Fort Sumter National Monument', tags: 'History · Outdoor', blurb: 'Where the Civil War began; reached by a 30 min ferry.', price: '$35', visit: '2 h 15', wiki: 'Fort_Sumter', about: 'A sea fort at the mouth of Charleston Harbor, where the first shots of the Civil War were fired in April 1861. Access is by concession ferry.', address: '340 Concord St, Charleston, SC · ferry dock' },
  { id: 'rainbow-row', name: 'Rainbow Row', tags: 'Scenic · Outdoor', blurb: 'A row of 13 pastel Georgian houses on East Bay Street.', price: 'Free', visit: '45 min', wiki: 'Rainbow_Row|Charleston,_South_Carolina', about: 'Thirteen colorful Georgian row houses on East Bay Street, restored in the twentieth century and among the most photographed spots in the city.', address: '83–107 East Bay St, Charleston, SC' },
  { id: 'middleton', name: 'Middleton Place', tags: 'History · Outdoor', blurb: 'America’s oldest landscaped gardens, from 1741.', price: '$38', visit: '3 h', wiki: 'Middleton_Place', about: 'A National Historic Landmark on the Ashley River with terraced gardens first laid out in 1741.', address: '4300 Ashley River Rd, Charleston, SC' },
  { id: 'gibbes', name: 'Gibbes Museum of Art', tags: 'Art · Indoor', blurb: 'Good rainy day stop, four centuries of Southern art.', price: '$15', visit: '1 h 30', wiki: 'Gibbes_Museum_of_Art', about: 'An art museum on Meeting Street with a collection spanning four centuries of American and Southern art.', address: '135 Meeting St, Charleston, SC' },
  { id: 'market', name: 'Charleston City Market', tags: 'Food · Covered', blurb: 'Four blocks of covered stalls and sweetgrass baskets.', price: 'Free', visit: '1 h', wiki: 'City_Market_(Charleston,_South_Carolina)|Charleston,_South_Carolina', about: 'One of the oldest public markets in the country, with local food and handmade goods.', address: '188 Meeting St, Charleston, SC' },
  { id: 'russell', name: 'Nathaniel Russell House', tags: 'History · Indoor', blurb: 'A Federal style mansion with a free flying staircase.', price: '$20', visit: '1 h', wiki: 'Nathaniel_Russell_House', about: 'An 1808 townhouse known for its cantilevered spiral staircase and restored interiors.', address: '51 Meeting St, Charleston, SC' },
  { id: 'waterfront', name: 'Waterfront Park', tags: 'Scenic · Outdoor', blurb: 'Pineapple Fountain and harbor swings.', price: 'Free', visit: '1 h', wiki: 'Charleston,_South_Carolina', about: 'A park on the Cooper River with fountains, piers and porch swings facing the harbor.', address: '1 Vendue Range, Charleston, SC' },
  { id: 'vendue', name: 'Check in, The Vendue', tags: 'Hotel · French Quarter', blurb: 'Your hotel for the trip.', price: 'Included', visit: '30 min', wiki: 'Charleston_Historic_District|Charleston,_South_Carolina', about: 'A boutique hotel in the French Quarter, a short walk from Waterfront Park.', address: '19 Vendue Range, Charleston, SC' },
  { id: 'husk', name: 'Husk restaurant', tags: 'Food · Indoor', blurb: 'Seasonal Southern cooking.', price: '$93', visit: '2 h', wiki: 'Husk_(restaurant)|Shrimp_and_grits', about: 'A well known Southern restaurant that builds its menu around local ingredients.', address: '76 Queen St, Charleston, SC' },
  { id: 'leons', name: 'Leon’s Oyster Shop', tags: 'Food · Indoor', blurb: 'Oysters and fried chicken in a converted garage.', price: '$35', visit: '1 h', wiki: 'Oyster|Shrimp_and_grits', about: 'A casual seafood spot popular for lunch.', address: '698 King St, Charleston, SC' },
];
export const attraction = (id?: string) => ATTRACTIONS.find((a) => a.id === id) ?? ATTRACTIONS[0];

export const HOLIDAYS = [
  { name: 'New Year’s Day', date: 'Fri Jan 1' }, { name: 'Martin Luther King Jr. Day', date: 'Mon Jan 18' },
  { name: 'Washington’s Birthday', date: 'Mon Feb 15' }, { name: 'Memorial Day', date: 'Mon May 31' },
  { name: 'Juneteenth', date: 'Sat Jun 19 · observed Fri Jun 18' }, { name: 'Independence Day', date: 'Sun Jul 4 · observed Mon Jul 5' },
  { name: 'Labor Day', date: 'Mon Sep 6' }, { name: 'Columbus Day', date: 'Mon Oct 11' }, { name: 'Veterans Day', date: 'Thu Nov 11' },
  { name: 'Thanksgiving Day', date: 'Thu Nov 25' }, { name: 'Christmas Day', date: 'Sat Dec 25 · observed Fri Dec 24' },
];

export const AIRPORTS = [
  { code: 'EWR', name: 'Newark Liberty', short: 'Newark', meta: '9 mi · 25 min' },
  { code: 'LGA', name: 'LaGuardia', short: 'LaGuardia', meta: '21 mi · 50 min' },
  { code: 'JFK', name: 'John F. Kennedy', short: 'John F. Kennedy', meta: '28 mi · 65 min' },
  { code: 'HPN', name: 'Westchester County', short: 'Westchester', meta: '38 mi · 60 min' },
  { code: 'TTN', name: 'Trenton-Mercer', short: 'Trenton', meta: '52 mi · 70 min' },
  { code: 'ISP', name: 'Long Island MacArthur', short: 'Islip', meta: '58 mi · 85 min' },
  { code: 'PHL', name: 'Philadelphia', short: 'Philadelphia', meta: '72 mi · 95 min' },
];

export const CATEGORIES = ['Flights', 'Stay', 'Local transport', 'Food', 'Activities', 'Other'];
export const ESTIMATE: [string, number][] = [['Flights', 354], ['Stay', 660], ['Local transport', 240], ['Food', 640], ['Activities', 400], ['Airport ground', 9], ['Buffer, 10%', 230]];
export const RATES: Record<string, number> = { USD: 1, MXN: 17.2, EUR: 0.92, GBP: 0.79, CAD: 1.36, JPY: 150, BSD: 1 };
export const DAYS = ['Thu 25', 'Fri 26', 'Sat 27', 'Sun 28'];

export type Expense = { id: string; title: string; usd: number; category: string; by: string; day: string; original?: string };
export const EXPENSES: Expense[] = [
  { id: 'e1', title: 'Fort Sumter ferry, 2 adults', usd: 70, category: 'Activities', by: 'Alex', day: 'FRI NOV 26' },
  { id: 'e2', title: 'Thanksgiving dinner, Husk', usd: 186, category: 'Food', by: 'Jordan', day: 'THU NOV 25' },
  { id: 'e3', title: 'Rideshare from CHS', usd: 34, category: 'Local transport', by: 'Jordan', day: 'THU NOV 25' },
  { id: 'e4', title: 'Flights EWR → CHS, 2 travelers', usd: 338, category: 'Flights', by: 'Alex', day: 'SAT OCT 2' },
  { id: 'e5', title: 'Hotel deposit, The Vendue', usd: 220, category: 'Stay', by: 'Alex', day: 'SAT OCT 2' },
];

export type PackItem = { id: string; group: string; text: string; packed: boolean; suggested: boolean };
const group = (name: string, packed: number, suggested: number, items: string[]): PackItem[] =>
  items.map((text, i) => ({ id: `${name}-${i}`, group: name, text, packed: i < packed, suggested: i < suggested }));
export const PACKING: PackItem[] = [
  ...group('Documents', 3, 2, ['Driver’s license or REAL ID', 'Boarding passes', 'Dinner reservation, Husk']),
  ...group('Clothes', 0, 3, ['Rain jacket', 'Walking shoes', 'Light sweater', 'Nice outfit for dinner', 'Socks', 'Sleepwear', 'Jeans', 'Shirts', 'Underwear'])
    .map((x, i) => ({ ...x, packed: [1, 4, 5, 6, 8].includes(i) })),
  ...group('Toiletries', 4, 2, ['Toothbrush', 'Toothpaste', 'Deodorant', 'Shampoo', 'Sunscreen', 'Razor', 'Medications', 'Lip balm']),
  ...group('Electronics', 3, 1, ['Phone charger', 'Headphones', 'Camera', 'Power bank', 'Watch charger', 'Laptop']),
  ...group('Other', 3, 1, ['Umbrella', 'Water bottle', 'Snacks', 'Book', 'Reusable bag', 'Sunglasses']),
];

export type Stop = { id: string; time: string; title: string; meta: string; price: string; estimate?: boolean; locked?: boolean; ref: string; next?: string };
export const ITINERARY: Stop[][] = [
  [
    { id: 's1', time: '12:30 PM', title: 'Check in, The Vendue', meta: 'Hotel · French Quarter', price: 'Included in stay', ref: 'vendue', next: 'Walk · 6 min' },
    { id: 's2', time: '2:00 PM', title: 'Waterfront Park', meta: '1 h · Outdoor', price: 'Free', ref: 'waterfront', next: 'Walk · 8 min' },
    { id: 's3', time: '3:15 PM', title: 'Rainbow Row', meta: '45 min · Outdoor', price: 'Free', ref: 'rainbow-row', next: 'Drive · 12 min' },
    { id: 's4', time: '6:30 PM', title: 'Thanksgiving dinner, Husk', meta: '2 h · Indoor · reserved', price: '$186 for 2', estimate: true, locked: true, ref: 'husk' },
  ],
  [
    { id: 's5', time: '9:30 AM', title: 'Fort Sumter National Monument', meta: '2 h 15 · Outdoor', price: '$70 for 2', estimate: true, ref: 'fort-sumter', next: 'Walk · 10 min' },
    { id: 's6', time: '1:00 PM', title: 'Lunch, Leon’s Oyster Shop', meta: '1 h · Indoor', price: '$70 for 2', estimate: true, ref: 'leons', next: 'Walk · 7 min' },
    { id: 's7', time: '3:00 PM', title: 'Waterfront stroll', meta: '1 h · Outdoor', price: 'Free', ref: 'waterfront' },
  ],
  [
    { id: 's8', time: '10:00 AM', title: 'Gibbes Museum of Art', meta: '1 h 30 · Indoor', price: '$30 for 2', estimate: true, ref: 'gibbes', next: 'Walk · 9 min' },
    { id: 's9', time: '12:30 PM', title: 'Charleston City Market', meta: '1 h · Covered', price: 'Free', ref: 'market', next: 'Walk · 5 min' },
    { id: 's10', time: '2:30 PM', title: 'Nathaniel Russell House', meta: '1 h · Indoor', price: '$40 for 2', estimate: true, ref: 'russell' },
  ],
  [
    { id: 's11', time: '10:00 AM', title: 'Middleton Place', meta: '3 h · Outdoor', price: '$76 for 2', estimate: true, ref: 'middleton' },
  ],
];

export type Notice = { id: string; title: string; time: string; body: string; today: boolean; unread: boolean; icon: string; go?: string; invite?: boolean; gone?: boolean };
export const NOTICES: Notice[] = [
  { id: 'n1', title: 'Itinerary ready', time: '9:14 AM', body: 'Charleston: 4 days, 11 activities.', today: true, unread: true, icon: 'list', go: '/itinerary' },
  { id: 'n2', title: 'Priya Shah invited you', time: '8:02 AM', body: 'Lisbon, Mar 18–26, 2028 · as Editor', today: true, unread: true, icon: 'invite', invite: true },
  { id: 'n3', title: 'Budget at 80%', time: '7:30 AM', body: 'Portland: $1,440 of $1,800 estimated.', today: true, unread: true, icon: 'wallet', go: '/budget' },
  { id: 'n4', title: 'Rain alert', time: 'Oct 7', body: 'Asheville, Sat Oct 9: 80% chance of rain. Indoor options added.', today: false, unread: false, icon: 'rain', go: '/weather' },
  { id: 'n5', title: 'Trip reminder', time: 'Oct 6', body: 'Asheville in 3 days. Packing list is 20 of 24.', today: false, unread: false, icon: 'bell', go: '/packing' },
  { id: 'n6', title: 'Itinerary ready', time: 'Dec 3', body: 'Lisbon: 9 days, 22 activities.', today: false, unread: false, icon: 'list', gone: true },
];
