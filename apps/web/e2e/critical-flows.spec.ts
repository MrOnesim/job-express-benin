/**
 * Job Express Bénin - Playwright E2E Tests
 * Critical user flows: registration → job search → application → messaging
 */

import { test, expect, Page, BrowserContext } from '@playwright/test'

// Test configuration
const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000'
const API_URL = process.env.E2E_API_URL || 'http://localhost:4000'

// Test users
const EMPLOYER_USER = {
  email: `e2e-employer-${Date.now()}@test.com`,
  password: 'E2ETestPass123!',
  firstName: 'E2E',
  lastName: 'Employer',
}

const CANDIDATE_USER = {
  email: `e2e-candidate-${Date.now()}@test.com`,
  password: 'E2ETestPass123!',
  firstName: 'E2E',
  lastName: 'Candidate',
}

let employerContext: BrowserContext
let candidateContext: BrowserContext
let employerPage: Page
let candidatePage: Page
let createdJobId: string

test.describe.configure({ retries: 2 })

test.beforeAll(async ({ browser }) => {
  // Create separate browser contexts for employer and candidate
  employerContext = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 720 },
  })
  candidateContext = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 720 },
  })

  employerPage = await employerContext.newPage()
  candidatePage = await candidateContext.newPage()

  // Enable console logging for debugging
  employerPage.on('console', msg => console.log(`[EMPLOYER] ${msg.text()}`))
  candidatePage.on('console', msg => console.log(`[CANDIDATE] ${msg.text()}`))
})

test.afterAll(async () => {
  await employerContext.close()
  await candidateContext.close()
})

test.describe('Complete User Flow: Registration → Job Search → Application → Messaging', () => {
  test('Employer registers and creates job posting', async () => {
    // Navigate to registration
    await employerPage.goto('/register')
    await expect(employerPage).toHaveURL(/.*register/)

    // Fill registration form as employer
    await employerPage.fill('[data-testid="email-input"]', EMPLOYER_USER.email)
    await employerPage.fill('[data-testid="password-input"]', EMPLOYER_USER.password)
    await employerPage.fill('[data-testid="confirm-password-input"]', EMPLOYER_USER.password)
    await employerPage.fill('[data-testid="first-name-input"]', EMPLOYER_USER.firstName)
    await employerPage.fill('[data-testid="last-name-input"]', EMPLOYER_USER.lastName)
    await employerPage.selectOption('[data-testid="role-select"]', 'EMPLOYER')
    await employerPage.fill('[data-testid="phone-input"]', '+229 01 23 45 67')

    // Submit registration
    await employerPage.click('[data-testid="register-submit"]')

    // Should redirect to dashboard or verify email page
    await expect(employerPage).toHaveURL(/.*(dashboard|verify-email)/)

    // If email verification needed, simulate it
    if (employerPage.url().includes('verify-email')) {
      // In test environment, we can directly verify via API
      await verifyEmailViaApi(EMPLOYER_USER.email)
      await employerPage.reload()
    }

    // Should be on dashboard
    await expect(employerPage).toHaveURL(/.*dashboard/)

    // Navigate to create job
    await employerPage.click('[data-testid="create-job-button"]')
    await expect(employerPage).toHaveURL(/.*jobs\/create/)

    // Fill job form
    await employerPage.fill('[data-testid="job-title-input"]', 'Senior Full Stack Developer')
    await employerPage.fill('[data-testid="job-description-input"]',
      'We are looking for a senior full stack developer with 5+ years of experience in React, Node.js, and PostgreSQL. ' +
      'You will be responsible for building scalable web applications and mentoring junior developers.'
    )
    await employerPage.selectOption('[data-testid="job-category-select"]', 'DEVELOPMENT')
    await employerPage.fill('[data-testid="job-budget-input"]', '150000')
    await employerPage.selectOption('[data-testid="job-budget-type-select"]', 'FIXED')
    await employerPage.fill('[data-testid="job-city-input"]', 'Cotonou')
    await employerPage.fill('[data-testid="job-address-input"]', 'Cotonou, Benin')

    // Add required skills
    await employerPage.fill('[data-testid="job-skills-input"]', 'React')
    await employerPage.click('[data-testid="add-skill-button"]')
    await employerPage.fill('[data-testid="job-skills-input"]', 'Node.js')
    await employerPage.click('[data-testid="add-skill-button"]')
    await employerPage.fill('[data-testid="job-skills-input"]', 'TypeScript')
    await employerPage.click('[data-testid="add-skill-button"]')
    await employerPage.fill('[data-testid="job-skills-input"]', 'PostgreSQL')
    await employerPage.click('[data-testid="add-skill-button"]')

    // Save as draft first
    await employerPage.click('[data-testid="save-draft-button"]')
    await expect(employerPage.locator('[data-testid="toast-success"]')).toBeVisible()

    // Publish the job
    await employerPage.click('[data-testid="publish-job-button"]')
    await expect(employerPage.locator('[data-testid="toast-success"]')).toBeVisible()

    // Get job ID from URL or success message
    const jobUrl = employerPage.url()
    const jobIdMatch = jobUrl.match(/\/jobs\/([a-zA-Z0-9-]+)/)
    if (jobIdMatch) {
      createdJobId = jobIdMatch[1]
    }

    console.log(`Created job ID: ${createdJobId}`)
  })

  test('Candidate registers and searches for jobs', async () => {
    // Navigate to registration
    await candidatePage.goto('/register')
    await expect(candidatePage).toHaveURL(/.*register/)

    // Fill registration form as candidate
    await candidatePage.fill('[data-testid="email-input"]', CANDIDATE_USER.email)
    await candidatePage.fill('[data-testid="password-input"]', CANDIDATE_USER.password)
    await candidatePage.fill('[data-testid="confirm-password-input"]', CANDIDATE_USER.password)
    await candidatePage.fill('[data-testid="first-name-input"]', CANDIDATE_USER.firstName)
    await candidatePage.fill('[data-testid="last-name-input"]', CANDIDATE_USER.lastName)
    await candidatePage.selectOption('[data-testid="role-select"]', 'CANDIDATE')
    await candidatePage.fill('[data-testid="phone-input"]', '+229 01 98 76 54')

    // Submit registration
    await candidatePage.click('[data-testid="register-submit"]')

    // Handle email verification if needed
    if (candidatePage.url().includes('verify-email')) {
      await verifyEmailViaApi(CANDIDATE_USER.email)
      await candidatePage.reload()
    }

    // Should be on dashboard
    await expect(candidatePage).toHaveURL(/.*dashboard/)

    // Navigate to job search
    await candidatePage.click('[data-testid="find-jobs-button"]')
    await expect(candidatePage).toHaveURL(/.*jobs/)

    // Wait for jobs to load
    await candidatePage.waitForSelector('[data-testid="job-card"]', { timeout: 10000 })

    // Search for jobs
    await candidatePage.fill('[data-testid="job-search-input"]', 'Full Stack')
    await candidatePage.click('[data-testid="search-button"]')

    // Wait for filtered results
    await candidatePage.waitForTimeout(1000)

    // Verify job appears in results
    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    await expect(jobCards.first()).toBeVisible()

    // Click on the job to view details
    await jobCards.first().click()
    await expect(candidatePage).toHaveURL(/.*jobs\/.*/)

    // Verify job details
    await expect(candidatePage.locator('[data-testid="job-detail-title"]')).toContainText('Full Stack Developer')
    await expect(candidatePage.locator('[data-testid="job-detail-budget"]')).toContainText('150000')
    await expect(candidatePage.locator('[data-testid="job-detail-city"]')).toContainText('Cotonou')
  })

  test('Candidate applies to job', async () => {
    // Navigate directly to the job if not already there
    if (!candidatePage.url().includes(`/jobs/${createdJobId}`)) {
      await candidatePage.goto(`/jobs/${createdJobId}`)
    }

    // Click apply button
    await candidatePage.click('[data-testid="apply-button"]')

    // Fill application form
    await expect(candidatePage.locator('[data-testid="application-modal"]')).toBeVisible()

    await candidatePage.fill('[data-testid="cover-letter-input"]',
      'I am very interested in this position. With 6 years of experience in full stack development ' +
      'using React, Node.js, and TypeScript, I believe I would be a great fit for your team. ' +
      'I have built multiple scalable applications and have experience mentoring junior developers.'
    )

    // Optional: proposed budget and duration
    await candidatePage.fill('[data-testid="proposed-budget-input"]', '140000')
    await candidatePage.fill('[data-testid="proposed-duration-input"]', '45')

    // Submit application
    await candidatePage.click('[data-testid="submit-application-button"]')

    // Verify success
    await expect(candidatePage.locator('[data-testid="toast-success"]')).toBeVisible()
    await expect(candidatePage.locator('[data-testid="application-modal"]')).toBeHidden()

    // Verify application appears in candidate's applications
    await candidatePage.click('[data-testid="my-applications-link"]')
    await expect(candidatePage).toHaveURL(/.*applications/)

    await expect(candidatePage.locator('[data-testid="application-item"]')).toBeVisible()
  })

  test('Employer views and manages applications', async () => {
    // Navigate to employer dashboard
    await employerPage.goto('/dashboard')
    await expect(employerPage).toHaveURL(/.*dashboard/)

    // Click on job to view applications
    await employerPage.click('[data-testid="view-applications-button"]')
    await expect(employerPage).toHaveURL(/.*jobs\/.*\/applications/)

    // Verify application appears
    await expect(employerPage.locator('[data-testid="application-item"]')).toBeVisible()

    // Click to view application details
    await employerPage.click('[data-testid="view-application-button"]')
    await expect(employerPage.locator('[data-testid="application-detail-modal"]')).toBeVisible()

    // Verify candidate info
    await expect(employerPage.locator('[data-testid="candidate-name"]')).toContainText('E2E Candidate')
    await expect(employerPage.locator('[data-testid="cover-letter"]')).toContainText('interested in this position')

    // Accept application
    await employerPage.click('[data-testid="accept-application-button"]')
    await expect(employerPage.locator('[data-testid="toast-success"]')).toBeVisible()

    // Verify status updated
    await expect(employerPage.locator('[data-testid="application-status"]')).toContainText('ACCEPTED')
  })

  test('Employer and candidate exchange messages', async () => {
    // Employer initiates conversation
    await employerPage.goto('/messages')
    await expect(employerPage).toHaveURL(/.*messages/)

    // Click new message or select candidate
    await employerPage.click('[data-testid="new-message-button"]')

    // Search for candidate
    await employerPage.fill('[data-testid="recipient-search"]', CANDIDATE_USER.email)
    await employerPage.waitForTimeout(500)
    await employerPage.click('[data-testid="recipient-option"]')

    // Send message
    await employerPage.fill('[data-testid="message-input"]', 'Hello! Congratulations on your application. When are you available for a brief call?')
    await employerPage.click('[data-testid="send-message-button"]')

    // Verify message sent
    await expect(employerPage.locator('[data-testid="message-sent"]')).toBeVisible()

    // Candidate checks messages
    await candidatePage.goto('/messages')
    await expect(candidatePage).toHaveURL(/.*messages/)

    // Click on conversation
    await candidatePage.click('[data-testid="conversation-item"]')

    // Verify received message
    await expect(candidatePage.locator('[data-testid="message-content"]')).toContainText('Congratulations on your application')

    // Candidate replies
    await candidatePage.fill('[data-testid="message-input"]', 'Thank you! I am available tomorrow between 10am and 2pm.')
    await candidatePage.click('[data-testid="send-message-button"]')

    // Verify reply sent
    await expect(candidatePage.locator('[data-testid="message-sent"]')).toBeVisible()

    // Employer sees reply (refresh or real-time)
    await employerPage.reload()
    await employerPage.click('[data-testid="conversation-item"]')
    await expect(employerPage.locator('[data-testid="message-content"]')).toContainText('available tomorrow')
  })

  test('Candidate manages profile and skills', async () => {
    await candidatePage.goto('/profile')
    await expect(candidatePage).toHaveURL(/.*profile/)

    // Edit profile
    await candidatePage.click('[data-testid="edit-profile-button"]')

    await candidatePage.fill('[data-testid="bio-input"]', 'Experienced full stack developer passionate about building great products.')
    await candidatePage.fill('[data-testid="linkedin-input"]', 'https://linkedin.com/in/e2ecandidate')
    await candidatePage.fill('[data-testid="github-input"]', 'https://github.com/e2ecandidate')
    await candidatePage.fill('[data-testid="portfolio-input"]', 'https://e2ecandidate.dev')

    // Add skills
    const skills = ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Docker', 'AWS', 'GraphQL']
    for (const skill of skills) {
      await candidatePage.fill('[data-testid="skill-input"]', skill)
      await candidatePage.click('[data-testid="add-skill-button"]')
    }

    // Save profile
    await candidatePage.click('[data-testid="save-profile-button"]')
    await expect(candidatePage.locator('[data-testid="toast-success"]')).toBeVisible()

    // Verify skills displayed
    for (const skill of skills) {
      await expect(candidatePage.locator(`[data-testid="skill-${skill.toLowerCase()}"]`)).toBeVisible()
    }
  })

  test('Employer manages company profile', async () => {
    await employerPage.goto('/company/profile')
    await expect(employerPage).toHaveURL(/.*company\/profile/)

    // Edit company profile
    await employerPage.click('[data-testid="edit-company-button"]')

    await employerPage.fill('[data-testid="company-name-input"]', 'E2E Tech Solutions')
    await employerPage.fill('[data-testid="company-description-input"]', 'We build innovative software solutions for businesses in Benin and beyond.')
    await employerPage.fill('[data-testid="company-website-input"]', 'https://e2etech.bj')
    await employerPage.fill('[data-testid="company-size-input"]', '11-50')
    await employerPage.fill('[data-testid="company-location-input"]', 'Cotonou, Benin')

    // Save
    await employerPage.click('[data-testid="save-company-button"]')
    await expect(employerPage.locator('[data-testid="toast-success"]')).toBeVisible()

    // Verify displayed
    await expect(employerPage.locator('[data-testid="company-name-display"]')).toContainText('E2E Tech Solutions')
  })
})

test.describe('Authentication Flows', () => {
  test('User can login and logout', async ({ page }) => {
    const testEmail = `login-test-${Date.now()}@test.com`
    const testPassword = 'LoginTest123!'

    // Register first via API
    await registerViaApi(testEmail, testPassword, 'Candidate', 'Test')

    // Navigate to login
    await page.goto('/login')
    await expect(page).toHaveURL(/.*login/)

    // Fill login form
    await page.fill('[data-testid="email-input"]', testEmail)
    await page.fill('[data-testid="password-input"]', testPassword)

    // Submit
    await page.click('[data-testid="login-submit"]')

    // Should redirect to dashboard
    await expect(page).toHaveURL(/.*dashboard/)

    // Logout
    await page.click('[data-testid="user-menu-button"]')
    await page.click('[data-testid="logout-button"]')

    // Should redirect to home or login
    await expect(page).toHaveURL(/.*(login|\/)$/)
  })

  test('Password reset flow', async ({ page }) => {
    await page.goto('/forgot-password')
    await expect(page).toHaveURL(/.*forgot-password/)

    const testEmail = `reset-test-${Date.now()}@test.com`
    await registerViaApi(testEmail, 'OldPass123!', 'Reset', 'Test')

    // Request reset
    await page.fill('[data-testid="email-input"]', testEmail)
    await page.click('[data-testid="request-reset-button"]')

    await expect(page.locator('[data-testid="toast-success"]')).toBeVisible()

    // In test, we can get the reset token via API
    const resetToken = await getResetTokenViaApi(testEmail)

    // Navigate to reset page with token
    await page.goto(`/reset-password?token=${resetToken}`)
    await expect(page).toHaveURL(/.*reset-password/)

    // Set new password
    await page.fill('[data-testid="new-password-input"]', 'NewPass123!')
    await page.fill('[data-testid="confirm-password-input"]', 'NewPass123!')
    await page.click('[data-testid="reset-password-button"]')

    await expect(page.locator('[data-testid="toast-success"]')).toBeVisible()

    // Login with new password
    await page.goto('/login')
    await page.fill('[data-testid="email-input"]', testEmail)
    await page.fill('[data-testid="password-input"]', 'NewPass123!')
    await page.click('[data-testid="login-submit"]')

    await expect(page).toHaveURL(/.*dashboard/)
  })
})

test.describe('Job Search and Filtering', () => {
  test.beforeEach(async () => {
    await candidatePage.goto('/jobs')
    await candidatePage.waitForSelector('[data-testid="job-card"]', { timeout: 10000 })
  })

  test('Filters jobs by category', async () => {
    await candidatePage.selectOption('[data-testid="category-filter"]', 'DEVELOPMENT')
    await candidatePage.waitForTimeout(500)

    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    const count = await jobCards.count()

    for (let i = 0; i < count; i++) {
      const category = await jobCards.nth(i).locator('[data-testid="job-category"]').textContent()
      expect(category).toBe('DEVELOPMENT')
    }
  })

  test('Filters jobs by city', async () => {
    await candidatePage.selectOption('[data-testid="city-filter"]', 'Cotonou')
    await candidatePage.waitForTimeout(500)

    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    const count = await jobCards.count()

    for (let i = 0; i < count; i++) {
      const city = await jobCards.nth(i).locator('[data-testid="job-city"]').textContent()
      expect(city).toBe('Cotonou')
    }
  })

  test('Filters jobs by budget range', async () => {
    await candidatePage.fill('[data-testid="min-budget-input"]', '100000')
    await candidatePage.fill('[data-testid="max-budget-input"]', '200000')
    await candidatePage.click('[data-testid="apply-filters-button"]')
    await candidatePage.waitForTimeout(500)

    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    const count = await jobCards.count()

    for (let i = 0; i < count; i++) {
      const budgetText = await jobCards.nth(i).locator('[data-testid="job-budget"]').textContent()
      const budget = parseInt(budgetText!.replace(/[^\d]/g, ''))
      expect(budget).toBeGreaterThanOrEqual(100000)
      expect(budget).toBeLessThanOrEqual(200000)
    }
  })

  test('Sorts jobs by date', async () => {
    await candidatePage.selectOption('[data-testid="sort-select"]', 'newest')
    await candidatePage.waitForTimeout(500)

    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    const count = await jobCards.count()

    if (count > 1) {
      const firstDate = await jobCards.nth(0).locator('[data-testid="job-date"]').getAttribute('data-timestamp')
      const secondDate = await jobCards.nth(1).locator('[data-testid="job-date"]').getAttribute('data-timestamp')

      expect(parseInt(firstDate!)).toBeGreaterThanOrEqual(parseInt(secondDate!))
    }
  })

  test('Searches jobs by keyword', async () => {
    await candidatePage.fill('[data-testid="job-search-input"]', 'React')
    await candidatePage.click('[data-testid="search-button"]')
    await candidatePage.waitForTimeout(500)

    const jobCards = candidatePage.locator('[data-testid="job-card"]')
    const count = await jobCards.count()

    for (let i = 0; i < count; i++) {
      const title = await jobCards.nth(i).locator('[data-testid="job-title"]').textContent()
      const description = await jobCards.nth(i).locator('[data-testid="job-description"]').textContent()
      const skills = await jobCards.nth(i).locator('[data-testid="job-skills"]').textContent()

      const haystack = `${title} ${description} ${skills}`.toLowerCase()
      expect(haystack).toContain('react')
    }
  })
})

// Helper functions
async function registerViaApi(email: string, password: string, firstName: string, lastName: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, firstName, lastName, role: 'CANDIDATE' }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Registration failed: ${JSON.stringify(error)}`)
  }
}

async function verifyEmailViaApi(email: string): Promise<void> {
  // In test environment, we can directly verify the user
  const response = await fetch(`${API_URL}/api/v1/test/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })

  if (!response.ok) {
    console.warn('Email verification endpoint not available, skipping')
  }
}

async function getResetTokenViaApi(email: string): Promise<string> {
  const response = await fetch(`${API_URL}/api/v1/test/get-reset-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })

  if (response.ok) {
    const data = await response.json()
    return data.token
  }

  // Fallback: generate a mock token for testing
  return 'mock-reset-token-for-testing'
}