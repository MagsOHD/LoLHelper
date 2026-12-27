import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { ConfirmProvider } from './components/Confirm';
import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './styles/base.css';
import './styles/pages.css';
import './styles/draft.css';
import './styles/meta.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* Hash URLs (#/compositions): no server rewrite needed, works in any sub-folder. */}
      <HashRouter>
        <ConfirmProvider>
          <App />
        </ConfirmProvider>
      </HashRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
