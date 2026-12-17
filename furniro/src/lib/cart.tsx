'use client';

import * as React from 'react';
import { apiFetch } from './api';
import { seedProducts } from './data';
import type { Product } from './types';

export type CartLine = { id: string; qty: number };

type StoreState = {
  cart: CartLine[];
  wishlist: string[];
  compare: string[];
};

type Store = StoreState & {
  products: Product[];
  productsLoading: boolean;
  refreshProducts: () => Promise<void>;
  getProduct: (id: string) => Product | undefined;
  cartCount: number;
  ready: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  addToCart: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleWishlist: (id: string) => boolean;
  toggleCompare: (id: string) => boolean;
};

const STORAGE_KEY = 'mocgia-store';
export const COMPARE_LIMIT = 3;
const empty: StoreState = { cart: [], wishlist: [], compare: [] };

const StoreContext = React.createContext<Store | null>(null);

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<StoreState>(empty);
  const [products, setProducts] = React.useState<Product[]>(seedProducts);
  const [productsLoading, setProductsLoading] = React.useState(true);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [wishlistOpen, setWishlistOpen] = React.useState(false);
  const loaded = React.useRef(false);
  const [ready, setReady] = React.useState(false);

  const refreshProducts = React.useCallback(async () => {
    try {
      const res = await apiFetch('/api/products', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { products?: Product[] };
        if (Array.isArray(data.products)) {
          setProducts(data.products);
        }
      }
    } catch {
      /* Fallback to seedProducts */
    } finally {
      setProductsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (saved) setState({ ...empty, ...saved });
    } catch {
      /* storage blocked or corrupt: start empty */
    }
    loaded.current = true;
    setReady(true);
    void refreshProducts();
  }, [refreshProducts]);

  React.useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* private mode */
    }
  }, [state]);

  const store = React.useMemo<Store>(
    () => ({
      ...state,
      products,
      productsLoading,
      refreshProducts,
      getProduct: (id: string) => products.find((p) => p.id === id),
      cartCount: state.cart.reduce((sum, line) => sum + line.qty, 0),
      ready,
      cartOpen,
      setCartOpen,
      searchOpen,
      setSearchOpen,
      wishlistOpen,
      setWishlistOpen,
      addToCart: (id, qty = 1) =>
        setState((s) => {
          const line = s.cart.find((l) => l.id === id);
          const cart = line
            ? s.cart.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l))
            : [...s.cart, { id, qty }];
          return { ...s, cart };
        }),
      setQty: (id, qty) =>
        setState((s) => ({
          ...s,
          cart: qty > 0 ? s.cart.map((l) => (l.id === id ? { ...l, qty } : l)) : s.cart.filter((l) => l.id !== id),
        })),
      removeFromCart: (id) => setState((s) => ({ ...s, cart: s.cart.filter((l) => l.id !== id) })),
      clearCart: () => setState((s) => ({ ...s, cart: [] })),
      toggleWishlist: (id) => {
        const added = !state.wishlist.includes(id);
        setState((s) => ({ ...s, wishlist: toggle(s.wishlist, id) }));
        return added;
      },
      toggleCompare: (id) => {
        const added = !state.compare.includes(id);
        setState((s) => ({ ...s, compare: toggle(s.compare, id).slice(-COMPARE_LIMIT) }));
        return added;
      },
    }),
    [state, products, productsLoading, refreshProducts, cartOpen, searchOpen, wishlistOpen, ready],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = React.useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
