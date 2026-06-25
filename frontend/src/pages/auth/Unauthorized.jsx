import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHome, getRoleLabel } from '../../utils/roles';

const Unauthorized = () => {
  const { user } = useAuth();
  const homePath = getRoleHome(user?.role);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 flex items-center justify-center">
      <section className="w-full max-w-lg rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-xl font-bold text-rose-600">
          !
        </div>
        <h1 className="text-2xl font-semibold text-slate-950">Access restricted</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Your current role is {getRoleLabel(user?.role)}. This area is protected for a different role.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={homePath}
            className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Go to my dashboard
          </Link>
          <Link
            to="/login"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Switch account
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Unauthorized;
