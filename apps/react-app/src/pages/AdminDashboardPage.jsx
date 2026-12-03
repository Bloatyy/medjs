import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  PackageSearch,
  Plus,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';

import { USER_ROLES, formatCurrency } from '@medicare/shared';

import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { useAuth } from '../auth/authContext';
import {
  createAdminMedicine,
  createPharmacist,
  getAdminOverview,
  getAdminReports,
  listAdminMedicines,
  listAdminUsers,
  toggleMedicineActive,
  toggleUserStatus,
  updateMedicineStock,
} from '../services/admin';
import { listStaffOrders, updateOrderStatus } from '../services/staffOrders';

export function AdminDashboardPage() {
  const { status: authStatus, user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Overview state
  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(true);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [showCreatePharmacist, setShowCreatePharmacist] = useState(false);
  const [pharmName, setPharmName] = useState('');
  const [pharmEmail, setPharmEmail] = useState('');
  const [pharmPassword, setPharmPassword] = useState('');
  const [pharmPhone, setPharmPhone] = useState('');
  const [userActionError, setUserActionError] = useState(null);

  // Medicines state
  const [medicines, setMedicines] = useState([]);
  const [medicinesLoading, setMedicinesLoading] = useState(false);
  const [medicineSearch, setMedicineSearch] = useState('');
  const [showCreateMedicine, setShowCreateMedicine] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedBrand, setNewMedBrand] = useState('');
  const [newMedCategory, setNewMedCategory] = useState('prescription');
  const [newMedPrice, setNewMedPrice] = useState('100');
  const [newMedMrp, setNewMedMrp] = useState('120');
  const [newMedStock, setNewMedStock] = useState('50');
  const [newMedRequiresRx, setNewMedRequiresRx] = useState(false);
  const [newMedDosage, setNewMedDosage] = useState('tablet');
  const [newMedDesc, setNewMedDesc] = useState('');
  const [medActionError, setMedActionError] = useState(null);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');

  // Reports state
  const [reports, setReports] = useState(null);
  const [reportsLoading, setReportsLoading] = useState(false);

  const [error, setError] = useState(null);

  const isAdmin = user !== null && user.role === USER_ROLES.ADMIN;

  const loadOverview = useCallback(async () => {
    setMetricsLoading(true);
    try {
      const data = await getAdminOverview();
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load metrics');
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const data = await listAdminUsers({
        search: userSearch || undefined,
        role: userRoleFilter || undefined,
      });
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load users');
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, userRoleFilter]);

  const loadMedicines = useCallback(async () => {
    setMedicinesLoading(true);
    try {
      const data = await listAdminMedicines({ search: medicineSearch || undefined });
      setMedicines(data.medicines);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load medicines');
    } finally {
      setMedicinesLoading(false);
    }
  }, [medicineSearch]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await listStaffOrders({ search: orderSearch || undefined });
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders');
    } finally {
      setOrdersLoading(false);
    }
  }, [orderSearch]);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const data = await getAdminReports();
      setReports(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load reports');
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated' && isAdmin) {
      loadOverview();
    }
  }, [authStatus, isAdmin, loadOverview]);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'medicines') loadMedicines();
    if (activeTab === 'orders') loadOrders();
    if (activeTab === 'reports') loadReports();
  }, [activeTab, loadUsers, loadMedicines, loadOrders, loadReports]);

  if (authStatus === 'loading') {
    return (
      <>
        <Header />
        <main className="mc-section">
          <Container>Loading admin console...</Container>
        </main>
        <Footer />
      </>
    );
  }

  if (authStatus !== 'authenticated' || !isAdmin) {
    return (
      <>
        <Header />
        <main className="mc-section">
          <Container>
            <div className="mc-state mc-state--error">
              <h2>Administrator access required</h2>
              <p>You must be signed in with an administrator account to view this page.</p>
              <a href="#/login" className="mc-btn mc-btn--primary">
                Sign in as Administrator
              </a>
            </div>
          </Container>
        </main>
        <Footer />
      </>
    );
  }

  const handleCreatePharmacist = async (e) => {
    e.preventDefault();
    setUserActionError(null);
    try {
      await createPharmacist({
        name: pharmName,
        email: pharmEmail,
        password: pharmPassword,
        phone: pharmPhone || undefined,
      });
      setShowCreatePharmacist(false);
      setPharmName('');
      setPharmEmail('');
      setPharmPassword('');
      setPharmPhone('');
      await loadUsers();
      await loadOverview();
    } catch (err) {
      setUserActionError(
        err instanceof Error ? err.message : 'Failed to create pharmacist account',
      );
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    try {
      await toggleUserStatus(targetUser.id, !targetUser.isActive);
      await loadUsers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update user status');
    }
  };

  const handleCreateMedicine = async (e) => {
    e.preventDefault();
    setMedActionError(null);
    try {
      const input = {
        name: newMedName,
        brand: newMedBrand,
        category: newMedCategory,
        price: Number(newMedPrice),
        mrp: Number(newMedMrp),
        stock: Number(newMedStock),
        requiresPrescription: newMedRequiresRx,
        dosageForm: newMedDosage,
        description: newMedDesc || 'Medicine description',
      };
      await createAdminMedicine(input);
      setShowCreateMedicine(false);
      setNewMedName('');
      setNewMedBrand('');
      setNewMedPrice('100');
      setNewMedMrp('120');
      setNewMedStock('50');
      setNewMedDesc('');
      await loadMedicines();
      await loadOverview();
    } catch (err) {
      setMedActionError(err instanceof Error ? err.message : 'Failed to create medicine');
    }
  };

  const handleStockUpdate = async (med) => {
    const newStockStr = prompt(`Update stock units for "${med.name}":`, String(med.stock));
    if (newStockStr === null) return;
    const stock = Number(newStockStr);
    if (Number.isNaN(stock) || stock < 0) {
      alert('Please enter a valid non-negative number for stock.');
      return;
    }
    try {
      await updateMedicineStock(med.id, stock);
      await loadMedicines();
      await loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update stock');
    }
  };

  const handleToggleMedicine = async (med) => {
    try {
      await toggleMedicineActive(med.id, !med.isActive);
      await loadMedicines();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update medicine status');
    }
  };

  const handleOrderStatusUpdate = async (order, nextStatus) => {
    try {
      await updateOrderStatus(order.id, nextStatus, 'Updated via Administrator console');
      await loadOrders();
      await loadOverview();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  return (
    <>
      <Header />
      <main id="main-content">
        <Section tone="subtle">
          <Container>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--mc-space-6)',
                flexWrap: 'wrap',
                gap: 'var(--mc-space-4)',
              }}
            >
              <div>
                <span
                  className="mc-eyebrow"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <ShieldCheck size={16} /> Administrative Portal
                </span>
                <h1 className="mc-page-title" style={{ margin: 'var(--mc-space-2) 0' }}>
                  MediCare+ Management Console
                </h1>
                <p className="mc-page-lead" style={{ margin: 0 }}>
                  Signed in as <strong>{user.name}</strong> ({user.email})
                </p>
              </div>
            </div>

            {error ? (
              <div
                className="mc-alert mc-alert--danger"
                style={{ marginBottom: 'var(--mc-space-6)' }}
              >
                <AlertCircle size={20} />
                <div>{error}</div>
              </div>
            ) : null}

            {/* Navigation Tabs */}
            <div className="mc-admin__tabs" role="tablist">
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'overview' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <BarChart3 size={16} /> Overview
              </button>
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'users' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('users')}
              >
                <Users size={16} /> User Management
              </button>
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'medicines' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('medicines')}
              >
                <PackageSearch size={16} /> Inventory & Medicines
              </button>
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'orders' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <Truck size={16} /> Orders & Fulfilment
              </button>
              <button
                type="button"
                className={`mc-admin__tab ${activeTab === 'reports' ? 'mc-admin__tab--active' : ''}`}
                onClick={() => setActiveTab('reports')}
              >
                <BarChart3 size={16} /> Sales & Reports
              </button>
            </div>

            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div>
                {metricsLoading ? (
                  <p>Loading real-time metrics...</p>
                ) : metrics ? (
                  <div className="mc-admin__grid">
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Total Customers</span>
                      <div className="mc-admin__card-metric">{metrics.totalCustomers}</div>
                      <span className="mc-admin__card-note">Registered accounts</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Total Pharmacists</span>
                      <div className="mc-admin__card-metric">{metrics.totalPharmacists}</div>
                      <span className="mc-admin__card-note">Licensed staff</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Active Medicines</span>
                      <div className="mc-admin__card-metric">{metrics.activeMedicines}</div>
                      <span className="mc-admin__card-note">In live catalogue</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Low Stock Alert</span>
                      <div
                        className="mc-admin__card-metric"
                        style={{
                          color: metrics.lowStockMedicines > 0 ? 'var(--mc-danger)' : undefined,
                        }}
                      >
                        {metrics.lowStockMedicines}
                      </div>
                      <span className="mc-admin__card-note">Stock ≤ 10 units</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Total Orders</span>
                      <div className="mc-admin__card-metric">{metrics.totalOrders}</div>
                      <span className="mc-admin__card-note">All placed orders</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Pending Orders</span>
                      <div className="mc-admin__card-metric">{metrics.pendingOrders}</div>
                      <span className="mc-admin__card-note">Awaiting fulfilment</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Delivered Orders</span>
                      <div className="mc-admin__card-metric">{metrics.deliveredOrders}</div>
                      <span className="mc-admin__card-note">Completed deliveries</span>
                    </div>
                    <div className="mc-admin__card">
                      <span className="mc-admin__card-title">Pending Prescriptions</span>
                      <div className="mc-admin__card-metric">{metrics.pendingPrescriptions}</div>
                      <span className="mc-admin__card-note">Pharmacist queue count</span>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* TAB: USERS */}
            {activeTab === 'users' && (
              <div>
                <div className="mc-admin__toolbar">
                  <div className="mc-admin__filters">
                    <input
                      type="text"
                      className="mc-input"
                      placeholder="Search name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      style={{ maxWidth: '240px' }}
                    />
                    <select
                      className="mc-select"
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                    >
                      <option value="">All Roles</option>
                      <option value="customer">Customer</option>
                      <option value="pharmacist">Pharmacist</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowCreatePharmacist(!showCreatePharmacist)}
                  >
                    <Plus size={16} /> Create Pharmacist
                  </Button>
                </div>

                {showCreatePharmacist && (
                  <div
                    className="mc-panel"
                    style={{ padding: 'var(--mc-space-5)', marginBottom: 'var(--mc-space-5)' }}
                  >
                    <h3>Create New Pharmacist Account</h3>
                    {userActionError && (
                      <div
                        className="mc-alert mc-alert--danger"
                        style={{ margin: 'var(--mc-space-3) 0' }}
                      >
                        {userActionError}
                      </div>
                    )}
                    <form
                      onSubmit={handleCreatePharmacist}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 'var(--mc-space-3)',
                        marginTop: 'var(--mc-space-3)',
                      }}
                    >
                      <input
                        type="text"
                        className="mc-input"
                        placeholder="Full Name"
                        value={pharmName}
                        onChange={(e) => setPharmName(e.target.value)}
                        required
                      />
                      <input
                        type="email"
                        className="mc-input"
                        placeholder="Email Address"
                        value={pharmEmail}
                        onChange={(e) => setPharmEmail(e.target.value)}
                        required
                      />
                      <input
                        type="password"
                        className="mc-input"
                        placeholder="Password (min 12 chars)"
                        value={pharmPassword}
                        onChange={(e) => setPharmPassword(e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="mc-input"
                        placeholder="Phone (optional)"
                        value={pharmPhone}
                        onChange={(e) => setPharmPhone(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: 'var(--mc-space-2)' }}>
                        <Button type="submit" variant="primary" size="sm">
                          Save Pharmacist
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setShowCreatePharmacist(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="mc-admin__table-container">
                  <table className="mc-admin__table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            Loading accounts...
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            No accounts found
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => (
                          <tr key={u.id}>
                            <td style={{ fontWeight: 600 }}>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <Badge
                                tone={
                                  u.role === 'admin'
                                    ? 'neutral'
                                    : u.role === 'pharmacist'
                                      ? 'accent'
                                      : 'primary'
                                }
                              >
                                {u.role}
                              </Badge>
                            </td>
                            <td>
                              <Badge tone={u.isActive ? 'primary' : 'danger'}>
                                {u.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </td>
                            <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                            <td>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleToggleUserStatus(u)}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: MEDICINES */}
            {activeTab === 'medicines' && (
              <div>
                <div className="mc-admin__toolbar">
                  <div className="mc-admin__filters">
                    <input
                      type="text"
                      className="mc-input"
                      placeholder="Search medicine or brand..."
                      value={medicineSearch}
                      onChange={(e) => setMedicineSearch(e.target.value)}
                      style={{ maxWidth: '280px' }}
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowCreateMedicine(!showCreateMedicine)}
                  >
                    <Plus size={16} /> Add Medicine
                  </Button>
                </div>

                {showCreateMedicine && (
                  <div
                    className="mc-panel"
                    style={{ padding: 'var(--mc-space-5)', marginBottom: 'var(--mc-space-5)' }}
                  >
                    <h3>Add New Medicine</h3>
                    {medActionError && (
                      <div
                        className="mc-alert mc-alert--danger"
                        style={{ margin: 'var(--mc-space-3) 0' }}
                      >
                        {medActionError}
                      </div>
                    )}
                    <form
                      onSubmit={handleCreateMedicine}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: 'var(--mc-space-3)',
                        marginTop: 'var(--mc-space-3)',
                      }}
                    >
                      <input
                        type="text"
                        className="mc-input"
                        placeholder="Medicine Name"
                        value={newMedName}
                        onChange={(e) => setNewMedName(e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="mc-input"
                        placeholder="Brand"
                        value={newMedBrand}
                        onChange={(e) => setNewMedBrand(e.target.value)}
                        required
                      />
                      <select
                        className="mc-select"
                        value={newMedCategory}
                        onChange={(e) => setNewMedCategory(e.target.value)}
                      >
                        <option value="prescription">Prescription</option>
                        <option value="chronic-care">Chronic Care</option>
                        <option value="wellness">Wellness</option>
                        <option value="first-aid">First Aid</option>
                        <option value="diagnostics">Diagnostics</option>
                        <option value="baby-care">Baby Care</option>
                      </select>
                      <select
                        className="mc-select"
                        value={newMedDosage}
                        onChange={(e) => setNewMedDosage(e.target.value)}
                      >
                        <option value="tablet">Tablet</option>
                        <option value="capsule">Capsule</option>
                        <option value="syrup">Syrup</option>
                        <option value="drops">Drops</option>
                        <option value="cream">Cream</option>
                        <option value="device">Device</option>
                      </select>
                      <input
                        type="number"
                        className="mc-input"
                        placeholder="Price"
                        value={newMedPrice}
                        onChange={(e) => setNewMedPrice(e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        className="mc-input"
                        placeholder="MRP"
                        value={newMedMrp}
                        onChange={(e) => setNewMedMrp(e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        className="mc-input"
                        placeholder="Stock Units"
                        value={newMedStock}
                        onChange={(e) => setNewMedStock(e.target.value)}
                        required
                      />
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: 'var(--mc-text-sm)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={newMedRequiresRx}
                          onChange={(e) => setNewMedRequiresRx(e.target.checked)}
                        />
                        Requires Prescription
                      </label>
                      <div
                        style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--mc-space-2)' }}
                      >
                        <Button type="submit" variant="primary" size="sm">
                          Create Medicine
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setShowCreateMedicine(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="mc-admin__table-container">
                  <table className="mc-admin__table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Price / MRP</th>
                        <th>Stock</th>
                        <th>Rx Req</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {medicinesLoading ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            Loading catalogue...
                          </td>
                        </tr>
                      ) : medicines.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            No medicines found
                          </td>
                        </tr>
                      ) : (
                        medicines.map((m) => (
                          <tr key={m.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{m.name}</div>
                              <div
                                style={{
                                  fontSize: 'var(--mc-text-xs)',
                                  color: 'var(--mc-text-muted)',
                                }}
                              >
                                {m.brand} • {m.dosageForm}
                              </div>
                            </td>
                            <td>
                              <Badge tone="neutral">{m.category}</Badge>
                            </td>
                            <td>
                              <strong>{formatCurrency(m.price)}</strong>{' '}
                              <span
                                style={{
                                  fontSize: 'var(--mc-text-xs)',
                                  color: 'var(--mc-text-muted)',
                                  textDecoration: 'line-through',
                                }}
                              >
                                {formatCurrency(m.mrp)}
                              </span>
                            </td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 600,
                                  color: m.stock <= 10 ? 'var(--mc-danger)' : undefined,
                                }}
                              >
                                {m.stock} units
                              </span>
                            </td>
                            <td>
                              {m.requiresPrescription ? (
                                <Badge tone="accent">Rx</Badge>
                              ) : (
                                <Badge tone="neutral">OTC</Badge>
                              )}
                            </td>
                            <td>
                              <Badge tone={m.isActive !== false ? 'primary' : 'danger'}>
                                {m.isActive !== false ? 'Active' : 'Inactive'}
                              </Badge>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 'var(--mc-space-2)' }}>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleStockUpdate(m)}
                                >
                                  Edit Stock
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleToggleMedicine(m)}
                                >
                                  {m.isActive !== false ? 'Deactivate' : 'Activate'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: ORDERS */}
            {activeTab === 'orders' && (
              <div>
                <div className="mc-admin__toolbar">
                  <div className="mc-admin__filters">
                    <input
                      type="text"
                      className="mc-input"
                      placeholder="Search order number..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      style={{ maxWidth: '280px' }}
                    />
                  </div>
                </div>

                <div className="mc-admin__table-container">
                  <table className="mc-admin__table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Date</th>
                        <th>Customer / Destination</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Manage Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordersLoading ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            Loading orders...
                          </td>
                        </tr>
                      ) : orders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{ textAlign: 'center', padding: 'var(--mc-space-6)' }}
                          >
                            No orders found
                          </td>
                        </tr>
                      ) : (
                        orders.map((o) => (
                          <tr key={o.id}>
                            <td style={{ fontFamily: 'var(--mc-font-mono)', fontWeight: 600 }}>
                              {o.orderNumber}
                            </td>
                            <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{o.deliveryAddress?.fullName}</div>
                              <div
                                style={{
                                  fontSize: 'var(--mc-text-xs)',
                                  color: 'var(--mc-text-muted)',
                                }}
                              >
                                {o.deliveryAddress?.city}, {o.deliveryAddress?.postalCode}
                              </div>
                            </td>
                            <td>
                              <strong>{formatCurrency(o.total)}</strong>
                            </td>
                            <td>
                              <Badge tone={o.paymentStatus === 'paid' ? 'primary' : 'accent'}>
                                {o.paymentStatus}
                              </Badge>
                            </td>
                            <td>
                              <Badge
                                tone={
                                  o.status === 'delivered'
                                    ? 'primary'
                                    : o.status === 'cancelled'
                                      ? 'danger'
                                      : 'neutral'
                                }
                              >
                                {o.status}
                              </Badge>
                            </td>
                            <td>
                              {o.status === 'placed' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'confirmed')}
                                >
                                  Confirm
                                </Button>
                              )}
                              {o.status === 'confirmed' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'processing')}
                                >
                                  Process
                                </Button>
                              )}
                              {o.status === 'processing' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'ready_for_dispatch')}
                                >
                                  Ready Dispatch
                                </Button>
                              )}
                              {o.status === 'ready_for_dispatch' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'shipped')}
                                >
                                  Ship
                                </Button>
                              )}
                              {o.status === 'shipped' && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'out_for_delivery')}
                                >
                                  Out Delivery
                                </Button>
                              )}
                              {o.status === 'out_for_delivery' && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleOrderStatusUpdate(o, 'delivered')}
                                >
                                  Mark Delivered
                                </Button>
                              )}
                              {o.status === 'delivered' && (
                                <span
                                  style={{
                                    color: 'var(--mc-success)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  <CheckCircle2 size={14} /> Completed
                                </span>
                              )}
                              {o.status === 'cancelled' && (
                                <span
                                  style={{
                                    color: 'var(--mc-danger)',
                                    fontSize: 'var(--mc-text-xs)',
                                  }}
                                >
                                  Cancelled
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: REPORTS */}
            {activeTab === 'reports' && (
              <div>
                {reportsLoading ? (
                  <p>Generating reports...</p>
                ) : reports ? (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 'var(--mc-space-6)' }}
                  >
                    <div className="mc-admin__grid">
                      <div className="mc-admin__card">
                        <span className="mc-admin__card-title">Realized Revenue (Paid)</span>
                        <div
                          className="mc-admin__card-metric"
                          style={{ color: 'var(--mc-success)' }}
                        >
                          {formatCurrency(reports.revenue.paidRevenue)}
                        </div>
                        <span className="mc-admin__card-note">Verified settled payments</span>
                      </div>
                      <div className="mc-admin__card">
                        <span className="mc-admin__card-title">Pending COD Revenue</span>
                        <div
                          className="mc-admin__card-metric"
                          style={{ color: 'var(--mc-warning)' }}
                        >
                          {formatCurrency(reports.revenue.unpaidCodRevenue)}
                        </div>
                        <span className="mc-admin__card-note">Cash on Delivery unpaid</span>
                      </div>
                      <div className="mc-admin__card">
                        <span className="mc-admin__card-title">Total Gross Order Value</span>
                        <div className="mc-admin__card-metric">
                          {formatCurrency(reports.revenue.totalOrderValue)}
                        </div>
                        <span className="mc-admin__card-note">Excludes cancelled orders</span>
                      </div>
                      <div className="mc-admin__card">
                        <span className="mc-admin__card-title">Total Active Stock Units</span>
                        <div className="mc-admin__card-metric">
                          {reports.inventorySummary.totalStockUnits}
                        </div>
                        <span className="mc-admin__card-note">
                          Across {reports.inventorySummary.totalActiveItems} products
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                        gap: 'var(--mc-space-6)',
                      }}
                    >
                      <div className="mc-panel" style={{ padding: 'var(--mc-space-6)' }}>
                        <h3 style={{ marginBottom: 'var(--mc-space-4)' }}>
                          Orders Breakdown by Status
                        </h3>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--mc-space-2)',
                          }}
                        >
                          {Object.entries(reports.ordersByStatus).map(([status, count]) => (
                            <div
                              key={status}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: 'var(--mc-space-2) 0',
                                borderBottom: '1px solid var(--mc-border-subtle)',
                                fontSize: 'var(--mc-text-sm)',
                              }}
                            >
                              <span style={{ textTransform: 'capitalize' }}>
                                {status.replace(/_/g, ' ')}
                              </span>
                              <strong>{count}</strong>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mc-panel" style={{ padding: 'var(--mc-space-6)' }}>
                        <h3 style={{ marginBottom: 'var(--mc-space-4)' }}>
                          Best-Selling Medicines
                        </h3>
                        {reports.bestSellers.length === 0 ? (
                          <p style={{ color: 'var(--mc-text-muted)' }}>No sales recorded yet.</p>
                        ) : (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 'var(--mc-space-3)',
                            }}
                          >
                            {reports.bestSellers.map((item, idx) => (
                              <div
                                key={item.medicineId}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: 'var(--mc-space-2) 0',
                                  borderBottom: '1px solid var(--mc-border-subtle)',
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 600 }}>
                                    #{idx + 1} {item.name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 'var(--mc-text-xs)',
                                      color: 'var(--mc-text-muted)',
                                    }}
                                  >
                                    {item.brand}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <strong>{item.totalSold} sold</strong>
                                  <div
                                    style={{
                                      fontSize: 'var(--mc-text-xs)',
                                      color: 'var(--mc-primary)',
                                    }}
                                  >
                                    {formatCurrency(item.revenue)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </Container>
        </Section>
      </main>
      <Footer />
    </>
  );
}
