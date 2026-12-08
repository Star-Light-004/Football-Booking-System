/**
 * Central Role-Based Access Control (RBAC) for Mobile App (8 Management Roles).
 * Synced 100% with Web permissionUtils.js and Django backend DEFAULT_PERMISSIONS.
 */

export const DEFAULT_PERMISSIONS = {
    field_owner: [
        'dashboard_view',
        'fields_view', 'fields_create', 'fields_edit', 'fields_delete',
        'bookings_view', 'bookings_create', 'bookings_edit', 'bookings_cancel',
        'timeslots_view', 'timeslots_create', 'timeslots_edit', 'timeslots_delete',
        'services_view', 'services_create', 'services_edit', 'services_delete',
        'vouchers_view', 'vouchers_create', 'vouchers_edit', 'vouchers_delete',
        'users_view', 'users_create', 'users_edit',
        'revenue_view', 'revenue_export',
        'maintenance_manage', 'cleaning_manage',
    ],
    field_manager: [
        'dashboard_view',
        'fields_view', 'fields_edit',
        'bookings_view', 'bookings_create', 'bookings_edit', 'bookings_cancel',
        'timeslots_view', 'timeslots_create', 'timeslots_edit',
        'services_view', 'services_create', 'services_edit',
        'vouchers_view', 'vouchers_create', 'vouchers_edit',
        'users_view',
        'revenue_view',
        'maintenance_manage', 'cleaning_manage',
    ],
    receptionist: [
        'dashboard_view',
        'fields_view',
        'bookings_view', 'bookings_create', 'bookings_edit',
        'timeslots_view',
        'services_view',
        'vouchers_view',
        'users_view',
    ],
    cashier: [
        'dashboard_view',
        'bookings_view', 'bookings_edit',
        'revenue_view', 'revenue_export',
        'services_view',
        'vouchers_view',
    ],
    cleaner: [
        'dashboard_view',
        'cleaning_manage',
    ],
    service_staff: [
        'dashboard_view',
        'services_view', 'services_create', 'services_edit',
        'bookings_view',
    ],
    maintenance: [
        'dashboard_view',
        'fields_view',
        'maintenance_manage',
    ],
    admin: [
        'dashboard_view',
        'fields_view', 'fields_create', 'fields_edit', 'fields_delete',
        'bookings_view', 'bookings_create', 'bookings_edit', 'bookings_cancel',
        'timeslots_view', 'timeslots_create', 'timeslots_edit', 'timeslots_delete',
        'services_view', 'services_create', 'services_edit', 'services_delete',
        'vouchers_view', 'vouchers_create', 'vouchers_edit', 'vouchers_delete',
        'users_view', 'users_create', 'users_edit', 'users_delete',
        'revenue_view', 'revenue_export',
        'maintenance_manage', 'cleaning_manage',
    ],
};

const MODULE_PREFIX_MAP = {
    dashboard: ['dashboard', 'dashboard_view'],
    fields: ['fields', 'fields_view', 'fields_create', 'fields_edit', 'fields_delete'],
    bookings: ['bookings', 'bookings_view', 'bookings_create', 'bookings_edit', 'bookings_cancel'],
    users: ['users', 'users_view', 'users_create', 'users_edit', 'users_delete'],
    revenue: ['revenue', 'revenue_view', 'revenue_export'],
    timeslots: ['timeslots', 'timeslots_view', 'timeslots_create', 'timeslots_edit', 'timeslots_delete'],
    services: ['services', 'services_view', 'services_create', 'services_edit', 'services_delete'],
    vouchers: ['vouchers', 'vouchers_view', 'vouchers_create', 'vouchers_edit', 'vouchers_delete'],
    maintenance: ['maintenance', 'maintenance_manage'],
    cleaning: ['cleaning', 'cleaning_manage'],
    settings: ['settings', 'settings_manage'],
};

export const ROLE_ALLOWED_SCREENS = {
    admin: [
        'AdminDashboard', 'StaffBookings', 'AdminTimeslots', 'AdminTournaments',
        'AdminFields', 'Cleaning', 'Maintenance', 'AdminRevenue',
        'AdminServices', 'AdminVouchers', 'AdminUsers', 'SystemSettings',
        'AuditLogs', 'StaffOperations', 'BookingDetail', 'Profile', 'ProfileTab', 'OperationsTab',
    ],
    field_owner: [
        'AdminDashboard', 'AdminRevenue', 'AdminFields', 'StaffBookings',
        'AdminTournaments', 'AdminVouchers', 'AdminTimeslots', 'AdminServices',
        'Cleaning', 'Maintenance', 'AdminUsers', 'SystemSettings',
        'AuditLogs', 'StaffOperations', 'BookingDetail', 'Profile', 'ProfileTab', 'OperationsTab',
    ],
    field_manager: [
        'AdminDashboard', 'StaffBookings', 'AdminTimeslots', 'AdminTournaments',
        'AdminFields', 'Cleaning', 'Maintenance', 'AdminServices',
        'AdminVouchers', 'AdminRevenue', 'AdminUsers', 'StaffOperations',
        'BookingDetail', 'Profile', 'ProfileTab', 'OperationsTab',
    ],
    receptionist: [
        'StaffBookings', 'AdminTournaments', 'AdminFields', 'AdminTimeslots',
        'AdminServices', 'AdminVouchers', 'AdminUsers', 'StaffOperations',
        'BookingDetail', 'Profile', 'ProfileTab', 'OperationsTab',
    ],
    cashier: [
        'StaffBookings', 'AdminRevenue', 'AdminServices', 'AdminVouchers',
        'StaffOperations', 'BookingDetail', 'Profile', 'ProfileTab', 'OperationsTab',
    ],
    service_staff: [
        'AdminServices', 'StaffBookings', 'BookingDetail', 'Profile', 'ProfileTab',
    ],
    cleaner: [
        'Cleaning', 'Profile', 'ProfileTab',
    ],
    maintenance: [
        'Maintenance', 'AdminFields', 'Profile', 'ProfileTab',
    ],
};

export const hasRolePermission = (user, permissionKey, rolePermissionsMap = null) => {
    if (!user) return false;
    const role = String(user.role || '').toLowerCase();
    if (role === 'admin') return true;

    if ((permissionKey === 'settings' || permissionKey === 'settings_manage') && ['admin', 'field_owner'].includes(role)) {
        return true;
    }

    const dynamicPerms =
        rolePermissionsMap && Array.isArray(rolePermissionsMap[role])
            ? rolePermissionsMap[role]
            : null;
    const basePerms = dynamicPerms !== null ? dynamicPerms : (DEFAULT_PERMISSIONS[role] || []);
    const sessionPerms = Array.isArray(user.permissions) ? user.permissions : [];
    const perms = Array.from(new Set([...basePerms, ...sessionPerms]));

    if (perms.includes(permissionKey)) return true;

    if (MODULE_PREFIX_MAP[permissionKey]) {
        return perms.some((p) => MODULE_PREFIX_MAP[permissionKey].includes(p));
    }

    for (const [modKey, subKeys] of Object.entries(MODULE_PREFIX_MAP)) {
        if (subKeys.includes(permissionKey) && perms.includes(modKey)) {
            return true;
        }
    }
    return false;
};

export const canRoleAccessScreen = (role, screenName) => {
    const r = String(role || '').toLowerCase();
    const allowed = ROLE_ALLOWED_SCREENS[r] || [];
    return allowed.includes(screenName);
};

export const isManagementRole = (role) => {
    const r = String(role || '').toLowerCase();
    return ['admin', 'field_owner', 'field_manager'].includes(r);
};
