'use client';

import * as React from 'react';
import { Checkbox, Drawer, Pagination, Select, Slider } from '@hummingbirdui/react';
import { LayoutGrid, Rows3, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/product/ProductCard';
import { categoryList } from '@/lib/data';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/lib/types';
import { perPageOptions, sortOptions, useShopQuery, type ShopQuery, type SortId } from './useShopQuery';

const PRICE_STEP = 100_000;
const discount = (p: Product) => (p.oldPrice ? 1 - p.price / p.oldPrice : 0);

function applyQuery(products: Product[], q: ShopQuery) {
  const search = q.search.trim().toLowerCase();
  const list = products.filter(
    (p) =>
      (!q.categories.length || q.categories.includes(p.category)) &&
      (!q.sale || !!p.oldPrice) &&
      (!q.fresh || p.badge?.tone === 'info') &&
      (q.min == null || p.price >= q.min) &&
      (q.max == null || p.price <= q.max) &&
      (!search || p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search)),
  );
  const sorters: Record<SortId, ((a: Product, b: Product) => number) | null> = {
    default: null,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name, 'vi'),
    sale: (a, b) => discount(b) - discount(a),
  };
  const sort = sorters[q.sort];
  return sort ? [...list].sort(sort) : list;
}

function pageList(page: number, total: number): (number | 'gap')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i && p - sorted[i - 1] > 1 ? (['gap', p] as const) : [p]));
}

export function ShopView({ initialProducts }: { initialProducts: Product[] }) {
  const { query, update } = useShopQuery();
  const top = React.useRef<HTMLDivElement>(null);
  const priceCeiling = React.useMemo(() => {
    const max = Math.max(10_000_000, ...initialProducts.map((p) => p.price));
    return Math.ceil(max / PRICE_STEP) * PRICE_STEP;
  }, [initialProducts]);

  const results = React.useMemo(() => applyQuery(initialProducts, query), [initialProducts, query]);

  const pageCount = Math.max(1, Math.ceil(results.length / query.show));
  const page = Math.min(query.page, pageCount);
  const from = results.length ? (page - 1) * query.show + 1 : 0;
  const to = Math.min(page * query.show, results.length);
  const visible = results.slice(from ? from - 1 : 0, to);

  const goTo = (p: number) => {
    update({ page: p });
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chips = [
    ...query.categories.map((c) => ({
      label: categoryList.find((x) => x.id === c)?.label ?? c,
      clear: () => update({ categories: query.categories.filter((x) => x !== c) }),
    })),
    ...(query.sale ? [{ label: 'Đang giảm giá', clear: () => update({ sale: false }) }] : []),
    ...(query.fresh ? [{ label: 'Hàng mới về', clear: () => update({ fresh: false }) }] : []),
    ...(query.search.trim() ? [{ label: `Từ khóa: "${query.search.trim()}"`, clear: () => update({ search: '' }) }] : []),
    ...(query.min != null || query.max != null
      ? [
          {
            label: `${formatPrice(query.min ?? 0)} – ${formatPrice(query.max ?? priceCeiling)}`,
            clear: () => update({ min: null, max: null }),
          },
        ]
      : []),
  ];
  const clearAll = () => update({ categories: [], sale: false, fresh: false, min: null, max: null, search: '' });

  const viewBtn =
    'grid size-9 cursor-pointer place-items-center text-black transition-colors hover:text-primary aria-pressed:text-black aria-[pressed=false]:text-[#9f9f9f]';

  return (
    <>
      <div ref={top} className="scroll-mt-24 bg-highlight lg:scroll-mt-28">
        <div className="container-page flex flex-wrap items-center gap-x-6 gap-y-4 py-5 lg:min-h-[6.25rem]">
          <div className="flex items-center gap-x-4 sm:gap-x-6">
            <Drawer direction="left">
              <Drawer.Trigger className="flex cursor-pointer items-center gap-2.5 text-lg font-medium text-black transition-colors hover:text-primary sm:text-xl">
                <SlidersHorizontal className="size-5 sm:size-6" strokeWidth={1.75} aria-hidden="true" />
                Bộ lọc
                {chips.length > 0 && (
                  <span className="grid size-5 place-items-center rounded-full bg-primary text-xs font-semibold text-white">
                    {chips.length}
                    <span className="sr-only"> đang lọc</span>
                  </span>
                )}
              </Drawer.Trigger>
              <FilterPanel
                products={initialProducts}
                priceCeiling={priceCeiling}
                query={query}
                update={update}
                count={results.length}
                clearAll={clearAll}
              />
            </Drawer>

            <div className="flex items-center gap-2" role="group" aria-label="Chế độ hiển thị">
              <button
                type="button"
                className={viewBtn}
                aria-pressed={query.view === 'grid'}
                aria-label="Dạng lưới"
                onClick={() => update({ view: 'grid', page })}
              >
                <LayoutGrid className="size-6" fill="currentColor" strokeWidth={1} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={viewBtn}
                aria-pressed={query.view === 'list'}
                aria-label="Dạng danh sách"
                onClick={() => update({ view: 'list', page })}
              >
                <Rows3 className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <span className="hidden h-[2.3125rem] w-0.5 bg-[#9f9f9f] sm:block" aria-hidden="true" />

            <p className="mb-0 hidden text-black sm:block" aria-live="polite">
              {results.length ? `Hiển thị ${from}–${to} / ${results.length} sản phẩm` : 'Không có sản phẩm'}
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:ms-auto sm:w-auto sm:gap-5">
            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9f9f9f]" />
              <input
                type="search"
                value={query.search}
                onChange={(e) => update({ search: e.target.value })}
                placeholder="Tìm nhanh..."
                aria-label="Tìm nhanh sản phẩm"
                className="h-11 w-full bg-white ps-9 pe-3 text-sm text-black placeholder:text-[#9f9f9f] focus:outline-1 focus:outline-primary sm:h-[3.4375rem]"
              />
            </div>

            <label className="flex shrink-0 items-center gap-2.5 text-base text-black">
              Hiển thị
              <Select
                className="shop-select w-14 px-0 text-center sm:w-[3.4375rem]"
                value={query.show}
                onChange={(e) => update({ show: Number(e.target.value) })}
              >
                {perPageOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex min-w-0 grow items-center gap-2.5 text-base whitespace-nowrap text-black sm:grow-0">
              Sắp xếp
              <Select
                className="shop-select w-full min-w-0 ps-3 text-base sm:w-[13rem] sm:ps-4"
                value={query.sort}
                onChange={(e) => update({ sort: e.target.value as SortId })}
              >
                {sortOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <p className="mb-0 w-full text-sm text-black sm:hidden" aria-live="polite">
            {results.length ? `Hiển thị ${from}–${to} / ${results.length} sản phẩm` : 'Không có sản phẩm'}
          </p>
        </div>
      </div>

      <section className="container-page pt-10 pb-16 lg:pt-[3.9375rem] lg:pb-[5.3125rem]" aria-label="Danh sách sản phẩm">
        {chips.length > 0 && (
          <div className="mx-auto mb-8 flex max-w-[77.25rem] flex-wrap items-center gap-2">
            <span className="me-1 text-subtle">Đang lọc theo:</span>
            {chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="flex cursor-pointer items-center gap-1.5 border border-primary/40 bg-primary-lighter px-3 py-1.5 text-sm font-medium text-highlight transition-colors hover:border-primary"
                aria-label={`Xóa bộ lọc ${chip.label}`}
              >
                {chip.label} <X className="size-3.5" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="ms-1 cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Xóa tất cả
            </button>
          </div>
        )}

        {visible.length ? (
          <ul
            className={`mx-auto mb-0 grid max-w-[77.25rem] list-none ps-0 ${
              query.view === 'grid'
                ? 'grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-8 sm:gap-y-8 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-10 xl:gap-x-8'
                : 'gap-6 lg:gap-8'
            }`}
          >
            {visible.map((product) => (
              <li key={product.id} className="flex [&>*]:w-full">
                <ProductCard product={product} layout={query.view} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto max-w-md py-16 text-center">
            <p className="mb-0 text-2xl font-semibold text-highlight">Không tìm thấy sản phẩm phù hợp</p>
            <p className="mt-2 mb-0 text-subtle">Hãy thử bỏ bớt điều kiện lọc hoặc mở rộng khoảng giá.</p>
            <button type="button" className="btn mt-6 font-semibold btn-outline-primary" onClick={clearAll}>
              Xóa bộ lọc
            </button>
          </div>
        )}

        {pageCount > 1 && (
          <Pagination className="mt-12 lg:mt-[4.375rem]" aria-label="Phân trang sản phẩm">
            <Pagination.Content className="shop-pages justify-center">
              {page > 1 && (
                <Pagination.Item>
                  <Pagination.Link asChild>
                    <button type="button" className="px-6" onClick={() => goTo(page - 1)}>
                      Trước
                    </button>
                  </Pagination.Link>
                </Pagination.Item>
              )}
              {pageList(page, pageCount).map((p, i) =>
                p === 'gap' ? (
                  <Pagination.Item key={`gap-${i}`} aria-hidden="true" className="px-1 text-xl text-muted">
                    …
                  </Pagination.Item>
                ) : (
                  <Pagination.Item key={p} active={p === page}>
                    <Pagination.Link asChild>
                      <button type="button" onClick={() => goTo(p)} aria-label={`Trang ${p}`}>
                        {p}
                      </button>
                    </Pagination.Link>
                  </Pagination.Item>
                ),
              )}
              {page < pageCount && (
                <Pagination.Item>
                  <Pagination.Link asChild>
                    <button type="button" className="px-6" onClick={() => goTo(page + 1)}>
                      Sau
                    </button>
                  </Pagination.Link>
                </Pagination.Item>
              )}
            </Pagination.Content>
          </Pagination>
        )}
      </section>
    </>
  );
}

function FilterPanel({
  products,
  priceCeiling,
  query,
  update,
  count,
  clearAll,
}: {
  products: Product[];
  priceCeiling: number;
  query: ShopQuery;
  update: (patch: Partial<ShopQuery>) => void;
  count: number;
  clearAll: () => void;
}) {
  const counts = React.useMemo(
    () => Object.fromEntries(categoryList.map((c) => [c.id, products.filter((p) => p.category === c.id).length])),
    [products],
  );
  const range: [number, number] = [query.min ?? 0, query.max ?? priceCeiling];
  const [draft, setDraft] = React.useState(range);
  React.useEffect(() => setDraft([query.min ?? 0, query.max ?? priceCeiling]), [query.min, query.max, priceCeiling]);

  const heading = 'float-none mb-4 text-lg font-semibold text-highlight';

  return (
    <Drawer.Content className="w-[min(22rem,90vw)]">
      <Drawer.Header className="border-b border-subtle px-6 py-5">
        <Drawer.Title className="mb-0 text-2xl font-semibold text-highlight">Bộ lọc sản phẩm</Drawer.Title>
        <Drawer.Description className="sr-only">Thu hẹp danh sách sản phẩm</Drawer.Description>
        <Drawer.Close
          className="ms-auto grid size-10 cursor-pointer place-items-center text-black hover:text-primary"
          aria-label="Đóng bộ lọc"
        >
          <X className="size-6" />
        </Drawer.Close>
      </Drawer.Header>

      <Drawer.Body className="flex flex-col gap-8 px-6 py-6">
        <fieldset>
          <legend className={heading}>Danh mục</legend>
          <div className="flex flex-col gap-3">
            {categoryList.map((c) => (
              <Checkbox
                key={c.id}
                checked={query.categories.includes(c.id)}
                onChange={(e) =>
                  update({
                    categories: e.target.checked
                      ? [...query.categories, c.id]
                      : query.categories.filter((x) => x !== c.id),
                  })
                }
                label={
                  <span className="flex w-full justify-between gap-4">
                    {c.label} <span className="text-muted">{counts[c.id] ?? 0}</span>
                  </span>
                }
              />
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={heading}>Khoảng giá</legend>
          <Slider
            min={0}
            max={priceCeiling}
            step={PRICE_STEP}
            minStepsBetweenThumbs={1}
            value={draft}
            onValueChange={(v) => setDraft([v[0], v[1]])}
            onValueCommit={(v) => update({ min: v[0] > 0 ? v[0] : null, max: v[1] < priceCeiling ? v[1] : null })}
            aria-label="Khoảng giá"
          />
          <p className="mt-3 mb-0 flex justify-between text-sm text-subtle">
            <span>{formatPrice(draft[0])}</span>
            <span>{formatPrice(draft[1])}</span>
          </p>
        </fieldset>

        <fieldset>
          <legend className={heading}>Trạng thái</legend>
          <div className="flex flex-col gap-3">
            <Checkbox checked={query.sale} onChange={(e) => update({ sale: e.target.checked })} label="Đang giảm giá" />
            <Checkbox
              checked={query.fresh}
              onChange={(e) => update({ fresh: e.target.checked })}
              label="Hàng mới về"
            />
          </div>
        </fieldset>

        <div className="mt-auto flex gap-3 border-t border-subtle pt-6">
          <button type="button" className="btn grow px-0 font-semibold btn-outline-primary" onClick={clearAll}>
            Đặt lại
          </button>
          <Drawer.Close className="btn grow px-0 font-semibold btn-primary">
            Xem {count} sản phẩm
          </Drawer.Close>
        </div>
      </Drawer.Body>
    </Drawer.Content>
  );
}
