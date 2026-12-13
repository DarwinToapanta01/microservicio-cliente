import { Fragment, useEffect, useMemo, useState } from 'react';

const tokenKey = 'microservicios.accessToken';
const roleKey = 'microservicios.role';

async function api(path, options = {}) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) throw new Error('Ruta inválida');
  const token = localStorage.getItem(tokenKey);
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers };
  const response = await fetch(path, { ...options, headers });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || payload.mensaje || `Error HTTP ${response.status}`);
  return payload;
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      onLogin(result);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  return <main className="login-wrap"><section className="login-card">
    <div className="brand-mark">ES</div><p className="eyebrow">ARQUITECTURA DE SOFTWARE</p>
    <h1>Panel de gestión</h1><p className="muted">Ingresa con una cuenta habilitada para el sistema.</p>
    <form onSubmit={submit} className="stack">
      <label>Usuario<input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required maxLength="80" /></label>
      <label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required maxLength="128" /></label>
      {error && <p className="alert error">{error}</p>}
      <button type="submit" className="primary full" disabled={loading}>{loading ? 'Ingresando…' : 'Iniciar sesión'}</button>
    </form>
  </section></main>;
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(tokenKey));
  const [role, setRole] = useState(() => localStorage.getItem(roleKey));
  const [page, setPage] = useState('clientes');
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [clientForm, setClientForm] = useState({ codigo: '', nombre: '', correo: '' });
  const [productForm, setProductForm] = useState({ codigo: '', nombre: '', precio: '', stock: '' });
  const [invoiceForm, setInvoiceForm] = useState({ codigo: '', cantidad: '1', descuento: '0', iva: '0' });
  const [lines, setLines] = useState([{ cod_producto: '', cantidad: 1 }]);
  const [openInvoice, setOpenInvoice] = useState('');
  const admin = role === 'ADMINISTRADOR';

  function signOut() {
    localStorage.removeItem(tokenKey); localStorage.removeItem(roleKey); setToken(null); setRole(null);
    setClients([]); setProducts([]); setInvoices([]);
  }
  function acceptLogin(result) {
    localStorage.setItem(tokenKey, result.access_token); localStorage.setItem(roleKey, result.role);
    setToken(result.access_token); setRole(result.role); setPage('clientes');
  }

  async function loadAll() {
    setLoading(true); setError('');
    try {
      const [c, p, f] = await Promise.all([api('/api/clientes'), api('/api/productos'), api('/api/facturas')]);
      setClients(c); setProducts(p); setInvoices(f);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  async function toggleInvoiceDetails(code) {
    if (openInvoice === code) { setOpenInvoice(''); return; }
    setOpenInvoice(code); setError('');
    try {
      const detail = await api(`/api/facturas/${encodeURIComponent(code)}`);
      setInvoices(current => current.map(invoice => invoice.codigo === code ? detail : invoice));
    } catch (err) { setError(err.message); setOpenInvoice(''); }
  }
  useEffect(() => { if (token) void loadAll(); }, [token]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 3200); return () => clearTimeout(timer); }, [notice]);

  async function submitClient(event) {
    event.preventDefault(); setError('');
    try {
      const editing = Boolean(clientForm.codigo);
      await api(editing ? `/api/clientes/${clientForm.codigo}` : '/api/clientes', {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify({ nombre: clientForm.nombre.trim(), correo: clientForm.correo.trim() }),
      });
      setClientForm({ codigo: '', nombre: '', correo: '' }); setNotice(editing ? 'Cliente actualizado.' : 'Cliente registrado.'); await loadAll();
    } catch (err) { setError(err.message); }
  }
  async function removeClient(code) {
    if (!window.confirm('¿Eliminar este cliente?')) return;
    try { await api(`/api/clientes/${code}`, { method: 'DELETE' }); setNotice('Cliente eliminado.'); await loadAll(); }
    catch (err) { setError(err.message); }
  }
  async function submitProduct(event) {
    event.preventDefault(); setError('');
    const body = { nombre: productForm.nombre.trim(), precio: Number(productForm.precio), stock: Number(productForm.stock) };
    try {
      const editing = Boolean(productForm.codigo);
      await api(editing ? `/api/productos/${productForm.codigo}` : '/api/productos', { method: editing ? 'PUT' : 'POST', body: JSON.stringify(body) });
      setProductForm({ codigo: '', nombre: '', precio: '', stock: '' }); setNotice(editing ? 'Producto actualizado.' : 'Producto registrado.'); await loadAll();
    } catch (err) { setError(err.message); }
  }
  async function removeProduct(code) {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try { await api(`/api/productos/${code}`, { method: 'DELETE' }); setNotice('Producto eliminado.'); await loadAll(); }
    catch (err) { setError(err.message); }
  }
  function updateLine(index, key, value) { setLines(current => current.map((line, i) => i === index ? { ...line, [key]: value } : line)); }
  function addLine() { setLines(current => [...current, { cod_producto: '', cantidad: 1 }]); }
  function dropLine(index) { setLines(current => current.length > 1 ? current.filter((_, i) => i !== index) : current); }
  const subtotal = useMemo(() => lines.reduce((sum, line) => {
    const p = products.find(item => String(item.codigo) === String(line.cod_producto));
    return sum + (p ? Number(p.precio) * Number(line.cantidad || 0) : 0);
  }, 0), [lines, products]);
  const total = Math.max(0, subtotal - Number(invoiceForm.descuento || 0) + Number(invoiceForm.iva || 0));

  async function submitInvoice(event) {
    event.preventDefault(); setError('');
    const details = lines.map(line => ({ cod_producto: Number(line.cod_producto), cantidad: Number(line.cantidad) }));
    if (details.some(line => !line.cod_producto || !Number.isInteger(line.cantidad) || line.cantidad < 1)) {
      setError('Selecciona productos y cantidades enteras mayores que cero.'); return;
    }
    try {
      const codigo = invoiceForm.codigo.trim() || `FAC-${Date.now()}`;
      await api('/api/facturas', { method: 'POST', body: JSON.stringify({
        codigo, fecha: new Date().toISOString().slice(0, 10), cod_cliente: Number(invoiceForm.cod_cliente),
        descuento: Number(invoiceForm.descuento), iva: Number(invoiceForm.iva), detalles_factura: details,
      }) });
      setInvoiceForm({ codigo: '', cod_cliente: '', descuento: '0', iva: '0' });
      setLines([{ cod_producto: '', cantidad: 1 }]); setNotice('Factura registrada.'); await loadAll();
    } catch (err) { setError(err.message); }
  }

  if (!token) return <Login onLogin={acceptLogin} />;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="brand-mark small">ES</span><span><b>Microservicios</b><small>Panel académico</small></span></div>
      <p className="nav-label">GESTIÓN</p>
      {[['clientes', 'Clientes', '01'], ['productos', 'Productos', '02'], ['facturas', 'Facturación', '03']].map(([id, label, number]) =>
        <button type="button" key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => { setPage(id); setError(''); }}><span className="nav-number">{number}</span>{label}</button>)}
      <div className="sidebar-bottom"><span className="role-pill">{role}</span><button type="button" className="signout" onClick={signOut}>Cerrar sesión</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><p className="eyebrow">SISTEMA DE CLIENTES, PRODUCTOS Y FACTURAS</p><h1>{page === 'clientes' ? 'Clientes' : page === 'productos' ? 'Productos' : 'Facturación'}</h1></div><div className="user-chip"><span className="avatar">{admin ? 'A' : 'U'}</span><span><b>{admin ? 'Administrador' : 'Usuario'}</b><small>Sesión protegida</small></span></div></header>
      <section className="content">
        {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success" role="status">{notice}</div>}
        {loading && <p className="muted loading">Actualizando información…</p>}
        {page === 'clientes' && <div className="two-column">
          <section className="panel"><div className="panel-title"><div><p className="eyebrow">DIRECTORIO</p><h2>Clientes registrados</h2></div><span className="count">{clients.length}</span></div>
            <div className="table-wrap"><table><thead><tr><th>Código</th><th>Nombre</th><th>Correo</th>{admin && <th />}</tr></thead><tbody>{clients.map(c => <tr key={c.codigo}><td className="code">{c.codigo}</td><td>{c.nombre}</td><td>{c.correo}</td>{admin && <td className="actions"><button type="button" className="text-button" onClick={() => setClientForm({ codigo: c.codigo, nombre: c.nombre, correo: c.correo })}>Editar</button><button type="button" className="text-button danger-text" onClick={() => removeClient(c.codigo)}>Eliminar</button></td>}</tr>)}{clients.length === 0 && <tr><td colSpan={admin ? 4 : 3} className="empty">No hay clientes registrados.</td></tr>}</tbody></table></div>
          </section>
          {admin && <section className="panel form-panel"><div className="panel-title"><div><p className="eyebrow">REGISTRO</p><h2>{clientForm.codigo ? 'Editar cliente' : 'Nuevo cliente'}</h2></div></div>
            <form className="stack" onSubmit={submitClient}><label>Nombre<input required maxLength="120" value={clientForm.nombre} onChange={e => setClientForm({ ...clientForm, nombre: e.target.value })} /></label><label>Correo electrónico<input type="email" required maxLength="254" value={clientForm.correo} onChange={e => setClientForm({ ...clientForm, correo: e.target.value })} /></label><div className="form-actions"><button type="submit" className="primary">{clientForm.codigo ? 'Guardar cambios' : 'Registrar cliente'}</button>{clientForm.codigo && <button type="button" className="secondary" onClick={() => setClientForm({ codigo: '', nombre: '', correo: '' })}>Cancelar</button>}</div></form>
          </section>}
        </div>}
        {page === 'productos' && <div className="two-column">
          <section className="panel"><div className="panel-title"><div><p className="eyebrow">CATÁLOGO</p><h2>Productos disponibles</h2></div><span className="count">{products.length}</span></div><div className="table-wrap"><table><thead><tr><th>Código</th><th>Nombre</th><th>Precio</th><th>Stock</th>{admin && <th />}</tr></thead><tbody>{products.map(p => <tr key={p.codigo}><td className="code">{p.codigo}</td><td>{p.nombre}</td><td>${Number(p.precio).toFixed(2)}</td><td><span className={`stock ${p.stock === 0 ? 'empty-stock' : ''}`}>{p.stock}</span></td>{admin && <td className="actions"><button type="button" className="text-button" onClick={() => setProductForm({ codigo: p.codigo, nombre: p.nombre, precio: p.precio, stock: p.stock })}>Editar</button><button type="button" className="text-button danger-text" onClick={() => removeProduct(p.codigo)}>Eliminar</button></td>}</tr>)}{products.length === 0 && <tr><td colSpan={admin ? 5 : 4} className="empty">No hay productos registrados.</td></tr>}</tbody></table></div></section>
          {admin && <section className="panel form-panel"><div className="panel-title"><div><p className="eyebrow">INVENTARIO</p><h2>{productForm.codigo ? 'Editar producto' : 'Nuevo producto'}</h2></div></div><form className="stack" onSubmit={submitProduct}><label>Nombre<input required maxLength="120" value={productForm.nombre} onChange={e => setProductForm({ ...productForm, nombre: e.target.value })} /></label><div className="form-row"><label>Precio<input type="number" min="0" step="0.01" required value={productForm.precio} onChange={e => setProductForm({ ...productForm, precio: e.target.value })} /></label><label>Stock<input type="number" min="0" step="1" required value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: e.target.value })} /></label></div><div className="form-actions"><button type="submit" className="primary">{productForm.codigo ? 'Guardar cambios' : 'Registrar producto'}</button>{productForm.codigo && <button type="button" className="secondary" onClick={() => setProductForm({ codigo: '', nombre: '', precio: '', stock: '' })}>Cancelar</button>}</div></form></section>}
        </div>}
        {page === 'facturas' && <div className="invoice-layout">
          <section className="panel"><div className="panel-title"><div><p className="eyebrow">DOCUMENTOS</p><h2>Facturas registradas</h2></div><span className="count">{invoices.length}</span></div><div className="table-wrap"><table><thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Total</th><th /></tr></thead><tbody>{invoices.map(f => <Fragment key={f.codigo}><tr><td className="code">{f.codigo}</td><td>{String(f.fecha).slice(0, 10)}</td><td>{clients.find(c => Number(c.codigo) === Number(f.cod_cliente))?.nombre || `#${f.cod_cliente}`}</td><td className="money">${Number(f.total_a_pagar).toFixed(2)}</td><td><button type="button" className="text-button" onClick={() => toggleInvoiceDetails(f.codigo)}>{openInvoice === f.codigo ? 'Ocultar' : 'Ver detalle'}</button></td></tr>{openInvoice === f.codigo && <tr key={`${f.codigo}-details`}><td colSpan="5" className="detail-cell"><b>Detalle</b><div className="detail-list">{(f.detalles_factura || []).map(d => { const product = products.find(p => Number(p.codigo) === Number(d.cod_producto)); return <span key={d.codigo}>{product?.nombre || `Producto #${d.cod_producto}`} × {d.cantidad} <b>${Number(d.subtotal).toFixed(2)}</b></span>; })}</div><small>Subtotal ${Number(f.total).toFixed(2)} · Descuento ${Number(f.descuento).toFixed(2)} · IVA ${Number(f.iva).toFixed(2)}</small></td></tr>}</Fragment>)}{invoices.length === 0 && <tr><td colSpan="5" className="empty">Aún no hay facturas.</td></tr>}</tbody></table></div></section>
          <section className="panel form-panel invoice-form"><div className="panel-title"><div><p className="eyebrow">NUEVA VENTA</p><h2>Crear factura</h2></div></div><form className="stack" onSubmit={submitInvoice}><label>Código (opcional)<input maxLength="40" placeholder="Se genera automáticamente" value={invoiceForm.codigo} onChange={e => setInvoiceForm({ ...invoiceForm, codigo: e.target.value })} /></label><label>Cliente<select required value={invoiceForm.cod_cliente || ''} onChange={e => setInvoiceForm({ ...invoiceForm, cod_cliente: e.target.value })}><option value="">Selecciona un cliente</option>{clients.map(c => <option key={c.codigo} value={c.codigo}>{c.nombre} · {c.correo}</option>)}</select></label>
            <div className="line-heading"><b>Productos</b><button type="button" className="text-button" onClick={addLine}>+ Agregar producto</button></div>
            {lines.map((line, i) => <div className="invoice-line" key={i}><select required value={line.cod_producto} onChange={e => updateLine(i, 'cod_producto', e.target.value)}><option value="">Producto</option>{products.map(p => <option key={p.codigo} value={p.codigo}>{p.nombre} · ${Number(p.precio).toFixed(2)}</option>)}</select><input type="number" aria-label="Cantidad" min="1" step="1" required value={line.cantidad} onChange={e => updateLine(i, 'cantidad', Number(e.target.value))} /><button type="button" className="remove-line" aria-label="Quitar producto" onClick={() => dropLine(i)}>×</button></div>)}
            <div className="form-row"><label>Descuento ($)<input type="number" min="0" step="0.01" value={invoiceForm.descuento} onChange={e => setInvoiceForm({ ...invoiceForm, descuento: e.target.value })} /></label><label>IVA ($)<input type="number" min="0" step="0.01" value={invoiceForm.iva} onChange={e => setInvoiceForm({ ...invoiceForm, iva: e.target.value })} /></label></div>
            <div className="totals"><span>Subtotal <b>${subtotal.toFixed(2)}</b></span><span>Total a pagar <b className="grand-total">${total.toFixed(2)}</b></span></div><button type="submit" className="primary full">Registrar factura</button></form></section>
        </div>}
        <footer className="footer">ESPE · Sistema académico de microservicios <button type="button" className="refresh" onClick={loadAll}>Actualizar datos</button></footer>
      </section>
    </main>
  </div>;
}
