import { adminPath } from './adminPath';
import '../validation/forms';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './studio-admin.css';
import './catalog.css';

const Login = lazy(() => import('./Login'));
const Workspace = lazy(() => import('./Workspace'));

createRoot(document.getElementById('root')!).render(
    <Suspense fallback={<p className="loading" role="status">Loading administration…</p>}>
        {location.pathname === adminPath('/login') ? <Login /> : <Workspace />}
    </Suspense>,
);
