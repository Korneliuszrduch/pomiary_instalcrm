import { getJSON } from './http';

export function fetchInvoicesList() {
  return getJSON('/php/api/invoices.php');
}
