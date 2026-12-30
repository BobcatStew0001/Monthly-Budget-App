import { createContext, ReactNode, useContext, useState } from 'react';
import { currentMonth } from '../utils/dates';

interface MonthState {
  month: string;
  setMonth: (month: string) => void;
}

const MonthContext = createContext<MonthState | null>(null);

// Holds the month chosen at the top of the app, so every page looks at the same one.
export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(currentMonth);
  return <MonthContext.Provider value={{ month, setMonth }}>{children}</MonthContext.Provider>;
}

export function useMonth(): MonthState {
  const state = useContext(MonthContext);
  if (!state) throw new Error('useMonth only works inside MonthProvider.');
  return state;
}
