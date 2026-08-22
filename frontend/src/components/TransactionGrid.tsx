import React, { useEffect, useState } from 'react';

type SortColumn = 'date' | 'description' | 'amount' | 'category';
type SortOrder = 'asc' | 'desc';

interface GridTransaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
  tags: string[];
}

interface GridResponse {
  items: GridTransaction[];
  total: number;
}

const PAGE_SIZE = 10;
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const TransactionGrid: React.FC = () => {
  const [transactions, setTransactions] = useState<GridTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortColumn>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchGrid = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams({
          page: String(page),
          size: String(PAGE_SIZE),
          sort_by: sortBy,
          sort_order: sortOrder,
        });
        const response = await fetch(`${BACKEND_URL}/api/v1/transactions/grid?${params}`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data: GridResponse = await response.json();
        setTransactions(data.items);
        setTotal(data.total);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchGrid();
  }, [page, sortBy, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleSort = (column: SortColumn) => {
    setPage(1);
    if (column === sortBy) {
      setSortOrder(currentOrder => (currentOrder === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const getAriaSort = (column: SortColumn) => {
    if (column !== sortBy) return 'none';
    return sortOrder === 'asc' ? 'ascending' : 'descending';
  };

  const renderSortableHeader = (label: string, column: SortColumn) => (
    <button
      type="button"
      onClick={() => handleSort(column)}
      className="font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
    >
      {label}
      {column === sortBy && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
    </button>
  );

  if (loading) {
    return <div className="text-gray-700">Loading transactions...</div>;
  }

  if (error) {
    return <div className="text-red-500">Error: {error}</div>;
  }

  return (
    <div className="bg-white shadow overflow-hidden sm:rounded-lg mt-8">
      <div className="px-4 py-5 sm:px-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Transactions</h3>
      </div>
      <div className="border-t border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                aria-sort={getAriaSort('date')}
                className="px-6 py-3 text-center text-xs w-[15%]"
              >
                {renderSortableHeader('Date', 'date')}
              </th>
              <th
                scope="col"
                aria-sort={getAriaSort('description')}
                className="px-6 py-3 text-left text-xs w-[30%]"
              >
                {renderSortableHeader('Description', 'description')}
              </th>
              <th
                scope="col"
                aria-sort={getAriaSort('amount')}
                className="px-6 py-3 text-center text-xs w-[15%]"
              >
                {renderSortableHeader('Amount', 'amount')}
              </th>
              <th
                scope="col"
                aria-sort={getAriaSort('category')}
                className="px-6 py-3 text-center text-xs w-[20%]"
              >
                {renderSortableHeader('Category', 'category')}
              </th>
              <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">
                Tags
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {transactions.map((transaction, index) => (
              <tr key={transaction.id} className={`${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  {new Date(transaction.date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium text-gray-900">
                  {transaction.description}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                  ${transaction.amount.toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  {transaction.category}
                </td>
                <td className="px-6 py-4 text-center text-sm text-gray-500">
                  {transaction.tags.length > 0 ? (
                    <div className="flex flex-wrap justify-center gap-1">
                      {transaction.tags.map(tag => (
                        <span
                          key={tag}
                          className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                  No transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 sm:px-6 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Page {page} of {totalPages} ({total} transactions)
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage(currentPage => Math.max(currentPage - 1, 1))}
              disabled={page === 1}
              className={`px-3 py-1 rounded text-sm font-medium ${
                page === 1
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage(currentPage => Math.min(currentPage + 1, totalPages))}
              disabled={page === totalPages}
              className={`px-3 py-1 rounded text-sm font-medium ${
                page === totalPages
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(TransactionGrid);
