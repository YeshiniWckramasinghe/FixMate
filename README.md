<div align="center">

# 🔧 FixMate

### Book trusted home-service professionals in a few clicks

A full-stack home service booking platform. Customers find verified electricians, plumbers, AC technicians and more, and book a **real time slot**. Providers manage their services, working hours and bookings. Admins approve providers and keep an eye on the platform.

![Java](https://img.shields.io/badge/Java-17+-orange?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-black?logo=jsonwebtokens)
![Figma](https://img.shields.io/badge/Design-Figma-F24E1E?logo=figma&logoColor=white)

**[▶ Watch the demo video]https://www.linkedin.com/in/yeshini/

</div>

---

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features)
- [How a booking works](#how-a-booking-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API overview](#api-overview)
- [Testing the API with Postman](#testing-the-api-with-postman)
- [Technical highlights](#technical-highlights)
- [Known limitations and roadmap](#known-limitations-and-roadmap)
- [Author](#author)

---

## Screenshots

> The interface was designed in Figma and then built in React and CSS.

### Landing page and sign-in

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-landing.png" alt="Landing page"><br><sub><b>Landing page</b>: hero, services, top professionals and how it works</sub></td>
    <td width="50%"><img src="docs/screenshots/02-register.png" alt="Create account pop-up"><br><sub><b>Create account</b>: customer or professional</sub></td>
  </tr>
</table>

### Customer

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/03-customer-browse.png" alt="Browse services"><br><sub><b>Browse services</b>: search, category tiles, price and rating filters</sub></td>
    <td width="50%"><img src="docs/screenshots/04-booking-dialog.png" alt="Booking pop-up"><br><sub><b>Booking pop-up</b>: date, available time slots, address and notes</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/05-my-bookings.png" alt="My bookings"><br><sub><b>My bookings</b>: progress from Pending to Completed</sub></td>
    <td width="50%"><img src="docs/screenshots/06-review.png" alt="Review pop-up"><br><sub><b>Leave a review</b> after a completed job</sub></td>
  </tr>
</table>

### Provider

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/07-provider-overview.png" alt="Provider overview"><br><sub><b>Overview</b>: today's schedule, earnings, completion rate and rating</sub></td>
    <td width="50%"><img src="docs/screenshots/08-provider-services.png" alt="My services"><br><sub><b>My services</b>: pricing, thumbnails and status</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/09-provider-bookings.png" alt="Manage bookings"><br><sub><b>Manage bookings</b>: accept, reject, complete or cancel</sub></td>
    <td width="50%"><img src="docs/screenshots/10-provider-availability.png" alt="Availability"><br><sub><b>Availability</b>: weekly working hours on a calendar</sub></td>
  </tr>
</table>

### Admin

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/11-admin-dashboard.png" alt="Admin dashboard"><br><sub><b>Admin dashboard</b>: platform stats and booking activity</sub></td>
    <td width="50%"><img src="docs/screenshots/12-admin-users.png" alt="Users and providers"><br><sub><b>Users and providers</b>: approve providers, enable or disable accounts</sub></td>
  </tr>
</table>

---

## Features

### 👤 Customer
- Browse approved services, search by name or problem, filter by **category, price and rating**, and sort the results
- Pick a date and an **available time slot** (times that are already booked are blocked)
- A 3-step booking flow: details → review → confirmation with a booking reference
- **My bookings** with Upcoming, Completed and Cancelled tabs and a progress tracker
- Cancel a pending request, and leave a **star rating and review** after a completed job
- Notification bell that shows when a provider has accepted, declined, completed or cancelled a booking

### 🛠 Provider
- **Overview dashboard**: today's bookings, this month's earnings, completion rate, average rating, an earnings chart, today's schedule and recent bookings
- **My services**: create and edit services with a price and a thumbnail image, and deactivate them
- **Bookings**: accept, reject, complete or cancel requests, with tabs and the customer's address and notes
- **Availability**: set weekly working hours on a calendar-style page, with quick presets and validation
- Notification bell for new booking requests

### 🔐 Admin
- **Dashboard**: user, provider, service and booking counts, a bookings-per-month chart, bookings by category and recent bookings
- **Users and providers**: search, filter by role and status, approve new providers, enable or disable accounts
- **Bookings**: search and filter every booking on the platform and **export the list to CSV**
- Notification bell for providers waiting for approval

### 🔒 Accounts and security
- Registration for customers and providers (providers need admin approval before they can list services)
- JWT authentication with **role-based access control** on the API and on every page of the UI
- **Forgot and reset password** with single-use links that expire after 30 minutes
- Fully **responsive** interface for desktop and mobile

---

## How a booking works

```mermaid
stateDiagram-v2
    [*] --> PENDING: Customer books a time slot
    PENDING --> ACCEPTED: Provider accepts
    PENDING --> REJECTED: Provider declines
    PENDING --> CANCELLED: Customer cancels
    ACCEPTED --> COMPLETED: Provider marks it done
    ACCEPTED --> CANCELLED: Provider cancels
    COMPLETED --> [*]: Customer can leave a review
```

1. A **provider** signs up and an **admin** approves the account.
2. The provider sets weekly **working hours** and adds **services**.
3. A **customer** picks a service, a date and a free time slot, and sends the request.
4. The provider accepts and later completes the job, and the customer leaves a review.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend language | Java 17+ |
| Backend framework | Spring Boot 3.3.4 |
| Security | Spring Security + JWT (jjwt 0.12.6) |
| Persistence | Spring Data JPA / Hibernate |
| Database | PostgreSQL |
| Build tool | Maven |
| Validation and utilities | Jakarta Bean Validation, Lombok |
| Frontend | React 18, React Router 6, Axios |
| Frontend tooling | Vite 5 |
| UI design | Figma |
| API testing | Postman (collection included) |

---

## Project structure

```
FixMate/
├── Backend/                          Spring Boot REST API
│   ├── src/main/java/com/fixmate/
│   │   ├── config/                   Security configuration, default admin seeding
│   │   ├── controller/               Auth, PasswordReset, Service, ServiceThumbnail,
│   │   │                             Availability, Booking, Review, Admin
│   │   ├── dto/                      Validated request and response objects
│   │   ├── entity/                   User, ServiceItem, ServiceImage, AvailabilityWindow,
│   │   │                             Booking, Review, PasswordResetToken
│   │   ├── repository/               Spring Data repositories
│   │   ├── security/                 JWT utilities and authentication filter
│   │   ├── service/                  Business logic, slot calculation, thumbnail encoding
│   │   └── exception/                Global exception handling
│   ├── src/main/resources/
│   │   └── application.properties.example
│   ├── FixMate.postman_collection.json
│   └── pom.xml
│
└── Frontend/                         React (Vite) single-page app
    └── src/
        ├── api/                      Axios client
        ├── context/                  AuthContext (token and role)
        ├── components/               App shell, layouts, dialogs, notification bell, ...
        ├── pages/                    Landing, customer, provider and admin pages
        ├── utils/                    Formatting, image resizing, availability helpers
        └── *.css                     Styles for landing, shell, dialogs, provider, admin, bookings
```

---

## Getting started

### Prerequisites

- **Java 17** or newer and **Maven**
- **Node.js 18** or newer and npm
- **PostgreSQL**

### 1. Create the database

```sql
CREATE DATABASE fixmate_db;
```

The tables are created automatically on the first run (`spring.jpa.hibernate.ddl-auto=update`).

### 2. Run the backend

```bash
cd Backend

# copy the example settings, then put your PostgreSQL password in the new file
# Windows (PowerShell / cmd):
copy src\main\resources\application.properties.example src\main\resources\application.properties
# macOS / Linux:
# cp src/main/resources/application.properties.example src/main/resources/application.properties

mvn spring-boot:run
```

The API starts on **http://localhost:8081**.

On the first start a default **admin** account is created:

| Email | Password |
|---|---|
| `admin@fixmate.com` | `Admin@123` |

> ⚠️ Change these in `application.properties` (`app.admin.email`, `app.admin.password`) before any real deployment. `application.properties` is git-ignored, so your passwords and JWT secret are never committed.

### 3. Run the frontend

In a second terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

### 4. Try it out

1. Register a **professional** account, then sign in as the **admin** and approve it under *Users and providers*.
2. Sign in as the provider, set the **Availability** (for example *Mon–Fri, 9 am to 5 pm*) and save, then add a service.
3. Register a **customer** account, open *Browse services* and book a time slot.
4. Back as the provider, accept and complete the booking. The customer can then leave a review.

---

## Configuration

### Backend (`application.properties`)

| Property | Purpose | Default in the example |
|---|---|---|
| `server.port` | API port | `8081` |
| `spring.datasource.*` | PostgreSQL connection | `localhost:5432/fixmate_db` |
| `app.jwt.secret` | Base64 secret used to sign tokens. **Change it.** | placeholder |
| `app.jwt.expiration-ms` | Token lifetime | `86400000` (24 h) |
| `app.admin.email` / `app.admin.password` | Seeded admin account | `admin@fixmate.com` / `Admin@123` |
| `app.frontend-url` | Base URL used in password-reset links | `http://localhost:5173` |
| `spring.mail.*` | SMTP settings for reset emails (optional) | not set |

If SMTP is not configured, the password-reset link is written to the backend console instead of being emailed. This is handy during development.

### Frontend (environment)

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:8081` |

Create `Frontend/.env` with `VITE_API_URL=https://your-api.example.com` to point the app at a different backend.

---

## API overview

All protected endpoints expect `Authorization: Bearer <token>`.

| Area | Method and endpoint | Access |
|---|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public |
| | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public |
| **Services** | `GET /api/services`, `GET /api/services/{id}` | Public |
| | `GET /api/providers/{id}/services`, `GET /api/providers/{id}/reviews` | Public |
| | `GET /api/provider/services` | Provider |
| | `POST /api/services`, `PUT /api/services/{id}`, `DELETE /api/services/{id}` (deactivate) | Provider |
| | `PUT / GET / DELETE /api/services/{id}/thumbnail` | Provider / Public |
| **Availability** | `GET / PUT /api/provider/availability` | Provider |
| | `GET /api/services/{id}/slots?date=YYYY-MM-DD` | Public |
| **Bookings** | `POST /api/bookings` | Customer |
| | `GET /api/bookings/my` | Customer |
| | `GET /api/bookings/provider` | Provider |
| | `PUT /api/bookings/{id}/status` | Provider |
| | `DELETE /api/bookings/{id}` (cancel) | Customer |
| **Reviews** | `POST /api/reviews` | Customer |
| **Admin** | `GET /api/admin/users`, `GET /api/admin/bookings`, `GET /api/admin/dashboard` | Admin |
| | `PUT /api/admin/providers/{id}/approve` | Admin |
| | `PUT /api/admin/users/{id}/enable`, `PUT /api/admin/users/{id}/disable`, `DELETE /api/admin/users/{id}` | Admin |

A longer description with sample requests is in [`Backend/README.md`](Backend/README.md).

---

## Testing the API with Postman

Import `Backend/FixMate.postman_collection.json` into Postman. It covers registration and login for each role, service management, the booking lifecycle and the admin endpoints.

The collection's `baseUrl` variable is set to `http://localhost:8080`. Change it to **`http://localhost:8081`** (or whatever `server.port` you use), then run the requests from top to bottom.

---

## Technical highlights

- **Slot generation.** Each provider has a weekly schedule of time ranges. Available slots for a given day are calculated from those ranges (`SlotCalculator`), and a booked slot is blocked for all of that provider's services.
- **No double bookings.** When a booking is created, the provider's row is locked with a pessimistic write lock, so two customers cannot take the same slot at the same moment.
- **Role-based access** is enforced twice: by Spring Security on the API, and by protected routes in the React app, which send each role to its own home page.
- **Secure password reset.** Reset tokens are random, stored only as a hash, valid for 30 minutes and usable once. The response never reveals whether an email address has an account.
- **Image handling.** Service thumbnails are resized in the browser before upload, then scaled and re-encoded as JPEG on the server.
- **Design to code.** The whole interface was designed in Figma and implemented with plain CSS. Each area has its own scoped stylesheet and a shared app shell (sidebar, top bar, notification bell).

---

## Known limitations and roadmap

These are deliberate scope limits of the current version:

- A booking does not store its price. Amounts in the dashboards come from the service's current price, so changing a price later changes how past bookings are valued.
- A deactivated service cannot be switched back on from the app.
- Profiles are read-only (there is no endpoint to edit a user's details yet).
- Notifications are derived from bookings. There is no separate notifications table or read state on the server.
- Password-reset emails need SMTP settings. Without them the link only appears in the backend log.
- No payments and no in-app messaging.

Ideas for next steps: store the price on each booking, a `reviewed` flag on bookings, re-activating services, editable profiles with more provider details, server-side notifications, availability exceptions (days off), admin category management and reports, and pagination on the services list.

---

## Author

Built by **Yeshini** ([@YeshiniWckramasinghe](https://github.com/YeshiniWckramasinghe)).

If you find this project useful or have ideas for it, feel free to open an issue or get in touch.
