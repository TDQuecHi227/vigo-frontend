import { createContext, useContext } from 'react';

export interface HomeSearchContextValue {
  query: string;
  setQuery: (value: string) => void;
  clearQuery: () => void;
}

const defaultHomeSearchValue: HomeSearchContextValue = {
  query: '',
  setQuery: () => {},
  clearQuery: () => {},
};

export const HomeSearchContext = createContext<HomeSearchContextValue>(defaultHomeSearchValue);

export function useHomeSearch(): HomeSearchContextValue {
  return useContext(HomeSearchContext);
}
