function formatInr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const SIDE_LABEL = {
  bride: 'Bride',
  groom: 'Groom',
  both: 'Both',
  neutral: '—',
};

export default function TransactionTable({ transactions }) {
  if (!transactions?.length) {
    return <p className="muted-block">No gifts recorded yet.</p>;
  }

  return (
    <div className="tx-table-wrap">
      <table className="tx-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Amount</th>
            <th>Side</th>
            <th>Message</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>
                <strong>{t.guestName}</strong>
              </td>
              <td>{formatInr(t.amount)}</td>
              <td>
                <span className="badge">{SIDE_LABEL[t.guestSide] || t.guestSide}</span>
              </td>
              <td className="tx-table-msg">{t.guestMessage || '—'}</td>
              <td className="tx-table-time">{formatTime(t.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
