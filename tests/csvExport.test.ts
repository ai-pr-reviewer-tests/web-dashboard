import { describe, it, expect } from 'vitest';
import { generateCsv, CsvColumn, CsvExportOptions } from '../src/utils/csvExport';

interface TestRow {
  name: string;
  amount: number;
  currency: string;
  active: boolean;
  notes: string | null;
}

const testColumns: CsvColumn<TestRow>[] = [
  { header: 'Name', accessor: (r) => r.name },
  { header: 'Amount', accessor: (r) => r.amount },
  { header: 'Currency', accessor: (r) => r.currency },
  { header: 'Active', accessor: (r) => r.active },
  { header: 'Notes', accessor: (r) => r.notes },
];

const defaultOptions: CsvExportOptions = {
  filename: 'test',
};

describe('generateCsv', () => {
  it('should generate correct headers', () => {
    const csv = generateCsv([], testColumns, defaultOptions);
    expect(csv).toBe('Name,Amount,Currency,Active,Notes');
  });

  it('should include data rows', () => {
    const data: TestRow[] = [
      { name: 'Payment A', amount: 100, currency: 'USD', active: true, notes: null },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('Payment A,100,USD,Yes,');
  });

  it('should escape values with commas', () => {
    const data: TestRow[] = [
      { name: 'Doe, John', amount: 50, currency: 'EUR', active: false, notes: 'test' },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines[1]).toContain('"Doe, John"');
  });

  it('should escape values with double quotes', () => {
    const data: TestRow[] = [
      { name: 'The "Big" Corp', amount: 200, currency: 'GBP', active: true, notes: null },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines[1]).toContain('"The ""Big"" Corp"');
  });

  it('should escape values with newlines', () => {
    const data: TestRow[] = [
      { name: 'Line1\nLine2', amount: 75, currency: 'USD', active: true, notes: null },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    // The value should be wrapped in quotes
    expect(csv).toContain('"Line1\nLine2"');
  });

  it('should handle null values', () => {
    const data: TestRow[] = [
      { name: 'Test', amount: 0, currency: 'USD', active: false, notes: null },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines[1]).toMatch(/,$/);
  });

  it('should use custom delimiter', () => {
    const data: TestRow[] = [
      { name: 'Test', amount: 100, currency: 'USD', active: true, notes: 'note' },
    ];
    const csv = generateCsv(data, testColumns, { ...defaultOptions, delimiter: ';' });
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Name;Amount;Currency;Active;Notes');
    expect(lines[1]).toBe('Test;100;USD;Yes;note');
  });

  it('should include BOM when requested', () => {
    const csv = generateCsv([], testColumns, { ...defaultOptions, includeBom: true });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  it('should apply custom formatters', () => {
    const columns: CsvColumn<TestRow>[] = [
      {
        header: 'Amount',
        accessor: (r) => r.amount,
        format: (val) => `$${Number(val).toFixed(2)}`,
      },
    ];
    const data: TestRow[] = [
      { name: 'Test', amount: 1234.5, currency: 'USD', active: true, notes: null },
    ];
    const csv = generateCsv(data, columns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines[1]).toBe('$1234.50');
  });

  it('should handle empty data', () => {
    const csv = generateCsv([], testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(1);
  });

  it('should handle multiple rows', () => {
    const data: TestRow[] = [
      { name: 'A', amount: 1, currency: 'USD', active: true, notes: null },
      { name: 'B', amount: 2, currency: 'EUR', active: false, notes: 'x' },
      { name: 'C', amount: 3, currency: 'GBP', active: true, notes: 'y' },
    ];
    const csv = generateCsv(data, testColumns, defaultOptions);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(4); // 1 header + 3 data rows
  });
});
