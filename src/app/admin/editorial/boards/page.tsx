import { AdminEditorialBoardsClient } from './boards-client';

import { getAdminEditorialContentList } from '@/server/admin/editorial-content';
import { getAdminEditorialDashboard } from '@/server/admin/editorial';
import { getActiveAdminSiteLanguages } from '@/server/admin/languages';
import { getDefaultSiteLanguageCode } from '@/server/admin/site-locale';

export default async function AdminEditorialBoardsPage() {
  const [dashboard, entries, activeLanguages, defaultLocale] = await Promise.all([
    getAdminEditorialDashboard(),
    getAdminEditorialContentList(),
    getActiveAdminSiteLanguages(),
    getDefaultSiteLanguageCode(),
  ]);

  return (
    <AdminEditorialBoardsClient
      initialDashboard={dashboard}
      initialEntries={entries}
      activeLanguages={activeLanguages}
      defaultLocale={defaultLocale}
    />
  );
}
