'use client';

import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  PackageSearch,
  Plus,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { formatCurrency } from '@medicare/shared';

import {
  createAdminMedicineClient,
  createPharmacistClient,
  getAdminOverviewClient,
  getAdminReportsClient,
  listAdminMedicinesClient,
  listAdminUsersClient,
  toggleMedicineActiveClient,
  toggleUserStatusClient,
  updateMedicineStockClient,
} from '../../lib/adminClient';
import { updateOrderStatusClient, listStaffOrdersClient } from '../../lib/pharmacistClient';

export function AdminDashboardView({ initialMetrics, adminUser }) {
  const [tab, setTab] = useState('overview');
  const [metrics, setMetrics] = useState(initialMetrics);

  // Users state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [showAddPharm, setShowAddPharm] = useState(false);
  const [pharmName, setPharmName] = useState('');
  const [pharmEmail, setPharmEmail] = useState('');
  const [pharmPassword, setPharmPassword] = useState('');
  const [pharmError, setPharmError] = useState(null);

  // Medicines state
  const [medicines, setMedicines] = useState([]);
  const [medSearch, setMedSearch] = useState('');
  const [showAddMed, setShowAddMed] = useState(false);
  const [medName, setMedName] = useState('');
  const [medBrand, setMedBrand] = useState('');
  const [medCategory, setMedCategory] = useState('prescription');
  const [medDosage, setMedDosage] = useState('tablet');
  const [medPrice, setMedPrice] = useState('100');
  const [medMrp, setMedMrp] = useState('120');
  const [medStock, setMedStock] = useState('50');
  const [medRx, setMedRx] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);

  // Reports state
  const [reports, setReports] = useState(null);

  const loadMetrics = async () => {
    try {
      const data = await getAdminOverviewClient();
      setMetrics(data);
    } catch {
      // ignore
    }
  };

  const loadUsers = async () => {
    try {
      const data = await listAdminUsersClient({ search: userSearch || undefined, role: userRole || undefined });
      setUsers(data.users);
    } catch {
      // ignore
    }
  };

  const loadMedicines = async () => {
    try {
      const data = await listAdminMedicinesClient({ search: medSearch || undefined });
      setMedicines(data.medicines);
    } catch {
      // ignore
    }
  };

  const loadOrders = async () => {
    try {
      const data = await listStaffOrdersClient();
      setOrders(data.orders);
    } catch {
      // ignore
    }
  };

  const loadReports = async () => {
    try {
      const data = await getAdminReportsClient();
      setReports(data);
    } catch {
      // ignore
    }
  };

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    if (nextTab === 'overview') loadMetrics();
    if (nextTab === 'users') loadUsers();
    if (nextTab === 'medicines') loadMedicines();
    if (nextTab === 'orders') loadOrders();
    if (nextTab === 'reports') loadReports();
  };

  const handleCreatePharmacist = async (e) => {
    e.preventDefault();
    setPharmError(null);
    try {
      await createPharmacistClient({
        name: pharmName,
        email: pharmEmail,
        password: pharmPassword,
      });
      setShowAddPharm(false);
      setPharmName('');
      setPharmEmail('');
      setPharmPassword('');
      loadUsers();
      loadMetrics();
    } catch (err) {
      setPharmError(err instanceof Error ? err.message : 'Failed to create pharmacist');
    }
  };

  const handleToggleUser = async (u) => {
    try {
      await toggleUserStatusClient(u.id, !u.isActive);
      loadUsers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating user');
    }
  };

  const handleCreateMedicine = async (e) => {
    e.preventDefault();
    try {
      const input = {
        name: medName,
        brand: medBrand,
        category: medCategory,
        dosageForm: medDosage,
        price: Number(medPrice),
        mrp: Number(medMrp),
        stock: Number(medStock),
        requiresPrescription: medRx,
        description: 'Quality medicine stocked by MediCare+',
      };
      await createAdminMedicineClient(input);
      setShowAddMed(false);
      setMedName('');
      setMedBrand('');
      loadMedicines();
      loadMetrics();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create medicine');
    }
  };

  const handleEditStock = async (m) => {
    const val = prompt(`New stock for ${m.name}:`, String(m.stock));
    if (val === null) return;
    const stock = Number(val);
    if (Number.isNaN(stock) || stock < 0) return;
    try {
      await updateMedicineStockClient(m.id, stock);
      loadMedicines();
      loadMetrics();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating stock');
    }
  };

  const handleToggleMedicine = async (m) => {
    try {
      await toggleMedicineActiveClient(m.id, !m.isActive);
      loadMedicines();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating medicine status');
    }
  };

  const handleUpdateOrderStatus = async (o, nextStatus) => {
    try {
      await updateOrderStatusClient(o.id, nextStatus, 'Updated via Next.js Admin portal');
      loadOrders();
      loadMetrics();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating order');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 'var(--mc-space-6)' }}>
        <span className="mc-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={16} /> Administrative Portal
        </span>
        <h1 className="mc-page-title" style={{ margin: 'var(--mc-space-2) 0' }}>
          Platform Management Console
        </h1>
        <p className="mc-page-lead" style={{ margin: 0 }}>
          Signed in as <strong>{adminUser.name}</strong> ({adminUser.email})
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--mc-space-2)', borderBottom: '2px solid var(--mc-border)', marginBottom: 'var(--mc-space-6)', overflowX: 'auto' }}>
        <button
          type="button"
          onClick={() => handleTabChange('overview')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'overview' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'overview' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <BarChart3 size={16} /> Overview
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('users')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'users' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'users' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Users size={16} /> Users
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('medicines')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'medicines' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'medicines' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <PackageSearch size={16} /> Inventory
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('orders')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'orders' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'orders' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Truck size={16} /> Orders
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('reports')}
          style={{
            padding: 'var(--mc-space-3) var(--mc-space-5)',
            background: 'none',
            border: 'none',
            borderBottom: tab === 'reports' ? '3px solid var(--mc-primary)' : '3px solid transparent',
            color: tab === 'reports' ? 'var(--mc-primary)' : 'var(--mc-text-muted)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <BarChart3 size={16} /> Reports
        </button>
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--mc-space-4)' }}>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Customers</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>{metrics.totalCustomers}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Registered</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Pharmacists</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>{metrics.totalPharmacists}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Licensed Staff</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Active Medicines</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>{metrics.activeMedicines}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>In catalogue</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Low Stock Alert</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: metrics.lowStockMedicines > 0 ? 'var(--mc-danger)' : 'var(--mc-primary)', margin: '4px 0' }}>{metrics.lowStockMedicines}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Stock ≤ 10 units</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Total Orders</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>{metrics.totalOrders}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>All placed orders</span>
          </div>
          <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)', textTransform: 'uppercase' }}>Pending Rx</span>
            <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-warning)', margin: '4px 0' }}>{metrics.pendingPrescriptions}</div>
            <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Review queue count</span>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--mc-space-4)', flexWrap: 'wrap', gap: 'var(--mc-space-3)' }}>
            <div style={{ display: 'flex', gap: 'var(--mc-space-3)' }}>
              <input
                type="text"
                placeholder="Search name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ padding: 'var(--mc-space-2) var(--mc-space-3)', borderRadius: 'var(--mc-radius-md)', border: '1px solid var(--mc-border)' }}
              />
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                style={{ padding: 'var(--mc-space-2) var(--mc-space-3)', borderRadius: 'var(--mc-radius-md)', border: '1px solid var(--mc-border)' }}
              >
                <option value="">All Roles</option>
                <option value="customer">Customer</option>
                <option value="pharmacist">Pharmacist</option>
                <option value="admin">Admin</option>
              </select>
              <button type="button" onClick={loadUsers} className="mc-btn mc-btn--secondary mc-btn--sm">Search</button>
            </div>
            <button type="button" onClick={() => setShowAddPharm(!showAddPharm)} className="mc-btn mc-btn--primary mc-btn--sm">
              <Plus size={16} /> Create Pharmacist
            </button>
          </div>

          {showAddPharm && (
            <div className="mc-panel" style={{ padding: 'var(--mc-space-5)', marginBottom: 'var(--mc-space-5)' }}>
              <h3>Create Pharmacist Account</h3>
              {pharmError && <p style={{ color: 'var(--mc-danger)', margin: 'var(--mc-space-2) 0' }}>{pharmError}</p>}
              <form onSubmit={handleCreatePharmacist} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--mc-space-3)', marginTop: 'var(--mc-space-3)' }}>
                <input
                  type="text"
                  placeholder="Full Name"
                  value={pharmName}
                  onChange={(e) => setPharmName(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={pharmEmail}
                  onChange={(e) => setPharmEmail(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <input
                  type="password"
                  placeholder="Password (min 12 chars)"
                  value={pharmPassword}
                  onChange={(e) => setPharmPassword(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="mc-btn mc-btn--primary mc-btn--sm">Save Pharmacist</button>
                  <button type="button" onClick={() => setShowAddPharm(false)} className="mc-btn mc-btn--secondary mc-btn--sm">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div style={{ overflowX: 'auto', border: '1px solid var(--mc-border)', borderRadius: 'var(--mc-radius-lg)', backgroundColor: 'var(--mc-surface)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--mc-text-sm)' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--mc-surface-subtle)', borderBottom: '1px solid var(--mc-border)' }}>
                  <th style={{ padding: '12px' }}>Name</th>
                  <th style={{ padding: '12px' }}>Email</th>
                  <th style={{ padding: '12px' }}>Role</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>No users found</td></tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--mc-border-subtle)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{u.name}</td>
                      <td style={{ padding: '12px' }}>{u.email}</td>
                      <td style={{ padding: '12px' }}><span className="mc-badge mc-badge--neutral">{u.role}</span></td>
                      <td style={{ padding: '12px' }}>
                        <span className={`mc-badge ${u.isActive ? 'mc-badge--success' : 'mc-badge--danger'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <button type="button" onClick={() => handleToggleUser(u)} className="mc-btn mc-btn--secondary mc-btn--sm">
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MEDICINES */}
      {tab === 'medicines' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--mc-space-4)', flexWrap: 'wrap', gap: 'var(--mc-space-3)' }}>
            <div style={{ display: 'flex', gap: 'var(--mc-space-3)' }}>
              <input
                type="text"
                placeholder="Search catalogue..."
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                style={{ padding: 'var(--mc-space-2) var(--mc-space-3)', borderRadius: 'var(--mc-radius-md)', border: '1px solid var(--mc-border)' }}
              />
              <button type="button" onClick={loadMedicines} className="mc-btn mc-btn--secondary mc-btn--sm">Search</button>
            </div>
            <button type="button" onClick={() => setShowAddMed(!showAddMed)} className="mc-btn mc-btn--primary mc-btn--sm">
              <Plus size={16} /> Add Medicine
            </button>
          </div>

          {showAddMed && (
            <div className="mc-panel" style={{ padding: 'var(--mc-space-5)', marginBottom: 'var(--mc-space-5)' }}>
              <h3>Add New Medicine</h3>
              <form onSubmit={handleCreateMedicine} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--mc-space-3)', marginTop: 'var(--mc-space-3)' }}>
                <input
                  type="text"
                  placeholder="Medicine Name"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <input
                  type="text"
                  placeholder="Brand"
                  value={medBrand}
                  onChange={(e) => setMedBrand(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <select
                  value={medCategory}
                  onChange={(e) => setMedCategory(e.target.value)}
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                >
                  <option value="prescription">Prescription</option>
                  <option value="chronic-care">Chronic Care</option>
                  <option value="wellness">Wellness</option>
                  <option value="first-aid">First Aid</option>
                  <option value="diagnostics">Diagnostics</option>
                  <option value="baby-care">Baby Care</option>
                </select>
                <select
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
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
                  placeholder="Price"
                  value={medPrice}
                  onChange={(e) => setMedPrice(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <input
                  type="number"
                  placeholder="MRP"
                  value={medMrp}
                  onChange={(e) => setMedMrp(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <input
                  type="number"
                  placeholder="Stock"
                  value={medStock}
                  onChange={(e) => setMedStock(e.target.value)}
                  required
                  style={{ padding: '8px', border: '1px solid var(--mc-border)', borderRadius: '6px' }}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--mc-text-sm)' }}>
                  <input
                    type="checkbox"
                    checked={medRx}
                    onChange={(e) => setMedRx(e.target.checked)}
                  />
                  Prescription required
                </label>
                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px' }}>
                  <button type="submit" className="mc-btn mc-btn--primary mc-btn--sm">Create Medicine</button>
                  <button type="button" onClick={() => setShowAddMed(false)} className="mc-btn mc-btn--secondary mc-btn--sm">Cancel</button>
                </div>
              </form>
            </div>
          )}

          <div style={{ overflowX: 'auto', border: '1px solid var(--mc-border)', borderRadius: 'var(--mc-radius-lg)', backgroundColor: 'var(--mc-surface)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--mc-text-sm)' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--mc-surface-subtle)', borderBottom: '1px solid var(--mc-border)' }}>
                  <th style={{ padding: '12px' }}>Medicine</th>
                  <th style={{ padding: '12px' }}>Category</th>
                  <th style={{ padding: '12px' }}>Price</th>
                  <th style={{ padding: '12px' }}>Stock</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((m) => (
                  <tr key={m.id} style={{ borderBottom: '1px solid var(--mc-border-subtle)' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>{m.brand}</div>
                    </td>
                    <td style={{ padding: '12px' }}><span className="mc-badge mc-badge--neutral">{m.category}</span></td>
                    <td style={{ padding: '12px' }}><strong>{formatCurrency(m.price)}</strong></td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ fontWeight: 600, color: m.stock <= 10 ? 'var(--mc-danger)' : undefined }}>
                        {m.stock} units
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className={`mc-badge ${m.isActive !== false ? 'mc-badge--success' : 'mc-badge--danger'}`}>
                        {m.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      <button type="button" onClick={() => handleEditStock(m)} className="mc-btn mc-btn--secondary mc-btn--sm">Stock</button>
                      <button type="button" onClick={() => handleToggleMedicine(m)} className="mc-btn mc-btn--ghost mc-btn--sm">
                        {m.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div style={{ overflowX: 'auto', border: '1px solid var(--mc-border)', borderRadius: 'var(--mc-radius-lg)', backgroundColor: 'var(--mc-surface)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--mc-text-sm)' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--mc-surface-subtle)', borderBottom: '1px solid var(--mc-border)' }}>
                <th style={{ padding: '12px' }}>Order #</th>
                <th style={{ padding: '12px' }}>Customer</th>
                <th style={{ padding: '12px' }}>Total</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Manage</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--mc-border-subtle)' }}>
                  <td style={{ padding: '12px', fontFamily: 'var(--mc-font-mono)' }}>{o.orderNumber}</td>
                  <td style={{ padding: '12px' }}>{o.deliveryAddress?.fullName}</td>
                  <td style={{ padding: '12px' }}><strong>{formatCurrency(o.total)}</strong></td>
                  <td style={{ padding: '12px' }}><span className="mc-badge mc-badge--info">{o.status}</span></td>
                  <td style={{ padding: '12px' }}>
                    {o.status === 'placed' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'confirmed')} className="mc-btn mc-btn--secondary mc-btn--sm">Confirm</button>
                    )}
                    {o.status === 'confirmed' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'processing')} className="mc-btn mc-btn--secondary mc-btn--sm">Process</button>
                    )}
                    {o.status === 'processing' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'ready_for_dispatch')} className="mc-btn mc-btn--secondary mc-btn--sm">Ready</button>
                    )}
                    {o.status === 'ready_for_dispatch' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'shipped')} className="mc-btn mc-btn--secondary mc-btn--sm">Ship</button>
                    )}
                    {o.status === 'shipped' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'out_for_delivery')} className="mc-btn mc-btn--secondary mc-btn--sm">Out</button>
                    )}
                    {o.status === 'out_for_delivery' && (
                      <button type="button" onClick={() => handleUpdateOrderStatus(o, 'delivered')} className="mc-btn mc-btn--primary mc-btn--sm">Deliver</button>
                    )}
                    {o.status === 'delivered' && (
                      <span style={{ color: 'var(--mc-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={14} /> Completed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && reports && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--mc-space-6)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--mc-space-4)' }}>
            <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Realized Revenue</span>
              <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-success)', margin: '4px 0' }}>
                {formatCurrency(reports.revenue.paidRevenue)}
              </div>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Settled payments</span>
            </div>
            <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Pending COD</span>
              <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-warning)', margin: '4px 0' }}>
                {formatCurrency(reports.revenue.unpaidCodRevenue)}
              </div>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Unpaid upon delivery</span>
            </div>
            <div className="mc-panel" style={{ padding: 'var(--mc-space-5)' }}>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Total Order Volume</span>
              <div style={{ fontSize: 'var(--mc-text-3xl)', fontWeight: 700, color: 'var(--mc-primary)', margin: '4px 0' }}>
                {formatCurrency(reports.revenue.totalOrderValue)}
              </div>
              <span style={{ fontSize: 'var(--mc-text-xs)', color: 'var(--mc-text-muted)' }}>Excludes cancelled</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
