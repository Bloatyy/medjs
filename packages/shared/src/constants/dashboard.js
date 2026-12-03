export const ADMIN_DASHBOARD_ROUTES = {
  overview: '/admin/overview',
  users: '/admin/users',
  usersCreatePharmacist: '/admin/users/pharmacist',
  userStatus: (id) => `/admin/users/${encodeURIComponent(id)}/status`,
  medicines: '/admin/medicines',
  medicineDetail: (id) => `/admin/medicines/${encodeURIComponent(id)}`,
  medicineStatus: (id) => `/admin/medicines/${encodeURIComponent(id)}/status`,
  medicineStock: (id) => `/admin/medicines/${encodeURIComponent(id)}/stock`,
  reports: '/admin/reports',
};

export const PHARMACIST_DASHBOARD_ROUTES = {
  overview: '/pharmacist/overview',
  prescriptions: '/pharmacist/prescriptions',
  orders: '/staff/orders',
};
