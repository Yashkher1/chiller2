import React, { useState, useEffect } from 'react';
import { authAPI } from '../utils/api';
import { toast } from 'sonner';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { UserPlus, Shield, Eye } from 'lucide-react';

const UserCard = ({ user }) => {
  return (
    <Card className="p-4" data-testid={`user-card-${user.id}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${
            user.role === 'admin' ? 'bg-accent/10' : 'bg-secondary'
          }`}>
            {user.role === 'admin' ? (
              <Shield className="text-accent" size={20} />
            ) : (
              <Eye className="text-muted-foreground" size={20} />
            )}
          </div>
          <div>
            <p className="font-medium">{user.email}</p>
            <p className="text-xs text-muted-foreground uppercase">{user.role}</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
          user.is_active
            ? 'bg-success/10 text-success'
            : 'bg-danger/10 text-danger'
        }`}>
          {user.is_active ? 'Active' : 'Inactive'}
        </div>
      </div>
    </Card>
  );
};

const CreateUserForm = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('viewer');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await authAPI.register(email, password, role);
      toast.success('User created successfully');
      setEmail('');
      setPassword('');
      setRole('viewer');
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="text-lg font-heading font-semibold mb-4">Create New User</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Email</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            data-testid="new-user-email"
          />
        </div>
        <div>
          <Label>Password</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            data-testid="new-user-password"
          />
        </div>
        <div>
          <Label>Role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger data-testid="new-user-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">Viewer</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" className="w-full" disabled={loading} data-testid="create-user-btn">
          {loading ? 'Creating...' : 'Create User'}
        </Button>
      </form>
    </Card>
  );
};

export const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await authAPI.listUsers();
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserCreated = () => {
    fetchUsers();
    setShowForm(false);
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6" data-testid="users-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-heading font-bold">User Management</h1>
          <p className="text-muted-foreground mt-1">
            {users.length} / 20 users registered
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          disabled={users.length >= 20}
          data-testid="add-user-btn"
        >
          <UserPlus size={16} className="mr-2" />
          Add User
        </Button>
      </div>

      {users.length >= 20 && (
        <Card className="p-4 bg-warning/5 border-warning/20">
          <p className="text-sm text-warning font-medium">
            Maximum user limit (20) reached. Cannot add more users.
          </p>
        </Card>
      )}

      {showForm && <CreateUserForm onSuccess={handleUserCreated} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.map((user) => (
          <UserCard key={user.id} user={user} />
        ))}
      </div>
    </div>
  );
};
