import { Suspense } from 'react';

import { SurgeonListClient } from '@/components/surgeons/surgeon-list-client';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';
import { getAdminSurgeonList } from '@/server/admin/surgeons';

export default async function SurgeonsAdminPage() {
  const [list, activeLanguages, defaultLocale] = await Promise.all([
    getAdminSurgeonList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <Suspense fallback={null}>
      <SurgeonListClient
        initialList={list}
        activeLanguages={activeLanguages}
        defaultLocale={defaultLocale}
      />
    </Suspense>
  );
}
