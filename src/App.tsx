import '@/lib/sentry';
import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import KategorienPage from '@/pages/KategorienPage';
import VeranstaltungenPage from '@/pages/VeranstaltungenPage';
import SkaterPage from '@/pages/SkaterPage';
import AnmeldungenPage from '@/pages/AnmeldungenPage';
import PublicFormKategorien from '@/pages/public/PublicForm_Kategorien';
import PublicFormVeranstaltungen from '@/pages/public/PublicForm_Veranstaltungen';
import PublicFormSkater from '@/pages/public/PublicForm_Skater';
import PublicFormAnmeldungen from '@/pages/public/PublicForm_Anmeldungen';
// <public:imports>
// </public:imports>
// <custom:imports>
const SkaterAnmeldenPage = lazy(() => import('@/pages/intents/SkaterAnmeldenPage'));
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/6a560c3aaa1cf905f69938aa" element={<PublicFormKategorien />} />
              <Route path="public/6a560c4542bed8711a3638b1" element={<PublicFormVeranstaltungen />} />
              <Route path="public/6a560c460faa24816a60e8c2" element={<PublicFormSkater />} />
              <Route path="public/6a560c474ec37ccb740cc860" element={<PublicFormAnmeldungen />} />
              {/* <public:routes> */}
              {/* </public:routes> */}
              <Route element={<Layout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="kategorien" element={<KategorienPage />} />
                <Route path="veranstaltungen" element={<VeranstaltungenPage />} />
                <Route path="skater" element={<SkaterPage />} />
                <Route path="anmeldungen" element={<AnmeldungenPage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                <Route path="intents/skater-anmelden" element={<Suspense fallback={null}><SkaterAnmeldenPage /></Suspense>} />
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
