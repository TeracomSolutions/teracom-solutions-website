// The Email sending card's Edit form (Connections > Services). The backend sends every field for both ways of
// sending (services/connections.py, "email"); these helpers pick the ones the chosen method uses, so the form
// shows the mail server boxes or the Microsoft 365 app boxes, never both. Pure, so node --test can load it.

export const EMAIL_METHODS = [
  { value: 'smtp', label: 'Mail server with password' },
  { value: 'm365_graph', label: 'Microsoft 365 through Microsoft Graph' },
];

const FIELDS = {
  smtp: ['method', 'host', 'port', 'use_tls', 'username', 'password', 'from_email', 'from_name'],
  m365_graph: ['method', 'tenant_id', 'client_id', 'client_secret', 'from_email', 'from_name'],
};

// Short labels for the boxes; the rest keep the backend's own label.
const LABELS = {
  method: 'Method',
  tenant_id: 'Tenant ID',
  client_id: 'Client ID',
  client_secret: 'Client secret',
  from_email: 'From address',
  from_name: 'From name',
};

export function emailMethodLabel(value) {
  return EMAIL_METHODS.find((m) => m.value === value)?.label || value;
}

/** The field names the Edit form shows for a method; anything unknown is the mail server. */
export function emailFieldsFor(method) {
  return FIELDS[method] || FIELDS.smtp;
}

/** The connection's fields to show. Email sending: only the chosen method's, in the order above; others as sent. */
export function visibleFields(connectionKey, fields, values) {
  const list = Array.isArray(fields) ? fields : [];
  if (connectionKey !== 'email') return list;
  const shown = emailFieldsFor(values?.method);
  return shown.map((name) => list.find((field) => field.name === name)).filter(Boolean);
}

export function emailFieldLabel(connectionKey, field) {
  if (connectionKey === 'email' && LABELS[field.name]) return LABELS[field.name];
  return field.label;
}
