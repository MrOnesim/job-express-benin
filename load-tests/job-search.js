/**
 * Job Express Bénin - k6 Load Test: Job Search
 * Tests job search endpoint under load
 */

import http from 'k6/http'
import { check, sleep } from 'k6'
import { Rate, Trend, Counter } from 'k6/metrics'

// Custom metrics
const searchSuccessRate = new Rate('search_success_rate')
const searchDuration = new Trend('search_duration')
const searchErrors = new Counter('search_errors')
const searchResultsCount = new Trend('search_results_count')

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 VUs
    { duration: '1m', target: 50 },   // Ramp up to 50 VUs
    { duration: '2m', target: 100 },  // Ramp up to 100 VUs
    { duration: '3m', target: 100 },  // Stay at 100 VUs
    { duration: '1m', target: 50 },   // Ramp down to 50 VUs
    { duration: '30s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    http_req_failed: ['rate<0.05'],
    search_success_rate: ['rate>0.95'],
    search_duration: ['p(95)<1500'],
  },
}

// Base URL from environment or default
const BASE_URL = __ENV.API_URL || 'http://localhost:4000'
const API_VERSION = 'v1'

// Test data
const categories = [
  'DEVELOPMENT',
  'DESIGN',
  'MARKETING',
  'WRITING',
  'TRANSLATION',
  'DATA_ENTRY',
  'ADMIN_SUPPORT',
  'CUSTOMER_SERVICE',
  'SALES',
  'FINANCE',
]

const cities = [
  'Cotonou',
  'Porto-Novo',
  'Parakou',
  'Abomey-Calavi',
  'Djougou',
  'Bohicon',
  'Kandi',
  'Natitingou',
  'Lokossa',
  'Ouidah',
]

const searchTerms = [
  'developer',
  'designer',
  'manager',
  'assistant',
  'analyst',
  'engineer',
  'specialist',
  'consultant',
  'writer',
  'translator',
]

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)]
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function buildSearchParams() {
  const params = {
    page: 1,
    limit: 20,
  }

  // Randomly add filters
  if (Math.random() < 0.3) {
    params.category = getRandomElement(categories)
  }
  if (Math.random() < 0.3) {
    params.city = getRandomElement(cities)
  }
  if (Math.random() < 0.2) {
    params.search = getRandomElement(searchTerms)
  }
  if (Math.random() < 0.2) {
    params.minBudget = getRandomInt(10000, 50000)
  }
  if (Math.random() < 0.2) {
    params.maxBudget = getRandomInt(50000, 200000)
  }
  if (Math.random() < 0.1) {
    params.isUrgent = true
  }
  if (Math.random() < 0.1) {
    params.sortBy = getRandomElement(['createdAt', 'budget', 'urgent'])
    params.sortOrder = getRandomElement(['asc', 'desc'])
  }

  return params
}

export default function () {
  const params = buildSearchParams()
  const queryString = new URLSearchParams(params).toString()
  const url = `${BASE_URL}/api/${API_VERSION}/jobs?${queryString}`

  const startTime = new Date()

  const response = http.get(url, {
    headers: {
      'Accept': 'application/json',
      'User-Agent': 'k6-load-test/1.0',
    },
    timeout: '10s',
  })

  const duration = new Date() - startTime
  searchDuration.add(duration)

  const success = check(response, {
    'status is 200': (r) => r.status === 200,
    'has success field': (r) => {
      try {
        const body = JSON.parse(r.body)
        return body.success === true
      } catch {
        return false
      }
    },
    'has data array': (r) => {
      try {
        const body = JSON.parse(r.body)
        return Array.isArray(body.data)
      } catch {
        return false
      }
    },
    'has meta object': (r) => {
      try {
        const body = JSON.parse(r.body)
        return body.meta && typeof body.meta === 'object'
      } catch {
        return false
      }
    },
    'response time < 2000ms': () => duration < 2000,
  })

  searchSuccessRate.add(success)

  if (!success) {
    searchErrors.add(1)
    console.error(`Search failed: ${response.status} - ${response.body}`)
  } else {
    try {
      const body = JSON.parse(response.body)
      searchResultsCount.add(body.data.length)
    } catch {
      // Ignore parse errors
    }
  }

  // Think time between requests
  sleep(getRandomInt(1, 3))
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'summary.json': JSON.stringify(data),
    'summary.html': htmlReport(data),
  }
}

function textSummary(data, options = {}) {
  const { indent = '', enableColors = false } = options
  const color = enableColors ? (str) => `\x1b[32m${str}\x1b[0m` : (str) => str
  const red = enableColors ? (str) => `\x1b[31m${str}\x1b[0m` : (str) => str

  let output = '\n'
  output += `${indent}=== Job Search Load Test Summary ===\n\n`

  // HTTP metrics
  if (data.metrics.http_req_duration) {
    const d = data.metrics.http_req_duration
    output += `${indent}HTTP Request Duration:\n`
    output += `${indent}  avg: ${color(d.values.avg.toFixed(2))}ms\n`
    output += `${indent}  min: ${color(d.values.min.toFixed(2))}ms\n`
    output += `${indent}  med: ${color(d.values.med.toFixed(2))}ms\n`
    output += `${indent}  max: ${color(d.values.max.toFixed(2))}ms\n`
    output += `${indent}  p(90): ${color(d.values['p(90)'].toFixed(2))}ms\n`
    output += `${indent}  p(95): ${color(d.values['p(95)'].toFixed(2))}ms\n`
    output += `${indent}  p(99): ${color(d.values['p(99)'].toFixed(2))}ms\n\n`
  }

  // Success rate
  if (data.metrics.search_success_rate) {
    const rate = data.metrics.search_success_rate.values.rate * 100
    output += `${indent}Search Success Rate: ${rate >= 95 ? color(rate.toFixed(2)) : red(rate.toFixed(2))}%\n\n`
  }

  // Custom metrics
  if (data.metrics.search_duration) {
    const d = data.metrics.search_duration
    output += `${indent}Search Duration (custom):\n`
    output += `${indent}  avg: ${color(d.values.avg.toFixed(2))}ms\n`
    output += `${indent}  p(95): ${color(d.values['p(95)'].toFixed(2))}ms\n\n`
  }

  if (data.metrics.search_results_count) {
    const d = data.metrics.search_results_count
    output += `${indent}Results per Search:\n`
    output += `${indent}  avg: ${color(d.values.avg.toFixed(2))}\n`
    output += `${indent}  max: ${color(d.values.max.toFixed(2))}\n\n`
  }

  // Errors
  if (data.metrics.search_errors) {
    output += `${indent}Search Errors: ${red(data.metrics.search_errors.values.count.toString())}\n\n`
  }

  // Request rate
  if (data.metrics.http_reqs) {
    output += `${indent}Total Requests: ${color(data.metrics.http_reqs.values.count.toString())}\n`
    output += `${indent}Request Rate: ${color(data.metrics.http_reqs.values.rate.toFixed(2))} req/s\n`
  }

  return output
}

function htmlReport(data) {
  // Simple HTML report
  return `
<!DOCTYPE html>
<html>
<head>
  <title>Job Search Load Test Report</title>
  <style>
    body { font-family: monospace; margin: 20px; background: #1e1e1e; color: #d4d4d4; }
    .pass { color: #4ec9b0; }
    .fail { color: #f44747; }
    .warn { color: #dcdcaa; }
    h1 { color: #9cdcfe; }
    h2 { color: #4ec9b0; }
    pre { background: #2d2d2d; padding: 10px; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Job Search Load Test Report</h1>
  <p>Generated: ${new Date().toISOString()}</p>
  <pre>${JSON.stringify(data, null, 2)}</pre>
</body>
</html>
`
}