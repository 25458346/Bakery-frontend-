import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';

const BranchContext = createContext(null);

export function BranchProvider({ children }) {
  const configuredLocationId = String(import.meta.env.VITE_SINGLE_BRANCH_LOCATION_ID || '').trim();
  const [selectedLocationId, setSelectedLocationId] = useState(configuredLocationId);

  useEffect(() => {
    if (configuredLocationId) {
      setSelectedLocationId(configuredLocationId);
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      return;
    }

    let isMounted = true;

    const initFromLocations = async () => {
      try {
        const response = await api.get('/locations');
        const firstId = response.data?.[0]?.id;
        if (isMounted && firstId) {
          setSelectedLocationId(String(firstId));
        }
      } catch (err) {
        console.error('Failed to initialize fixed location context:', err);
      }
    };

    initFromLocations();

    return () => {
      isMounted = false;
    };
  }, [configuredLocationId]);

  const setLocation = () => {
    // Single-branch mode: branch switching is intentionally disabled.
  };

  const value = useMemo(() => ({ selectedLocationId, setLocation }), [selectedLocationId]);
  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

export function useBranch() {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error('useBranch must be used within BranchProvider');
  }
  return ctx;
}
