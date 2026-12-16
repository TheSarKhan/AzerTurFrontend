import { useLocations } from '../lib/queries';

/** Where to travel, picked from the cities the platform knows, grouped by country; a whole country can be picked too. */
export function DestinationSelect({ city, country, onChange, className }: {
  city: string;
  country: string;
  onChange: (next: { city: string; country: string }) => void;
  className?: string;
}) {
  const groups = useLocations();
  const value = city ? `city:${city}` : country ? `country:${country}` : '';
  return (
    <select className={className} aria-label="İstiqamət" value={value}
      onChange={(e) => {
        const [kind, id = ''] = e.target.value.split(':');
        onChange({ city: kind === 'city' ? id : '', country: kind === 'country' ? id : '' });
      }}>
      <option value="">Bütün istiqamətlər</option>
      {groups.map((g) => (
        <optgroup key={g.id} label={g.name}>
          <option value={`country:${g.id}`}>Bütün {g.name}</option>
          {g.cities.map((c) => <option key={c.id} value={`city:${c.id}`}>{c.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
