import { Linking } from 'react-native';
import { Card, Header, ListRow, Screen, Txt } from '../ui';

const SOURCES: [string, string, string][] = [
  ['Open-Meteo', 'Weather and geocoding · CC BY 4.0', 'https://open-meteo.com'],
  ['GeoNames', 'Place names · CC BY 4.0', 'https://www.geonames.org'],
  ['Wikipedia', 'Summaries and photos · CC BY-SA 4.0', 'https://www.wikipedia.org'],
  ['OpenStreetMap contributors', 'Map tiles and places · ODbL', 'https://www.openstreetmap.org/copyright'],
  ['Nager.Date', 'Public holidays', 'https://date.nager.at'],
  ['Frankfurter', 'Exchange rates', 'https://frankfurter.dev'],
];

export default function Credits() {
  return (
    <Screen header={<Header title="Credits" />}>
      <Card>{SOURCES.map(([name, sub, url], i) => <ListRow key={name} title={name} sub={sub} last={i === SOURCES.length - 1} onPress={() => Linking.openURL(url)} />)}</Card>
      <Txt v="footnote">Prices are estimates; we never book for you.</Txt>
    </Screen>
  );
}
