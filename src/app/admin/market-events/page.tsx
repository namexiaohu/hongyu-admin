import { Suspense } from 'react';

import { MarketEventListClient } from '@/components/market-events/market-event-list-client';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';
import { getAdminMarketEventList } from '@/server/admin/market-events';

export default async function MarketEventsAdminPage() {
  const [list, activeLanguages, defaultLocale] = await Promise.all([
    getAdminMarketEventList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <Suspense fallback={null}>
      <MarketEventListClient
        initialList={list}
        activeLanguages={activeLanguages}
        defaultLocale={defaultLocale}
      />
    </Suspense>
  );
}
