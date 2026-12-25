import { Suspense } from 'react';

import { BrandNarrativeListClient } from '@/components/brand-narratives/brand-narrative-list-client';
import { getAdminBrandNarrativeList } from '@/server/admin/brand-narratives';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';

export default async function BrandNarrativesPage() {
  const [list, activeLanguages, defaultLocale] = await Promise.all([
    getAdminBrandNarrativeList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <Suspense fallback={null}>
      <BrandNarrativeListClient
        initialList={list}
        activeLanguages={activeLanguages}
        defaultLocale={defaultLocale}
      />
    </Suspense>
  );
}
