# Mommy HAI Backend

A Supabase Edge Functions backend for the Mommy HAI application.

## 🚀 Features

- **Complete API Coverage** - All CRUD operations for all resources
- **Authentication & Authorization** - Secure user management with role-based access
- **Automated Testing** - Comprehensive test suite with 100% coverage
- **CI/CD Integration** - GitHub Actions for automated testing on every push
- **Production Ready** - Robust error handling and validation

## Project Structure

```
backend/
├── .github/
│   └── workflows/
│       └── api-tests.yml         # GitHub Actions CI/CD workflow
├── supabase/
│   ├── functions/
│   │   ├── _shared/              # Shared utilities and services
│   │   ├── notifications/        # Notifications API endpoints
│   │   ├── contacts/             # Contacts API endpoints
│   │   ├── partners/             # Partners API endpoints
│   │   ├── users/                # Users API endpoints
│   │   └── blank/               # Template/example endpoints
│   ├── config.toml              # Supabase configuration
│   └── package.json             # Dependencies
├── tests/
│   ├── contacts.py              # Comprehensive API test suite
│   ├── requirements.txt         # Test dependencies
│   └── README.md               # Testing documentation
├── postman/                     # Postman collection and environment
└── README.md
```

## 🧪 Testing & Quality Assurance

### Automated Test Suite
- **39 comprehensive tests** covering all API endpoints
- **100% success rate** with full CRUD validation
- **Authentication testing** with role-based access control
- **Input validation** and error handling verification
- **HTTP method validation** (OPTIONS, HEAD, etc.)

### CI/CD Pipeline
- **Automatic testing** on every push to main branch
- **Pull request validation** before merging
- **Test artifacts** uploaded for debugging
- **Detailed reporting** with success/failure notifications

### Test Coverage
| Component | Tests | Coverage |
|-----------|-------|----------|
| Authentication | 1 test | ✅ 100% |
| Contacts API | 8 tests | ✅ 100% |
| Partners API | 7 tests | ✅ 100% |
| Users API | 5 tests | ✅ 100% |
| Notifications API | 7 tests | ✅ 100% |
| Blank API | 7 tests | ✅ 100% |
| Validation Tests | 4 tests | ✅ 100% |

## 🛠️ Quick Start

### Prerequisites
- Python 3.11+ (for testing)
- Supabase account and project
- GitHub repository (for CI/CD)

### Local Testing
```bash
# Install test dependencies
pip install -r tests/requirements.txt

# Set your Supabase key
export SUPABASE_ANON_KEY='your_supabase_anon_key'

# Run the test suite
cd tests && python contacts.py
```

### GitHub Actions Setup
1. Go to repository Settings → Secrets and variables → Actions
2. Add new repository secret:
   - **Name:** `SUPABASE_ANON_KEY`
   - **Value:** Your Supabase anonymous key
3. Push to main branch - tests run automatically! 🚀

## API Endpoints

### Notifications API

The notifications API provides full CRUD operations for managing global notifications with user information integration.

#### Base URL
```
https://your-project.supabase.co/functions/v1/notifications
```

#### Endpoints

- `GET /notifications` - List all global notifications
- `GET /notifications/{id}` - Get a specific notification
- `POST /notifications` - Create a new notification
- `PUT /notifications/{id}` - Update a notification (partial updates supported)
- `DELETE /notifications/{id}` - Soft delete a notification

#### Notification Schema

```json
{
  "id": "uuid",
  "title": "string (required)",
  "body": "string (required)",
  "is_global": "boolean (default: true)",
  "created_by": "uuid (auto-set to current user)",
  "created_by_email": "string (populated from user data)",
  "created_by_name": "string (populated from user metadata)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)"
}
```

#### Example Requests

**Create Notification:**
```json
POST /notifications
{
  "title": "System Maintenance",
  "body": "Scheduled maintenance will occur tonight from 2-4 AM",
  "is_global": true
}
```

### Partners API

The partners API provides full CRUD operations for managing business partners with flexible boolean handling and administrator contact integration.

#### Base URL
```
https://your-project.supabase.co/functions/v1/partners
```

#### Endpoints

- `GET /partners` - List all partners with administrator contact details
- `GET /partners/{id}` - Get a specific partner
- `POST /partners` - Create a new partner
- `PUT /partners/{id}` - Update a partner (partial updates supported)
- `DELETE /partners/{id}` - Soft delete a partner

#### Partner Schema

```json
{
  "id": "uuid",
  "company_name": "string (required)",
  "tax_id": "string (required)",
  "registration_number": "string (optional)",
  "address": "string (optional)",
  "bank_account": "string (optional)",
  "bank_name": "string (optional)",
  "administrator_contact_id": "uuid (optional, references contacts table)",
  "is_active": "boolean (default: true, accepts boolean/'1'/'0'/1/0)",
  "business_email": "string (optional, validated email format)",
  "orders_email": "string (optional, validated email format)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)",
  "administrator_contact": "object (populated contact details)",
  "administrator_name": "string (computed full name)"
}
```

### Contacts API

The contacts API provides full CRUD operations for managing contact information with comprehensive validation.

#### Base URL
```
https://your-project.supabase.co/functions/v1/contacts
```

#### Endpoints

- `GET /contacts` - List all contacts
- `GET /contacts/{id}` - Get a specific contact
- `POST /contacts` - Create a new contact
- `PUT /contacts/{id}` - Update a contact (partial updates supported)
- `DELETE /contacts/{id}` - Soft delete a contact

#### Contact Schema

```json
{
  "id": "uuid",
  "first_name": "string (required)",
  "last_name": "string (required)",
  "phone_no": "string (optional)",
  "email": "string (optional, validated email format)",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "deleted_at": "timestamp (null for active records)"
}
```

### Users API

The users API provides comprehensive user management with role-based access control and administrative functions.

#### Base URL
```
https://your-project.supabase.co/functions/v1/users
```

#### Endpoints

- `GET /users` - List all users (admin only)
- `GET /users/{id}` - Get a specific user
- `POST /users` - Create a new user (admin only)
- `PUT /users/{id}` - Update a user (admin or self)
- `DELETE /users/{id}` - Delete a user (admin only)

#### User Schema

```json
{
  "id": "uuid",
  "email": "string (required, validated email format)",
  "first_name": "string (from app_metadata)",
  "last_name": "string (from app_metadata)",
  "userrole": "string (admin/user/moderator)",
  "email_confirmed_at": "timestamp",
  "phone": "string (optional)",
  "phone_confirmed_at": "timestamp",
  "created_at": "timestamp",
  "updated_at": "timestamp",
  "last_sign_in_at": "timestamp",
  "banned_until": "timestamp (null if not banned)"
}
```

## 🔐 Authentication

All API endpoints require authentication using Supabase JWT tokens:

```bash
# Login to get token
POST /auth/v1/token?grant_type=password
{
  "email": "user@example.com",
  "password": "password"
}

# Use token in subsequent requests
Authorization: Bearer <jwt_token>
```

## 🚀 Deployment

The backend is deployed on Supabase Edge Functions with automatic scaling and global distribution.

## 📊 Monitoring

- **Automated testing** on every deployment
- **Real-time error tracking** through Supabase dashboard
- **Performance monitoring** for all endpoints
- **Test artifacts** for debugging failed deployments

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Ensure all tests pass locally
5. Submit a pull request
6. Automated tests will validate your changes

## 📝 License

This project is licensed under the MIT License. 