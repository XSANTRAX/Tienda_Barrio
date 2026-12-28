import { useState } from 'react';
import {
  Download,
  Boxes,
  Tags,
  Truck,
  ArrowLeftRight,
  Loader2,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const REPORTES = [
  {
    key: 'inventario',
    titulo: 'Inventario General Combinado',
    badge: 'Principal',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    descripcion:
      'Exporta la tabla completa con código, productos, categorías, proveedores, precios unitarios y existencias en bodega y mostrador.',
    endpoint: '/excel/inventario-completo',
    archivoBase: 'inventario_general',
    botonTexto: 'Descargar Inventario (.xlsx)',
    btnClass:
      'bg-blue-400 hover:bg-blue-500 text-slate-950 dark:bg-blue-600 dark:hover:bg-blue-500 dark:text-white',
    icon: Boxes,
    iconWrap:
      'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  },
  {
    key: 'categorias',
    titulo: 'Listado de Categorías',
    badge: 'Catálogo',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    descripcion:
      'Obtén un reporte detallado con los identificadores, nombres y descripciones de todas las categorías registradas en la tienda.',
    endpoint: '/excel/categorias',
    archivoBase: 'categorias',
    botonTexto: 'Descargar Categorías (.xlsx)',
    btnClass:
      'bg-emerald-400 hover:bg-emerald-500 text-slate-950 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:text-white',
    icon: Tags,
    iconWrap:
      'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  {
    key: 'proveedores',
    titulo: 'Directorio de Proveedores',
    badge: 'Contactos',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    descripcion:
      'Descarga la lista de proveedores activos incluyendo sus datos de contacto, teléfono y correo electrónico.',
    endpoint: '/excel/proveedores',
    archivoBase: 'proveedores',
    botonTexto: 'Descargar Proveedores (.xlsx)',
    btnClass:
      'bg-amber-400 hover:bg-amber-500 text-slate-950 dark:bg-amber-600 dark:hover:bg-amber-500 dark:text-white',
    icon: Truck,
    iconWrap:
      'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  {
    key: 'movimientos',
    titulo: 'Historial de Movimientos',
    badge: 'Auditoría',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    descripcion:
      'Revisa el registro histórico de entradas, salidas, cantidades, motivos y fechas de los movimientos de mercancía realizados.',
    endpoint: '/excel/movimientos',
    archivoBase: 'movimientos',
    botonTexto: 'Descargar Movimientos (.xlsx)',
    btnClass:
      'bg-indigo-400 hover:bg-indigo-500 text-slate-950 dark:bg-indigo-600 dark:hover:bg-indigo-500 dark:text-white',
    icon: ArrowLeftRight,
    iconWrap:
      'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  },
];

function obtenerNombreArchivo(headers, fallbackBase) {
  const disposition = headers?.['content-disposition'] || '';
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  if (match?.[1]) return decodeURIComponent(match[1]);

  const hoy = new Date().toISOString().slice(0, 10);
  return `${fallbackBase}_${hoy}.xlsx`;
}

export default function ReportesPage() {
  const [descargando, setDescargando] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleDescargar = async (reporte) => {
    setDescargando(reporte.key);
    setFeedback({ type: '', message: '' });

    try {
      const response = await axiosClient.get(reporte.endpoint, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], {
        type:
          response.headers['content-type'] ||
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = obtenerNombreArchivo(response.headers, reporte.archivoBase);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setFeedback({
        type: 'success',
        message: `Se descargó "${reporte.titulo}".`,
      });
    } catch (error) {
      console.error(`Error descargando ${reporte.key}:`, error);
      setFeedback({
        type: 'error',
        message:
          error.response?.status === 404
            ? `No se encontró el endpoint ${reporte.endpoint} en el backend.`
            : `No se pudo descargar "${reporte.titulo}". Revisa tu sesión o el servidor.`,
      });
    } finally {
      setDescargando('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Centro de Reportes y Exportación
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          Descarga los registros actualizados del sistema en formato Excel (.xlsx) con un solo clic.
        </p>
      </div>

      {feedback.message && (
        <div
          className={`p-4 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-800 dark:text-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {REPORTES.map((rep) => {
          const Icon = rep.icon;
          const isLoading = descargando === rep.key;

          return (
            <div
              key={rep.key}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${rep.iconWrap}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {rep.titulo}
                    </h2>
                    <span
                      className={`inline-flex mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${rep.badgeClass}`}
                    >
                      {rep.badge}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {rep.descripcion}
                </p>
              </div>

              <button
                type="button"
                disabled={Boolean(descargando)}
                onClick={() => handleDescargar(rep)}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer ${rep.btnClass}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generando Excel...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>{rep.botonTexto}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}