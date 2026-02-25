import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import RoleBadge from '../../components/ui/RoleBadge';
import StatusPill from '../../components/ui/StatusPill';
import RowActionMenu from '../../components/ui/RowActionMenu';
import './BranchesAndStaff.css';

function StaffIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="8" r="2.5" />
      <path d="M2.8 16.5c.6-2.2 2.2-3.4 4.2-3.4s3.6 1.2 4.2 3.4" />
      <circle cx="15.5" cy="7" r="2" />
      <path d="M13 15.2c.4-1.7 1.6-2.7 3-2.7 1.5 0 2.6 1 3 2.7" />
    </svg>
  );
}

function RoleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 2.8l6.2 2.5V11c0 4.1-2.8 6.8-6.2 8.2C7.6 17.8 4.8 15.1 4.8 11V5.3L11 2.8z" />
      <path d="M8.4 11.1l1.8 1.8 3.5-3.5" />
    </svg>
  );
}

function AddUserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="5" r="2.2" />
      <path d="M2.8 12.5c.4-1.9 1.7-3 3.2-3s2.8 1.1 3.2 3" />
      <path d="M11 6.4h3" />
      <path d="M12.5 4.9v3" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 9.7v1.8h1.8l5.5-5.5-1.8-1.8-5.5 5.5z" />
      <path d="M7.2 4.2L9 2.4a1.1 1.1 0 011.5 0l1 1a1.1 1.1 0 010 1.5L9.7 6.7" />
    </svg>
  );
}

function ToggleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4.3" width="10" height="5.4" rx="2.7" />
      <circle cx="5" cy="7" r="1.6" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.5 2.5a2 2 0 012 2c0 .5-.2 1-.5 1.4L7 8a2 2 0 01-4 0l-.9-2.1A2 2 0 013 4.5a2 2 0 012-2h.5" />
      <circle cx="9.5" cy="9.5" r="2" />
      <path d="M11 11l2 2" />
    </svg>
  );
}

const emptyStaffForm = {
  username: '',
  email: '',
  password: '',
  role_id: '',
  full_name: '',
  phone: '',
  hire_date: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
};

const emptyRoleForm = {
  name: '',
  template_key: 'manager',
};

const emptyProfileForm = {
  full_name: '',
  phone: '',
  hire_date: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
};

export default function BranchesAndStaff() {
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [staffForm, setStaffForm] = useState(emptyStaffForm);
  const [roleForm, setRoleForm] = useState(emptyRoleForm);
  const [profileForm, setProfileForm] = useState(emptyProfileForm);
  const [editingProfileUser, setEditingProfileUser] = useState(null);
  const [resetPasswordUser, setResetPasswordUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    try {
      const [staffRes, rolesRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/roles', { params: { include_inactive: true } }),
      ]);

      setStaff(staffRes.data || []);
      setRoles(rolesRes.data || []);
    } catch (err) {
      console.error('Failed to load staff data', err);
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Failed to load staff data' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeStaff = useMemo(
    () => staff.filter((user) => user.role !== 'admin' && user.is_active),
    [staff]
  );

  const selectableRoles = useMemo(
    () => roles.filter((role) => role.is_active),
    [roles]
  );

  const customRoles = useMemo(
    () => roles.filter((role) => !role.is_system),
    [roles]
  );

  const createRole = async (e) => {
    e.preventDefault();
    setSavingRole(true);

    try {
      const response = await api.post('/admin/roles', roleForm);
      setRoles((current) => [...current, response.data]);
      setRoleForm(emptyRoleForm);
      setFeedback({ type: 'success', message: 'Role created successfully.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not create role' });
    } finally {
      setSavingRole(false);
    }
  };

  const toggleRoleStatus = async (role) => {
    try {
      const response = await api.patch(`/admin/roles/${role.id}/status`, {
        is_active: !role.is_active,
      });

      setRoles((current) =>
        current.map((entry) => (entry.id === role.id ? { ...entry, ...response.data } : entry))
      );

      setFeedback({
        type: 'success',
        message: `Role ${response.data.is_active ? 'activated' : 'disabled'} successfully.`,
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not update role status' });
    }
  };

  const createStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);

    try {
      const payload = {
        ...staffForm,
        role_id: Number(staffForm.role_id),
      };

      const response = await api.post('/admin/users', payload);
      setStaff((current) => [response.data, ...current]);
      setStaffForm({ ...emptyStaffForm, role_id: staffForm.role_id });
      setFeedback({ type: 'success', message: 'Staff account created successfully.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not create staff member' });
    } finally {
      setSavingStaff(false);
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      const response = await api.patch(`/admin/users/${user.id}/status`, {
        is_active: !user.is_active,
      });

      setStaff((current) => current.map((entry) => (entry.id === user.id ? { ...entry, ...response.data } : entry)));
      setFeedback({ type: 'success', message: 'Staff status updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not update staff status' });
    }
  };

  const openProfileEditor = (user) => {
    setEditingProfileUser(user);
    setProfileForm({
      full_name: user.full_name || '',
      phone: user.phone || '',
      hire_date: user.hire_date ? String(user.hire_date).slice(0, 10) : '',
      address: user.address || '',
      emergency_contact_name: user.emergency_contact_name || '',
      emergency_contact_phone: user.emergency_contact_phone || '',
    });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!editingProfileUser) {
      return;
    }

    setSavingProfile(true);

    try {
      const response = await api.patch(`/admin/users/${editingProfileUser.id}/profile`, profileForm);
      setStaff((current) => current.map((entry) => (entry.id === editingProfileUser.id ? { ...entry, ...response.data } : entry)));
      setEditingProfileUser(null);
      setProfileForm(emptyProfileForm);
      setFeedback({ type: 'success', message: 'Staff profile updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not update staff profile' });
    } finally {
      setSavingProfile(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (!resetPasswordUser) {
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'danger', message: 'Passwords do not match' });
      return;
    }

    if (newPassword.length < 8) {
      setFeedback({ type: 'danger', message: 'Password must be at least 8 characters' });
      return;
    }

    setSavingPassword(true);

    try {
      await api.patch(`/admin/users/${resetPasswordUser.id}/password`, { new_password: newPassword });
      setResetPasswordUser(null);
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', message: 'Password reset successfully' });
    } catch (err) {
      setFeedback({ type: 'danger', message: err.response?.data?.error || 'Could not reset password' });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner" />
        <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Loading staff data...</p>
      </div>
    );
  }

  return (
    <div className="staff-management-page">
      <div className="page-header staff-header">
        <h2 className="staff-title">Staff Management</h2>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type} mb-4`} role="alert">
          {feedback.message}
        </div>
      )}

      <div className="stats-grid staff-stats-grid mb-4">
        <div className="stat-card card bg-light staff-stat-card">
          <div className="stat-icon staff-stat-icon staff-stat-icon--success" aria-hidden="true">
            <StaffIcon />
          </div>
          <div className="stat-content">
            <h3>{activeStaff.length}</h3>
            <p>Active Staff</p>
          </div>
        </div>
        <div className="stat-card card bg-light staff-stat-card">
          <div className="stat-icon staff-stat-icon staff-stat-icon--brand" aria-hidden="true">
            <RoleIcon />
          </div>
          <div className="stat-content">
            <h3>{customRoles.length}</h3>
            <p>Custom Roles</p>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="card h-100 staff-card">
            <div className="card-header"><h4>Role Catalog</h4></div>
            <div className="card-body">
              <form onSubmit={createRole} className="mb-4">
                <div className="mb-3">
                  <label className="form-label">Role Name</label>
                  <input
                    className="form-control"
                    required
                    value={roleForm.name}
                    onChange={(e) => setRoleForm((current) => ({ ...current, name: e.target.value }))}
                    placeholder="Senior Cashier"
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Permission Template</label>
                  <select
                    className="form-select"
                    value={roleForm.template_key}
                    onChange={(e) => setRoleForm((current) => ({ ...current, template_key: e.target.value }))}
                  >
                    <option value="manager">Manager Template</option>
                    <option value="cashier">Cashier Template</option>
                    <option value="admin">Administrator Template</option>
                  </select>
                </div>
                <button className="btn btn-primary" disabled={savingRole}>
                  {savingRole ? 'Creating...' : 'Create Role'}
                </button>
              </form>

              <div className="table-responsive staff-table-wrap">
                <table className="table table-sm staff-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Template</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map((role) => (
                      <tr key={role.id} className="staff-row">
                        <td data-label="Name">{role.name}</td>
                        <td data-label="Template">
                          <RoleBadge label={role.template_key} templateKey={role.template_key} size="sm" />
                        </td>
                        <td data-label="Status">
                          <StatusPill
                            label={role.is_active ? 'Active' : 'Disabled'}
                            state={role.is_active ? 'success' : 'warning'}
                            size="sm"
                          />
                        </td>
                        <td data-label="Action" className="staff-actions-cell">
                          {role.is_system ? (
                            <span className="staff-system-label">System role</span>
                          ) : (
                            <RowActionMenu
                              items={[
                                {
                                  id: `toggle-role-${role.id}`,
                                  label: role.is_active ? 'Disable role' : 'Enable role',
                                  icon: <ToggleIcon />,
                                  tone: role.is_active ? 'danger' : 'default',
                                  onSelect: () => toggleRoleStatus(role),
                                },
                              ]}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card h-100 staff-card">
            <div className="card-header"><h4>Create Staff Account</h4></div>
            <div className="card-body">
              <form onSubmit={createStaff}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Full Name</label>
                    <input
                      className="form-control"
                      required
                      value={staffForm.full_name}
                      onChange={(e) => setStaffForm((current) => ({ ...current, full_name: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Phone</label>
                    <input
                      className="form-control"
                      required
                      value={staffForm.phone}
                      onChange={(e) => setStaffForm((current) => ({ ...current, phone: e.target.value }))}
                      placeholder="+251..."
                    />
                  </div>
                </div>

                <div className="row g-3 mt-1">
                  <div className="col-md-6">
                    <label className="form-label">Username</label>
                    <input
                      className="form-control"
                      required
                      value={staffForm.username}
                      onChange={(e) => setStaffForm((current) => ({ ...current, username: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Email (optional)</label>
                    <input
                      type="email"
                      className="form-control"
                      value={staffForm.email}
                      onChange={(e) => setStaffForm((current) => ({ ...current, email: e.target.value }))}
                      placeholder="optional@bakery.com"
                    />
                  </div>
                </div>

                <div className="row g-3 mt-1">
                  <div className="col-md-6">
                    <label className="form-label">Role</label>
                    <select
                      className="form-select"
                      required
                      value={staffForm.role_id}
                      onChange={(e) => setStaffForm((current) => ({ ...current, role_id: e.target.value }))}
                    >
                      <option value="">Select role</option>
                      {selectableRoles.map((role) => (
                        <option key={role.id} value={role.id}>{role.name} ({role.template_key})</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Hire Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={staffForm.hire_date}
                      onChange={(e) => setStaffForm((current) => ({ ...current, hire_date: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mb-3 mt-3">
                  <label className="form-label">Address</label>
                  <input
                    className="form-control"
                    value={staffForm.address}
                    onChange={(e) => setStaffForm((current) => ({ ...current, address: e.target.value }))}
                  />
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      className="form-control"
                      value={staffForm.emergency_contact_name}
                      onChange={(e) => setStaffForm((current) => ({ ...current, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      className="form-control"
                      value={staffForm.emergency_contact_phone}
                      onChange={(e) => setStaffForm((current) => ({ ...current, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="mb-3 mt-3">
                  <label className="form-label">Password</label>
                  <div className="input-group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      required
                      minLength={8}
                      pattern="(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}"
                      title="Use 8+ characters with at least one letter, one number, and one special character."
                      value={staffForm.password}
                      onChange={(e) => setStaffForm((current) => ({ ...current, password: e.target.value }))}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <small className="text-muted">Min 8 chars with letter, number & special char</small>
                </div>

                <button className="btn btn-success" disabled={savingStaff || !selectableRoles.length}>
                  <AddUserIcon /> {savingStaff ? 'Creating...' : 'Create Staff Account'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="card staff-card">
        <div className="card-header">
          <h4>Staff Directory</h4>
        </div>
        <div className="card-body table-container staff-directory-wrap">
          <table className="table staff-table">
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Hire Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.filter((user) => user.role !== 'admin').length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No staff members found. Create a staff account above.
                  </td>
                </tr>
              ) : staff.filter((user) => user.role !== 'admin').map((user) => (
                <tr key={user.id} className="staff-row">
                  <td data-label="Full Name">{user.full_name || '-'}</td>
                  <td data-label="Username">{user.username}</td>
                  <td data-label="Role">
                    <RoleBadge
                      label={user.role_name || user.role}
                      templateKey={user.template_key || user.role}
                      size="sm"
                    />
                  </td>
                  <td data-label="Phone">{user.phone || '-'}</td>
                  <td data-label="Hire Date">{user.hire_date ? new Date(user.hire_date).toLocaleDateString() : '-'}</td>
                  <td data-label="Status">
                    <StatusPill
                      label={user.is_active ? 'Active' : 'Disabled'}
                      state={user.is_active ? 'success' : 'warning'}
                      size="sm"
                    />
                  </td>
                  <td data-label="Actions">
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <RowActionMenu
                        items={[
                        {
                          id: `profile-${user.id}`,
                          label: 'Edit profile',
                          icon: <ProfileIcon />,
                          onSelect: () => openProfileEditor(user),
                        },
                        {
                          id: `reset-password-${user.id}`,
                          label: 'Reset Password',
                          icon: <KeyIcon />,
                          onSelect: () => setResetPasswordUser(user),
                        },
                        {
                          id: `toggle-user-${user.id}`,
                          label: user.is_active ? 'Disable account' : 'Enable account',
                          icon: <ToggleIcon />,
                          tone: user.is_active ? 'danger' : 'default',
                          onSelect: () => toggleUserStatus(user),
                        },
                      ]}
                    />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingProfileUser && (
        <div className="modal-overlay" onClick={() => setEditingProfileUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Staff Profile: {editingProfileUser.full_name || editingProfileUser.username}</h3>
              <button type="button" className="close-btn" onClick={() => setEditingProfileUser(null)}>x</button>
            </div>
            <form onSubmit={saveProfile} className="modal-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-control"
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm((current) => ({ ...current, full_name: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone</label>
                  <input
                    className="form-control"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((current) => ({ ...current, phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="mb-3 mt-3">
                <label className="form-label">Hire Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={profileForm.hire_date}
                  onChange={(e) => setProfileForm((current) => ({ ...current, hire_date: e.target.value }))}
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Address</label>
                <input
                  className="form-control"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((current) => ({ ...current, address: e.target.value }))}
                />
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    className="form-control"
                    value={profileForm.emergency_contact_name}
                    onChange={(e) => setProfileForm((current) => ({ ...current, emergency_contact_name: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    className="form-control"
                    value={profileForm.emergency_contact_phone}
                    onChange={(e) => setProfileForm((current) => ({ ...current, emergency_contact_phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingProfileUser(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetPasswordUser && (
        <div className="modal-overlay" onClick={() => setResetPasswordUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reset Password for {resetPasswordUser.full_name || resetPasswordUser.username}</h3>
              <button type="button" className="close-btn" onClick={() => setResetPasswordUser(null)} aria-label="Close">x</button>
            </div>
            <form onSubmit={resetPassword} className="modal-body">
              <div className="mb-3">
                <label className="form-label">New Password</label>
                <div className="input-group">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <small className="text-muted">Min 8 chars with letter, number & special char</small>
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                />
              </div>
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <div className="alert alert-warning">Passwords do not match</div>
              )}
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setResetPasswordUser(null);
                  setNewPassword('');
                  setConfirmPassword('');
                }}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={savingPassword || newPassword !== confirmPassword || newPassword.length < 8}
                >
                  {savingPassword ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
