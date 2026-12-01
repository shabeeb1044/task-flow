import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { store } from '@/store';
import { clearAuth } from '@/store/slices/authSlice';
import { configureAxiosAuth } from '@/api/axiosClient';
import { queryClient } from '@/api/queryClient';
import App from './App';
import './index.css';

configureAxiosAuth({
  getToken: () => store.getState().auth.token,
  onUnauthorized: () => {
    store.dispatch(clearAuth());
    queryClient.clear();
  },
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root mount element "#root" not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
);

