import AdminShell from '@/components/AdminShell';

// Shown in place of a console page the signed-in person has not been given (lib/adminPage.js isAccessError).
export default function AdminNoAccess() {
  return (
    <AdminShell>
      <p className="form-error" role="alert">You are signed in, but you do not have access to this page. Ask an Administrator if you need it.</p>
    </AdminShell>
  );
}
