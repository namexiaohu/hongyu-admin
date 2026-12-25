import { Suspense } from 'react';

import { SummitListClient } from '@/components/summits/summit-list-client';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';
import { getAdminSummitList } from '@/server/admin/summits';

export default async function SummitsAdminPage() {
  const [list, activeLanguages, defaultLocale] = await Promise.all([
    getAdminSummitList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <Suspense fallback={null}>
      <SummitListClient
        initialList={list}
        activeLanguages={activeLanguages}
        defaultLocale={defaultLocale}
      />
    </Suspense>
  );
}
