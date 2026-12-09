"use client";

export default function Error({ reset }) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-2xl">Algo salió mal</h1>
      <p className="mt-2 text-stone-600">Probá de nuevo en unos segundos.</p>
      <button onClick={reset} className="btn-primary mt-6">Reintentar</button>
    </div>
  );
}
