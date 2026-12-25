import { Suspense } from 'react';

import { PartnerCenterListClient } from '@/components/partner-centers/partner-center-list-client';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';
import { getAdminPartnerCenterList } from '@/server/admin/partner-centers';

export default async function PartnerCentersAdminPage() {
  const [list, activeLanguages, defaultLocale] = await Promise.all([
    getAdminPartnerCenterList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <Suspense fallback={null}>
      <PartnerCenterListClient
        initialList={list}
        activeLanguages={activeLanguages}
        defaultLocale={defaultLocale}
      />
    </Suspense>
  );
}
