/**
 * Job Express Bénin - k6 Load Test: Application Submission
 * Tests job application submission under load with authentication
 */

import http from 'k6/http'
import { check, sleep } from 'k6'
import { Rate, Trend, Counter, Gauge } from 'k6/metrics'

// Custom metrics
const submitSuccessRate = new Rate('submit_success_rate')
const submitDuration = new Trend('submit_duration')
const submitErrors = new Counter('submit_errors')
const activeUsers = new Gauge('active_users')

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 5 },   // Ramp up to 5 VUs
    { duration: '1m', target: 20 },   // Ramp up to 20 VUs
    { duration: '2m', target: 50 },   // Ramp up to 50 VUs
    { duration: '2m', target: 50 },   // Stay at 50 VUs
    { duration: '1m', target: 10 },   // Ramp down to 10 VUs
    { duration: '30s', target: 0 },   // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000', 'p(99)<8000'],
    http_req_failed: ['rate<0.1'],
    submit_success_rate: ['rate>0.9'],
    submit_duration: ['p(95)<2000'],
  },
}

// Base URL from environment
const BASE_URL = __ENV.API_URL || 'http://localhost:4000'
const API_VERSION = 'v1'

// Test user credentials (pre-created in test database)
const TEST_USERS = Array.from({ length: 100 }, (_, i) => ({
  email: `loadtest-candidate-${i + 1}@example.com`,
  password: 'LoadTestPass123!',
}))

const EMPLOYER_CREDENTIALS = {
  email: 'loadtest-employer@example.com',
  password: 'LoadTestPass123!',
}

// Store tokens per VU
const userTokens = new Map()

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)]
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function login(email, password) {
  const url = `${BASE_URL}/api/${API_VERSION}/auth/login`
  const payload = JSON.stringify({ email, password })

  const response = http.post(url, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    timeout: '10s',
  })

  if (response.status === 200) {
    try {
      const body = JSON.parse(response.body)
      if (body.success && body.data.accessToken) {
        return body.data.accessToken
      }
    } catch (e) {
      console.error(`Login parse error: ${e}`)
    }
  }
  return null
}

export function setup() {
  // Pre-login all test users to get tokens
  console.log('Setting up test users...')

  // Login employer to create jobs
  const employerToken = login(EMPLOYER_CREDENTIALS.email, EMPLOYER_CREDENTIALS.password)
  if (!employerToken) {
    throw new Error('Failed to login employer')
  }

  // Create test jobs for applications
  const jobIds = []
  for (let i = 0; i < 10; i++) {
    const jobResponse = http.post(
      `${BASE_URL}/api/${API_VERSION}/jobs`,
      JSON.stringify({
        title: `Load Test Job ${i + 1}`,
        description: 'This is a load test job description with enough characters to pass validation requirements for the job posting system.',
        category: 'DEVELOPMENT',
        budget: 50000 + (i * 10000),
        budgetType: 'FIXED',
        city: 'Cotonou',
        latitude: 6.3703,
        longitude: 2.3912,
        address: 'Cotonou, Benin',
        requiredSkills: ['JavaScript', 'Node.js', 'TypeScript'],
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${employerToken}`,
          'Accept': 'application/json',
        },
        timeout: '10s',
      }
    )

    if (jobResponse.status === 201) {
      try {
        const body = JSON.parse(jobResponse.body)
        if (body.success && body.data.id) {
          jobIds.push(body.data.id)
        }
      } catch (e) {
        console.error(`Job creation parse error: ${e}`)
      }
    }
  }

  // Publish jobs
  for (const jobId of jobIds) {
    http.post(
      `${BASE_URL}/api/${API_VERSION}/jobs/${jobId}/publish`,
      null,
      {
        headers: {
          'Authorization': `Bearer ${employerToken}`,
          'Accept': 'application/json',
        },
        timeout: '10s',
      }
    )
  }

  // Login candidates
  const candidateTokens = []
  for (const user of TEST_USERS) {
    const token = login(user.email, user.password)
    if (token) {
      candidateTokens.push(token)
    }
  }

  console.log(`Setup complete: ${jobIds.length} jobs, ${candidateTokens.length} candidate tokens`)

  return {
    employerToken,
    jobIds,
    candidateTokens,
  }
}

export default function (data) {
  activeUsers.add(1)

  // Pick a random candidate token
  const token = getRandomElement(data.candidateTokens)
  if (!token) {
    console.error('No candidate tokens available')
    return
  }

  // Pick a random job to apply to
  const jobId = getRandomElement(data.jobIds)
  if (!jobId) {
    console.error('No jobs available')
    return
  }

  // Prepare application payload
  const coverLetters = [
    'I am very interested in this position and believe my skills match the requirements perfectly.',
    'With my experience in the required technologies, I am confident I can contribute effectively to this project.',
    'I have been following your company\'s work and would love the opportunity to contribute to your team.',
    'My background in software development aligns well with this role, and I am eager to bring value.',
  ]

  const payload = JSON.stringify({
    coverLetter: getRandomElement(coverLetters),
    proposedBudget: null,
    proposedDuration: null,
  })

  const url = `${BASE_URL}/api/${API_VERSION}/applications`

  const startTime = new Date()

  const response = http.post(url, payload, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
    },
    timeout: '15s',
  })

  const duration = new Date() - startTime
  submitDuration.add(duration)

  const success = check(response, {
    'status is 201 or 409': (r) => r.status === 201 || r.status === 409, // 409 = already applied
    'has success field': (r) => {
      try {
        const body = JSON.parse(r.body)
        return body.success === true || (r.status === 409 && body.success === false)
      } catch {
        return false
      }
    },
    'response time < 3000ms': () => duration < 3000,
  })

  submitSuccessRate.add(success)

  if (!success) {
    submitErrors.add(1)
    console.error(`Submit failed: ${response.status} - ${response.body}`)
  }

  activeUsers.add(-1)

  // Think time - users don't apply instantly
  sleep(getRandomInt(5, 15))
}

export function teardown(data) {
  console.log('Load test completed')
  console.log(`Jobs created: ${data.jobIds.length}`)
  console.log(`Candidate tokens: ${data.candidateTokens.length}`)
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'summary.json': JSON.stringify(data),
  }
}

function textSummary(data, options = {}) {
  const { indent = '', enableColors = false } = options
  const color = enableColors ? (str) => `\x1b[32m${str}\x1b[0m` : (str) => str
  const red = enableColors ? (str) => `\x1b[31m${str}\x1b[0m` : (str) => str

  let output = '\n'
  output += `${indent}=== Application Submission Load Test Summary ===\n\n`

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

  if (data.metrics.submit_success_rate) {
    const rate = data.metrics.submit_success_rate.values.rate * 100
    output += `${indent}Submit Success Rate: ${rate >= 90 ? color(rate.toFixed(2)) : red(rate.toFixed(2))}%\n\n`
  }

  if (data.metrics.submit_duration) {
    const d = data.metrics.submit_duration
    output += `${indent}Submit Duration (custom):\n`
    output += `${indent}  avg: ${color(d.values.avg.toFixed(2))}ms\n`
    output += `${indent}  p(95): ${color(d.values['p(95)'].toFixed(2))}ms\n\n`
  }

  if (data.metrics.submit_errors) {
    output += `${indent}Submit Errors: ${red(data.metrics.submit_errors.values.count.toString())}\n\n`
  }

  if (data.metrics.http_reqs) {
    output += `${indent}Total Requests: ${color(data.metrics.http_reqs.values.count.toString())}\n`
    output += `${indent}Request Rate: ${color(data.metrics.http_reqs.values.rate.toFixed(2))} req/s\n`
  }

  return output
}