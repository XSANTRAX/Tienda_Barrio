import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  RotateCcw,
  X,
  Warehouse,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const FORM_INICIAL = {
  idInventario: '',
  idProducto: '',
  nombreProducto: '',
  precio: '',
  stockMinimo: 5,
  cantidadBodega: 0,
  cantidadMostrador: 0,
  idCategoria: '',
  idProveedor: '',
};

export default function InventarioPage() {
  const [inventarios, setInventarios] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [proveedores, setProveedores] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroProveedor, setFiltroProveedor] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);

  const esEdicion = Boolean(form.idInventario && form.idProducto);

  const cargarInventario = async () => {
    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const [resInv, resProd, resCat, resProv] = await Promise.all([
        axiosClient.get('/inventarios'),
        axiosClient.get('/productos'),
        axiosClient.get('/categorias'),
        axiosClient.get('/proveedores'),
      ]);

      setInventarios(Array.isArray(resInv.data) ? resInv.data : []);
      setProductos(Array.isArray(resProd.data) ? resProd.data : []);
      setCategorias(Array.isArray(resCat.data) ? resCat.data : []);
      setProveedores(Array.isArray(resProv.data) ? resProv.data : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.response?.status === 404
            ? 'Alguna ruta de inventario devolvió 404 en el backend.'
            : 'Error cargando inventario, productos, categorías o proveedores.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarInventario();
  }, []);

  const filasCombinadas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return inventarios
      .map((inv, idx) => {
        const prod =
          productos.find((p) => String(p.idProducto) === String(inv.idProducto)) || {};
        const cat =
          categorias.find((c) => String(c.idCategoria) === String(prod.idCategoria)) || {};
        const prov =
          proveedores.find((p) => String(p.idProveedor) === String(prod.idProveedor)) || {};

        return {
          key: inv.idInventario ?? `${inv.idProducto}-${idx}`,
          idInventario: inv.idInventario,
          idProducto: prod.idProducto ?? inv.idProducto,
          nombreProducto: prod.nombreProducto || 'Sin Nombre',
          idCategoria: prod.idCategoria ?? '',
          nombreCategoria: cat.nombreCategoria || 'Sin Categoría',
          idProveedor: prod.idProveedor ?? '',
          nombreProveedor: prov.nombre || prov.nombreProveedor || 'Sin Proveedor',
          cantidadBodega: Number(inv.cantidadBodega) || 0,
          cantidadMostrador: Number(inv.cantidadMostrador) || 0,
          precio: Number(prod.precio) || 0,
        };
      })
      .filter((row) => {
        const matchCat =
          !filtroCategoria || String(row.idCategoria) === String(filtroCategoria);
        const matchProv =
          !filtroProveedor || String(row.idProveedor) === String(filtroProveedor);
        const matchTexto =
          !q ||
          row.nombreProducto.toLowerCase().includes(q) ||
          String(row.idProducto ?? '').toLowerCase().includes(q);

        return matchCat && matchProv && matchTexto;
      });
  }, [inventarios, productos, categorias, proveedores, filtroCategoria, filtroProveedor, busqueda]);

  const limpiarFiltros = () => {
    setFiltroCategoria('');
    setFiltroProveedor('');
    setBusqueda('');
  };

  const abrirCrear = () => {
    setForm(FORM_INICIAL);
    setModalOpen(true);
  };

  const prepararEdicion = async (idInventario, idProducto) => {
    setFeedback({ type: '', message: '' });
    try {
      const [resProd, resInv] = await Promise.all([
        axiosClient.get(`/productos/${idProducto}`),
        axiosClient.get(`/inventarios/${idInventario}`),
      ]);

      const prod = resProd.data || {};
      const inv = resInv.data || {};

      setForm({
        idInventario: String(idInventario),
        idProducto: String(idProducto),
        nombreProducto: prod.nombreProducto ?? '',
        precio: prod.precio ?? '',
        stockMinimo: prod.stockMinimo ?? 5,
        cantidadBodega: inv.cantidadBodega ?? 0,
        cantidadMostrador: inv.cantidadMostrador ?? 0,
        idCategoria: prod.idCategoria ?? '',
        idProveedor: prod.idProveedor ?? '',
      });
      setModalOpen(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: 'No se pudieron cargar los datos para editar el producto e inventario.',
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    const productoPayload = {
      nombreProducto: form.nombreProducto.trim(),
      precio: parseFloat(form.precio) || 0,
      stockMinimo: parseInt(form.stockMinimo, 10) || 0,
      idCategoria: form.idCategoria ? parseInt(form.idCategoria, 10) : null,
      idProveedor: form.idProveedor ? parseInt(form.idProveedor, 10) : null,
    };

    try {
      if (esEdicion) {
        const inventarioPayload = {
          cantidadBodega: parseInt(form.cantidadBodega, 10) || 0,
          cantidadMostrador: parseInt(form.cantidadMostrador, 10) || 0,
          idProducto: parseInt(form.idProducto, 10),
        };

        await Promise.all([
          axiosClient.put(`/productos/${form.idProducto}`, productoPayload),
          axiosClient.put(`/inventarios/${form.idInventario}`, inventarioPayload),
        ]);

        setModalOpen(false);
        setForm(FORM_INICIAL);
        await cargarInventario();
        setFeedback({ type: 'success', message: '¡Producto e inventario actualizados con éxito!' });
      } else {
        const resProd = await axiosClient.post('/productos', productoPayload);
        const productoCreado = resProd.data;

        const inventarioPayload = {
          cantidadBodega: parseInt(form.cantidadBodega, 10) || 0,
          cantidadMostrador: parseInt(form.cantidadMostrador, 10) || 0,
          idProducto: productoCreado.idProducto,
        };

        await axiosClient.post('/inventarios', inventarioPayload);

        setModalOpen(false);
        setForm(FORM_INICIAL);
        await cargarInventario();
        setFeedback({ type: 'success', message: '¡Producto e inventario creados con éxito!' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          'No se pudo guardar el producto o su stock inicial. Revisa los datos.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventario
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Existencias en bodega y mostrador vinculadas al catálogo.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargarInventario}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={abrirCrear}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar producto</span>
          </button>
        </div>
      </div>

      {/* Mensajes */}
      {feedback.message && (
        <div
          className={`p-4 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o ID de producto..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>

        <select
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.idCategoria} value={c.idCategoria}>
              {c.nombreCategoria}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={filtroProveedor}
            onChange={(e) => setFiltroProveedor(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          >
            <option value="">Todos los proveedores</option>
            {proveedores.map((p) => (
              <option key={p.idProveedor} value={p.idProveedor}>
                {p.nombre ?? p.nombreProveedor}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={limpiarFiltros}
            title="Limpiar filtros"
            className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Producto</th>
                <th className="px-4 py-3 font-semibold">Categoría</th>
                <th className="px-4 py-3 font-semibold">Proveedor</th>
                <th className="px-4 py-3 font-semibold">Bodega</th>
                <th className="px-4 py-3 font-semibold">Mostrador</th>
                <th className="px-4 py-3 font-semibold">Precio</th>
                <th className="px-4 py-3 font-semibold text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                    Cargando inventario...
                  </td>
                </tr>
              ) : filasCombinadas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                    <div className="inline-flex flex-col items-center gap-2">
                      <Warehouse className="w-6 h-6 text-slate-300" />
                      <span>No se encontraron registros</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filasCombinadas.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 text-slate-500 tabular-nums">
                      {row.idProducto ?? 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {row.nombreProducto}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                        {row.nombreCategoria}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {row.nombreProveedor}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums font-medium text-slate-800">
                      {row.cantidadBodega}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums font-medium text-slate-800">
                      {row.cantidadMostrador}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums font-medium text-slate-900">
                      $ {row.precio.toLocaleString('es-CO')}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => prepararEdicion(row.idInventario, row.idProducto)}
                        className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Editar producto e inventario"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {esEdicion ? 'Editar Producto e Inventario' : 'Registrar Nuevo Producto'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nombre del producto
                </label>
                <input
                  type="text"
                  required
                  value={form.nombreProducto}
                  onChange={(e) => setForm({ ...form, nombreProducto: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Precio (COP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={form.precio}
                    onChange={(e) => setForm({ ...form, precio: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stock mínimo
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stockMinimo}
                    onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stock Bodega
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.cantidadBodega}
                    onChange={(e) => setForm({ ...form, cantidadBodega: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stock Mostrador
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.cantidadMostrador}
                    onChange={(e) => setForm({ ...form, cantidadMostrador: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Categoría
                  </label>
                  <select
                    required
                    value={form.idCategoria}
                    onChange={(e) => setForm({ ...form, idCategoria: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="">Seleccione una categoría...</option>
                    {categorias.map((c) => (
                      <option key={c.idCategoria} value={c.idCategoria}>
                        {c.nombreCategoria}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Proveedor
                  </label>
                  <select
                    required
                    value={form.idProveedor}
                    onChange={(e) => setForm({ ...form, idProveedor: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="">Seleccione un proveedor...</option>
                    {proveedores.map((p) => (
                      <option key={p.idProveedor} value={p.idProveedor}>
                        {p.nombre ?? p.nombreProveedor}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? 'Guardando...'
                    : esEdicion
                      ? 'Actualizar Cambios'
                      : 'Guardar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}