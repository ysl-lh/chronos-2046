import { EXHIBIT_BY_ID } from '../../data/exhibits';
import { useContent } from '../../i18n';
import { useStoryText } from '../text';
import { HOLOGRAMS } from './data';

export function CityLegend() {
  const st = useStoryText();
  const content = useContent();
  const item = (id: string) => `${content.exhibits[id].title} (${EXHIBIT_BY_ID[id].year})`;
  return (
    <div className="sr-only" data-testid="city-legend">
      <p>{st.city.describe}</p>
      <ul>
        {HOLOGRAMS.map((h) => (
          <li key={h.field}>
            {st.city.fields[h.field]} — {st.ui.kind.real}: {item(h.real)}. {st.ui.kind.fiction}: {item(h.fiction)}.
          </li>
        ))}
      </ul>
    </div>
  );
}
