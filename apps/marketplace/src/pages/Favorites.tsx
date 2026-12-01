import { TourGrid } from '../components/TourCard';
import { Crumb, Empty, useTitle } from '../components/ui';
import { useFavorites } from '../lib/favorites';

export function FavoritesPage() {
  useTitle('Seçilmişlər');
  const { saved } = useFavorites();
  const items = Object.values(saved);
  return (
    <main className="shell page-content">
      <Crumb items={[['Seçilmişlər']]} />
      <div className="results-title">
        <div>
          <h1>Seçilmişlər</h1>
          <p>Bəyəndiyin turlar bir yerdə.</p>
        </div>
      </div>
      {items.length === 0 ? (
        <Empty image="empty-favorites" title="Seçilmiş tur yoxdur" copy="Bəyəndiyin turları ürək işarəsinə toxunaraq burada saxla." to="/tours" action="Bütün turlara bax" />
      ) : (
        <>
          <div className="results-count">{items.length} tur</div>
          <TourGrid items={items} />
        </>
      )}
    </main>
  );
}
