import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Tags,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const FORM_INICIAL = {
  nombreCategoria: '',
  descripcion: '',
};

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [busqueda, setBusqueda] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);

  const cargarCategorias = async () => {
    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      const { data } = await axiosClient.get('/categorias');
      setCategorias(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error cargando categorías:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.status === 404
            ? 'No se encontró /api/categorias en el backend.'
            : 'No se pudieron cargar las categorías.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  const categoriasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return categorias;

    return categorias.filter((cat) => {
      const nombre = (cat.nombreCategoria || '').toLowerCase();
      const desc = (cat.descripcion || '').toLowerCase();
      const id = String(cat.idCategoria ?? cat.id ?? '').toLowerCase();
      return nombre.includes(q) || desc.includes(q) || id.includes(q);
    });
  }, [categorias, busqueda]);

  const abrirCrear = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setModalOpen(true);
  };

  const abrirEditar = (cat) => {
    const id = cat.idCategoria ?? cat.id;
    setEditandoId(id);
    setForm({
      nombreCategoria: cat.nombreCategoria || '',
      descripcion: cat.descripcion || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    const payload = {
      nombreCategoria: form.nombreCategoria.trim(),
      descripcion: form.descripcion.trim(),
    };

    try {
      if (editandoId !== null && editandoId !== undefined) {
        await axiosClient.put(`/categorias/${editandoId}`, payload);
        setFeedback({ type: 'success', message: 'Categoría actualizada con éxito.' });
      } else {
        await axiosClient.post('/categorias', payload);
        setFeedback({ type: 'success', message: 'Categoría guardada con éxito.' });
      }
      setModalOpen(false);
      setForm(FORM_INICIAL);
      await cargarCategorias();
    } catch (error) {
      console.error('Error al guardar categoría:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'No se pudo guardar la categoría. Revisa los datos.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async (cat) => {
    const id = cat.idCategoria ?? cat.id;
    const nombre = cat.nombreCategoria || 'esta categoría';
    if (!window.confirm(`¿Eliminar "${nombre}"?`)) return;

    try {
      await axiosClient.delete(`/categorias/${id}`);
      setFeedback({ type: 'success', message: 'Categoría eliminada.' });
      await cargarCategorias();
    } catch (error) {
      console.error('Error al eliminar categoría:', error);
      setFeedback({
        type: 'error',
        message:
          error.response?.data?.message ||
          'No se pudo eliminar la categoría (puede tener productos asociados).',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Categorías
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Clasificación y descripción de productos.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={cargarCategorias}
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
            <span>Nueva categoría</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por ID, nombre o descripción..."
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
                <th className="px-6 py-3 font-semibold">#</th>
                <th className="px-6 py-3 font-semibold">Categoría</th>
                <th className="px-6 py-3 font-semibold">Descripción</th>
                <th className="px-6 py-3 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-400">
                    Cargando categorías...
                  </td>
                </tr>
              ) : categoriasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                    <div className="inline-flex flex-col items-center gap-2">
                      <Tags className="w-6 h-6 text-slate-300" />
                      <span>No se encontraron categorías</span>
                    </div>
                  </td>
                </tr>
              ) : (
                categoriasFiltradas.map((cat, index) => {
                  const id = cat.idCategoria ?? cat.id ?? index;
                  return (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 text-slate-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {cat.nombreCategoria || 'Sin Nombre'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {cat.descripcion || 'Sin descripción'}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEditar(cat)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Editar categoría"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(cat)}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Eliminar categoría"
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
                {editandoId !== null ? 'Editar categoría' : 'Nueva categoría'}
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
                  Nombre de la categoría
                </label>
                <input
                  type="text"
                  required
                  value={form.nombreCategoria}
                  onChange={(e) =>
                    setForm({ ...form, nombreCategoria: e.target.value })
                  }
                  placeholder="Ej. Granos, Lácteos, Bebidas"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  value={form.descripcion}
                  onChange={(e) =>
                    setForm({ ...form, descripcion: e.target.value })
                  }
                  placeholder="Descripción breve de la categoría"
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