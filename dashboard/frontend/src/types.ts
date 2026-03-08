export interface Test {
  name: string
  value: string
  unit: string
  reference_range: string
  section: string
  subsection: string
  status: string
  // joined from page
  report_date: string
  source_file: string
}

export interface Page {
  source_file: string
  report_date: string
  lab_name: string
  patient_name: string
  specimen_type: string
  tests: Omit<Test, 'report_date' | 'source_file'>[]
}

export interface YearData {
  year: string
  total_pages: number
  total_tests: number
  pages: Page[]
}

export type AllData = Record<string, YearData>

export type StatusKey = 'normal' | 'high' | 'low' | 'qualitative' | 'na'

export type ViewKey = 'overview' | 'trends' | 'tests' | 'analysis' | 'ingest'
