import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kategorien, Veranstaltungen, Skater, Anmeldungen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [veranstaltungen, setVeranstaltungen] = useState<Veranstaltungen[]>([]);
  const [skater, setSkater] = useState<Skater[]>([]);
  const [anmeldungen, setAnmeldungen] = useState<Anmeldungen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kategorienData, veranstaltungenData, skaterData, anmeldungenData] = await Promise.all([
        LivingAppsService.getKategorien(),
        LivingAppsService.getVeranstaltungen(),
        LivingAppsService.getSkater(),
        LivingAppsService.getAnmeldungen(),
      ]);
      setKategorien(kategorienData);
      setVeranstaltungen(veranstaltungenData);
      setSkater(skaterData);
      setAnmeldungen(anmeldungenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kategorienData, veranstaltungenData, skaterData, anmeldungenData] = await Promise.all([
          LivingAppsService.getKategorien(),
          LivingAppsService.getVeranstaltungen(),
          LivingAppsService.getSkater(),
          LivingAppsService.getAnmeldungen(),
        ]);
        setKategorien(kategorienData);
        setVeranstaltungen(veranstaltungenData);
        setSkater(skaterData);
        setAnmeldungen(anmeldungenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  const veranstaltungenMap = useMemo(() => {
    const m = new Map<string, Veranstaltungen>();
    veranstaltungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [veranstaltungen]);

  const skaterMap = useMemo(() => {
    const m = new Map<string, Skater>();
    skater.forEach(r => m.set(r.record_id, r));
    return m;
  }, [skater]);

  return { kategorien, setKategorien, veranstaltungen, setVeranstaltungen, skater, setSkater, anmeldungen, setAnmeldungen, loading, error, fetchAll, kategorienMap, veranstaltungenMap, skaterMap };
}