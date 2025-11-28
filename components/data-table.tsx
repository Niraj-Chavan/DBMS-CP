import type React from "react"
import { MoreVertical } from "lucide-react"

interface Column<T> {
  header: string
  accessor: keyof T
  render?: (value: T[keyof T], row: T) => React.ReactNode
  width?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  onRowAction?: (row: T, action: string) => void
}

export function DataTable<T extends { id: string | number }>({ columns, data, onRowAction }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            {columns.map((col) => (
              <th
                key={String(col.accessor)}
                className={`px-4 py-3 text-left font-medium text-gray-700 ${col.width || ""}`}
              >
                {col.header}
              </th>
            ))}
            {onRowAction && <th className="px-4 py-3 w-10" />}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
              {columns.map((col) => (
                <td key={String(col.accessor)} className="px-4 py-3 text-gray-700">
                  {col.render ? col.render(row[col.accessor], row) : String(row[col.accessor])}
                </td>
              ))}
              {onRowAction && (
                <td className="px-4 py-3">
                  <button className="button-icon">
                    <MoreVertical size={16} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
