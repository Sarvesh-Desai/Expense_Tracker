import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const { user } = useAuth();
  const [storedCurrency, setStoredCurrency] = useState(() => {
    const saved = localStorage.getItem('currency');
    return SYMBOLS[saved] ? saved : 'INR';
  });
  const currency = SYMBOLS[user?.currency] ? user.currency : storedCurrency;

  useEffect(() => {
    if (user?.currency && SYMBOLS[user.currency]) {
      localStorage.setItem('currency', user.currency);
    }
  }, [user?.currency]);

  const setCurrency = (newCurrency) => {
    if (!SYMBOLS[newCurrency]) {
      throw new Error('Unsupported currency');
    }
    setStoredCurrency(newCurrency);
    localStorage.setItem('currency', newCurrency);
  };

  const currencySymbol = SYMBOLS[currency] || currency;

  const formatAmount = (amount) => {
    const num = parseFloat(amount) || 0;
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  return (
    <CurrencyContext.Provider value={{ currency, currencySymbol, formatAmount, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
