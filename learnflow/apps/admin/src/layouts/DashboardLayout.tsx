import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

export default function DashboardLayout() {
    return (
        <div style={{ display: 'flex' }}>
            <Sidebar />
            <main style={{ marginLeft: '250px', padding: '40px', width: 'calc(100% - 250px)' }}>
                <Outlet />
            </main>
        </div>
    );
}
