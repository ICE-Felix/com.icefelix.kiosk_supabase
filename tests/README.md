# Mommy HAI API Test Suite

A comprehensive Python test suite for the Mommy HAI backend API, covering all endpoints with full CRUD operations, authentication, and validation testing.

## 🚀 Features

- **100% Test Coverage** - All API endpoints tested
- **Authentication Testing** - Login and token validation
- **CRUD Operations** - Create, Read, Update, Delete for all resources
- **Validation Testing** - Input validation and error handling
- **HTTP Method Testing** - OPTIONS, HEAD, and method validation
- **Automated CI/CD** - GitHub Actions integration

## 📋 Test Coverage

| API Endpoint | Tests | Status |
|--------------|-------|--------|
| **Authentication** | 1 test | ✅ 100% |
| **Contacts** | 8 tests | ✅ 100% |
| **Blank** | 7 tests | ✅ 100% |
| **Partners** | 7 tests | ✅ 100% |
| **Users** | 5 tests | ✅ 100% |
| **Notifications** | 7 tests | ✅ 100% |
| **Validation** | 4 tests | ✅ 100% |
| **Total** | **39 tests** | ✅ **100%** |

## 🛠️ Setup

### Prerequisites

- Python 3.11 or higher
- `requests` and `colorama` Python packages
- Valid Supabase API key
- Test user account with admin privileges

### Local Development

1. **Install dependencies:**
   ```bash
   pip install -r tests/requirements.txt
   ```

2. **Set environment variables:**
   ```bash
   # Required: Supabase API key
   export SUPABASE_ANON_KEY='your_supabase_anon_key_here'
   
   # Required: Test user credentials (must have admin privileges)
   export TEST_USER_EMAIL='your_test_user@example.com'
   export TEST_USER_PASSWORD='your_test_password'
   ```

3. **Run tests:**
   ```bash
   cd tests
   python contacts.py
   ```

### GitHub Actions (CI/CD)

The tests run automatically on every push to `main` branch. You need to set these secrets in your GitHub repository:

1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Add the following repository secrets:
   - `SUPABASE_ANON_KEY` - Your Supabase anonymous key
   - `TEST_USER_EMAIL` - Email of test user account
   - `TEST_USER_PASSWORD` - Password of test user account

**Important:** The test user must have admin privileges to access all API endpoints.

## 🔧 GitHub Actions Setup

### 1. Add Repository Secret

Go to your GitHub repository settings and add the following secret:

- **Name:** `SUPABASE_ANON_KEY`
- **Value:** Your Supabase anonymous key

### 2. Workflow Configuration

The workflow (`.github/workflows/api-tests.yml`) automatically:

- ✅ Runs on every push to `main` branch
- ✅ Runs on every pull request to `main`
- ✅ Sets up Python 3.11 environment
- ✅ Installs dependencies from `requirements.txt`
- ✅ Executes full test suite
- ✅ Uploads test artifacts
- ✅ Provides detailed success/failure reporting

### 3. Workflow Triggers

```yaml
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
```

## 📊 Test Results

### Success Output
```
🎉 API Test Suite: SUCCESS
✅ All endpoints tested and validated
✅ Authentication working correctly
✅ CRUD operations verified
✅ Validation tests passed
```

### Sample Test Run
```
🚀 Starting Mommy HAI API Test Suite
Base URL: https://your-project.supabase.co

============================================================
                       AUTHENTICATION                       
============================================================
✓ PASS LOGIN

============================================================
                     CONTACTS API TESTS                     
============================================================
✓ PASS GET contacts
✓ PASS POST contacts
✓ PASS GET contacts/{id}
✓ PASS PUT contacts/{id}
✓ PASS DELETE contacts/{id}
✓ PASS OPTIONS contacts
✓ PASS HEAD contacts

... (all other endpoints)

============================================================
                   TEST EXECUTION SUMMARY                   
============================================================
Total Tests: 39
Passed: 39
Failed: 0
Success Rate: 100.0%
```

## 🔍 Test Details

### Authentication
- Tests login with valid credentials
- Validates JWT token generation
- Ensures proper user role assignment

### CRUD Operations
- **Create**: POST requests with valid data
- **Read**: GET requests for collections and individual items
- **Update**: PUT requests with partial data updates
- **Delete**: DELETE requests with proper cleanup

### Validation Testing
- Required field validation
- Email format validation
- Phone number validation
- Invalid data handling

### HTTP Methods
- **OPTIONS**: Function status checks
- **HEAD**: Method not allowed validation
- **Proper Status Codes**: 200, 201, 204, 400, 404, 405

## 🚨 Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check `SUPABASE_ANON_KEY` is set correctly
   - Verify user credentials in the test script

2. **Tests Failing**
   - Check network connectivity to Supabase
   - Verify API endpoints are deployed
   - Check for database constraint issues

3. **GitHub Actions Failing**
   - Ensure `SUPABASE_ANON_KEY` secret is added
   - Check workflow file syntax
   - Verify Python version compatibility

## 📈 CI/CD Integration

The test suite integrates seamlessly with GitHub Actions to:

- **Prevent broken deployments** by running tests on every push
- **Validate pull requests** before merging
- **Provide immediate feedback** on API health
- **Generate test artifacts** for debugging
- **Maintain code quality** through automated testing

## 🔄 Continuous Improvement

The test suite is designed to grow with your API:

- Add new tests for new endpoints
- Update validation rules as requirements change
- Extend test coverage for edge cases
- Monitor test performance and reliability 