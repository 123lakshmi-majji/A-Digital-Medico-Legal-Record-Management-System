import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

const Settings = () => {
  return (
    <div className="space-y-6"><h1 className="text-2xl font-bold">Settings</h1>
      <Card><CardHeader><CardTitle>Profile</CardTitle></CardHeader><CardContent><Input placeholder="Name" /><Input placeholder="Email" /><Button className="bg-purple-600">Update</Button></CardContent></Card>
      <Card><CardHeader><CardTitle>Security</CardTitle></CardHeader><CardContent><Input type="password" placeholder="Current Password" /><Input type="password" placeholder="New Password" /><Button className="bg-purple-600">Change Password</Button></CardContent></Card>
    </div>
  );
};

export default Settings;
