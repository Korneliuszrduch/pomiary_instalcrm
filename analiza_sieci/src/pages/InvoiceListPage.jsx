import { useEffect, useState } from 'react';
import { fetchInvoicesList } from '../api/invoices';
import InvoiceList from "../components/InvoiceList";
 /* npm run dev
 /* npm run build */



export default function InvoiceListPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoicesList()
      .then(data => {
        setItems(data.items || []);
      })
      .catch(err => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Ładowanie…</p>;
  if (error) return <p style={{ color: 'red' }}>Błąd: {error}</p>;

  return (
    <div style={{ padding: 24 }}>
      <h1>Faktury</h1>
      <InvoiceList items={items} />
    </div>
  );
}
