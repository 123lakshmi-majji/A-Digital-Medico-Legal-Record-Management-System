import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Loader from '../components/common/Loader';
import { getRoleHome } from '../utils/roles';

const RoleRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) return <Loader />;

  return <Navigate to={user ? getRoleHome(user.role) : '/login'} replace />;
};

export default RoleRedirect;
