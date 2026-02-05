
export default function Users() {
    return (
        <div>
            <h1>Users Management</h1>
            <div className="card" style={{ textAlign: 'center', padding: '50px' }}>
                <h2>Anonymous Users</h2>
                <p style={{ color: 'var(--text-muted)' }}>
                    Currently, the app uses device-based authentication.
                    Detailed user management will be available once User Accounts are implemented.
                </p>
                <p>
                    You can verify the number of verified devices in the Dashboard.
                </p>
            </div>
        </div>
    );
}
