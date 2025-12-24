# Al-Khubara Medical Clinic Management System

## System Overview

A comprehensive medical clinic management system specialized in orthopedics, featuring:

- **Patient Management**: Complete patient records and history
- **Doctor Workflows**: Visit management and medical procedures
- **Visit Engine**: Flexible session tracking with approval workflows
- **Billing System**: Automated invoicing with discount management
- **Approval System**: Manager-controlled approvals for discounts and procedures
- **Role-based Access**: Admin, Manager, Doctor, Reception, Accountant roles
- **Medical Specialties**: PRP injections, physiotherapy, orthopedic treatments

## Architecture

### Frontend (React + TypeScript)
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: Zustand for global state
- **Routing**: React Router DOM
- **Authentication**: JWT-based with Supabase Auth

### Backend (Supabase)
- **Database**: PostgreSQL with Row Level Security
- **Authentication**: Supabase Auth with JWT tokens
- **API**: Supabase Edge Functions for complex business logic
- **Real-time**: Supabase Realtime for live updates

### Key Features

#### 1. Role-Based Access Control
- **Admin**: Full system access
- **Branch Manager**: Approval authority, pricing overrides
- **Doctor**: Patient care, procedure execution
- **Reception**: Patient registration, visit scheduling
- **Accountant**: Financial reporting, payment processing

#### 2. Visit Management Engine
- Flexible visit types (consultation, injection, follow-up, session)
- Protocol-based procedure generation
- Real-time status tracking
- Doctor assignment and scheduling

#### 3. Approval Workflow
- Discount approval system
- Free session authorization
- Special procedure approvals
- Manager notification system

#### 4. Billing & Payments
- Automated invoice generation
- Multi-payment support
- Partial payment handling
- Discount application

#### 5. Medical Records
- Complete patient history
- Procedure documentation
- Treatment protocols
- Follow-up scheduling

## Database Schema

### Core Tables
- **users**: System users with role-based access
- **patients**: Patient information and demographics
- **visits**: Visit sessions and appointments
- **procedures**: Medical procedures and treatments
- **protocols**: Treatment protocol templates
- **approvals**: Approval workflow tracking
- **invoices**: Billing and payment records
- **payments**: Payment transaction history

## Security Features

- JWT-based authentication
- Row Level Security (RLS) policies
- Role-based permission system
- Audit logging for sensitive operations
- Data encryption for medical records

## Deployment

The system is designed for cloud deployment with:
- Supabase hosting for backend services
- Vercel/Netlify for frontend deployment
- Environment-based configuration
- Automated database migrations

## Getting Started

1. **Setup Environment**
   ```bash
   npm install
   ```

2. **Configure Supabase**
   - Set up Supabase project
   - Configure authentication
   - Run database migrations

3. **Start Development**
   ```bash
   npm run dev
   ```

## System Modules

### Patient Management
- Patient registration and profiles
- Medical history tracking
- Contact information management
- Insurance and billing details

### Visit Management
- Appointment scheduling
- Visit type classification
- Doctor assignment
- Status tracking (scheduled → in-progress → completed)

### Procedure Management
- Protocol-based procedure generation
- Pricing and discount management
- Approval workflow integration
- Completion tracking

### Billing System
- Automated invoice generation
- Discount application
- Payment processing
- Financial reporting

### Approval System
- Discount approval workflow
- Free session authorization
- Special procedure approvals
- Manager notification system

### Reporting & Analytics
- Financial reports
- Patient statistics
- Doctor performance metrics
- Treatment outcome tracking

## Medical Specialties

### Orthopedics Focus
- **PRP Injections**: Platelet-Rich Plasma treatments
- **Physiotherapy**: Multi-session treatment packages
- **Injection Protocols**: Five-injection treatment series
- **Rehabilitation**: Comprehensive recovery programs

### Treatment Protocols
- Standardized procedure packages
- Flexible pricing models
- Session-based treatments
- Follow-up scheduling

## Compliance & Standards

- Medical data privacy (HIPAA-compliant design)
- Audit trail for all medical procedures
- Secure data transmission
- Role-based data access controls

## Support & Maintenance

- Comprehensive error logging
- Performance monitoring
- Automated backup systems
- Version control and deployment tracking