/**
 * CSV export utility for generating and downloading CSV files from
 * structured data. Handles proper escaping of values containing
 * commas, quotes, and newlines.
 */

export interface CsvColumn<T> {
  /** Column header text */
  header: string;
  /** Function to extract the cell value from a row */
  accessor: (row: T) => string | number | boolean | null | undefined;
  /** Optional formatter for display */
  format?: (value: ReturnType<CsvColumn<T>['accessor']>) => string;
}

export interface CsvExportOptions {
  /** Filename without extension */
  filename: string;
  /** Whether to include BOM for Excel compatibility */
  includeBom?: boolean;
  /** Column delimiter (defaults to comma) */
  delimiter?: string;
}

/**
 * Escape a CSV cell value according to RFC 4180.
 *
 * Values containing the delimiter, double quotes, or newlines are
 * wrapped in double quotes. Any existing double quotes within the
 * value are doubled.
 */
function escapeCsvCell(value: string, delimiter: string): string {
  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Convert a value to its string representation for CSV output.
 */
function formatCellValue(
  value: string | number | boolean | null | undefined,
  formatter?: (val: typeof value) => string
): string {
  if (formatter) {
    return formatter(value);
  }

  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  return String(value);
}

/**
 * Generate CSV content from an array of data rows and column definitions.
 *
 * @param data - Array of row objects
 * @param columns - Column definitions specifying headers and accessors
 * @param options - Export options (delimiter, BOM, etc.)
 * @returns CSV content as a string
 */
export function generateCsv<T>(
  data: T[],
  columns: CsvColumn<T>[],
  options: CsvExportOptions
): string {
  const delimiter = options.delimiter || ',';
  const lines: string[] = [];

  // Header row
  const headers = columns.map((col) => escapeCsvCell(col.header, delimiter));
  lines.push(headers.join(delimiter));

  // Data rows
  for (const row of data) {
    const cells = columns.map((col) => {
      const rawValue = col.accessor(row);
      const displayValue = formatCellValue(rawValue, col.format);
      return escapeCsvCell(displayValue, delimiter);
    });
    lines.push(cells.join(delimiter));
  }

  let content = lines.join('\n');

  if (options.includeBom) {
    content = '\uFEFF' + content;
  }

  return content;
}

/**
 * Trigger a browser download of the given CSV content.
 *
 * Creates a temporary blob URL, triggers a download via a hidden
 * anchor element, and cleans up afterward.
 */
export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Generate and download a CSV file in one step.
 */
export function exportToCsv<T>(
  data: T[],
  columns: CsvColumn<T>[],
  options: CsvExportOptions
): void {
  const content = generateCsv(data, columns, options);
  downloadCsv(content, options.filename);
}
