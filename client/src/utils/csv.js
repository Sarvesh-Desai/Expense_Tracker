import toast from 'react-hot-toast';
import { formatDate } from './finance';

export function exportTransactionsCsv(transactions, filename = 'transactions.csv') {
  if (!transactions || transactions.length === 0) {
    toast.error('No transactions to export');
    return;
  }

  const headers = ['Date', 'Type', 'Category', 'Description', 'Payment Method', 'Amount', 'Notes'];
  const escapeCell = (value) => {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = transactions.map((t) => [
    formatDate(t.date),
    t.type,
    t.category,
    t.description,
    t.paymentMethod || 'N/A',
    t.amount,
    t.notes,
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success('Report exported to CSV');
}
