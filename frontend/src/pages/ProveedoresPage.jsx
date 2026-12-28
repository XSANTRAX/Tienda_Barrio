import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Truck,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const FORM_INICIAL = {
  nit: '',
  contacto: '',
  telefono: '',
  email: '',
};

export default function ProveedoresPage() {
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [busqueda, setBusqueda] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);

  const cargarProveedores = async () => {
    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const { data } = await axiosClient.get('/proveedores');
      setProveedores(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error cargando proveedores:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.status === 404
            ? 'No se encontró /api/proveedores en el backend.'
            : 'No se pudieron cargar los proveedores.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProveedores();
  }, []);

  const proveedoresFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return proveedores;

    return proveedores.filter((prov) => {
      const nombre = (prov.nombre || '').toLowerCase();
      const contacto = (prov.contacto || '').toLowerCase();
      const email = (prov.email || '').toLowerCase();
      const id = String(prov.idProveedor ?? prov.id ?? '').toLowerCase();
      return (
        nombre.includes(q) ||
        contacto.includes(q) ||
        email.includes(q) ||
        id.includes(q)
      );
    });
  }, [proveedores, busqueda]);

  const abrirCrear = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setModalOpen(true);
  };

  const abrirEditar = (prov) => {
    const id = prov.idProveedor ?? prov.id;
    setEditandoId(id);
    setForm({
      nit: prov.nombre || '',
      contacto: prov.contacto || '',
      telefono: prov.telefono || '',
      email: prov.email || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    // Mapeo exacto al contrato que ya usaba tu backend
    const payload = {
      nombre: form.nit.trim(),
      contacto: form.contacto.trim(),
      telefono: form.telefono.trim(),
      email: form.email.trim(),
    };

    try {
      if (editandoId !== null && editandoId !== undefined) {
        await axiosClient.put(`/proveedores/${editandoId}`, payload);
        setFeedback({ type: 'success', message: '¡Proveedor actualizado con éxito!' });
      } else {
        await axiosClient.post('/proveedores', payload);
        setFeedback({ type: 'success', message: '¡Proveedor guardado exitosamente!' });
      }
      setModalOpen(false);
      setForm(FORM_INICIAL);
      await cargarProveedores();
    } catch (error) {
      console.error('Error al guardar proveedor:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'No se pudo guardar el proveedor. Revisa los datos.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async (prov) => {
    const id = prov.idProveedor ?? prov.id;
    const label = prov.contacto || prov.nombre || 'este proveedor';
    if (!window.confirm(`¿Eliminar "${label}"?`)) return;

    try {
      await axiosClient.delete(`/proveedores/${id}`);
      setFeedback({ type: 'success', message: 'Proveedor eliminado.' });
      await cargarProveedores();
    } catch (error) {
      console.error('Error al eliminar proveedor:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'No se pudo eliminar el proveedor (puede tener productos asociados).',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Proveedores
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            NIT/razón social, contacto, teléfono y correo.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargarProveedores}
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
            <span>Nuevo proveedor</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por ID, NIT/nombre, contacto o correo..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
        />
      </div>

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

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">ID</th>
                <th className="px-6 py-3 font-semibold">NIT / Nombre</th>
                <th className="px-6 py-3 font-semibold">Contacto</th>
                <th className="px-6 py-3 font-semibold">Teléfono</th>
                <th className="px-6 py-3 font-semibold">Email</th>
                <th className="px-6 py-3 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    Cargando proveedores...
                  </td>
                </tr>
              ) : proveedoresFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    <div className="inline-flex flex-col items-center gap-2">
                      <Truck className="w-6 h-6 text-slate-300" />
                      <span>No se encontraron proveedores</span>
                    </div>
                  </td>
                </tr>
              ) : (
                proveedoresFiltrados.map((prov, index) => {
                  const id = prov.idProveedor ?? prov.id ?? index;
                  return (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-semibold text-slate-800 tabular-nums">
                        {prov.idProveedor ?? prov.id ?? 'Sin ID'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-900">
                        {prov.nombre || 'Sin Nombre'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {prov.contacto || 'N/A'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                        {prov.telefono || 'N/A'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {prov.email || 'N/A'}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEditar(prov)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Editar proveedor"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(prov)}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Eliminar proveedor"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editandoId !== null ? 'Editar proveedor' : 'Nuevo proveedor'}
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
                  NIT / Nombre comercial
                </label>
                <input
                  type="text"
                  required
                  value={form.nit}
                  onChange={(e) => setForm({ ...form, nit: e.target.value })}
                  placeholder="Ej. 900123456-7 o Distribuidora Andina"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nombre de contacto
                </label>
                <input
                  type="text"
                  required
                  value={form.contacto}
                  onChange={(e) => setForm({ ...form, contacto: e.target.value })}
                  placeholder="Ej. Juan Pérez"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                  placeholder="Ej. 3001234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Ej. ventas@proveedor.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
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
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}