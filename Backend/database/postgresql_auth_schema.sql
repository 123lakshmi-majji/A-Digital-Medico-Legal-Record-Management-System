-- PostgreSQL reference schema generated from the Django accounts app.
-- In production, apply Django migrations instead of running this file manually.

CREATE TABLE accounts_user (
    id BIGSERIAL PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login TIMESTAMPTZ NULL,
    is_superuser BOOLEAN NOT NULL,
    username VARCHAR(150) NOT NULL UNIQUE,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    is_staff BOOLEAN NOT NULL,
    is_active BOOLEAN NOT NULL,
    date_joined TIMESTAMPTZ NOT NULL,
    uuid UUID NOT NULL UNIQUE,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    role VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    email_verified BOOLEAN NOT NULL,
    failed_login_attempts INTEGER NOT NULL,
    approved_at TIMESTAMPTZ NULL,
    approved_by_id BIGINT NULL REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX accounts_user_uuid_idx ON accounts_user(uuid);
CREATE INDEX accounts_user_email_idx ON accounts_user(email);
CREATE INDEX accounts_user_full_name_idx ON accounts_user(full_name);
CREATE INDEX accounts_user_created_at_idx ON accounts_user(created_at);

CREATE TABLE accounts_patientprofile (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    patient_id VARCHAR(80) NOT NULL UNIQUE,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(24) NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE accounts_doctorprofile (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    medical_registration_number VARCHAR(120) NOT NULL UNIQUE,
    specialization VARCHAR(120) NOT NULL,
    hospital_name VARCHAR(160) NOT NULL,
    department VARCHAR(120) NOT NULL,
    face_verified BOOLEAN NOT NULL,
    account_approved BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX accounts_doc_department_approved_idx ON accounts_doctorprofile(department, account_approved);

CREATE TABLE accounts_legalauthorityprofile (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    authority_id VARCHAR(120) NOT NULL UNIQUE,
    department VARCHAR(120) NOT NULL,
    designation VARCHAR(120) NOT NULL,
    office_address TEXT NOT NULL,
    identity_card VARCHAR(100) NULL,
    authorization_document VARCHAR(100) NULL,
    face_verified BOOLEAN NOT NULL,
    account_approved BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX accounts_legal_department_approved_idx ON accounts_legalauthorityprofile(department, account_approved);

CREATE TABLE accounts_adminprofile (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    employee_id VARCHAR(80) NOT NULL UNIQUE,
    designation VARCHAR(120) NOT NULL,
    department VARCHAR(120) NOT NULL,
    employee_identity_card VARCHAR(100) NULL,
    face_verified BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX accounts_admin_department_idx ON accounts_adminprofile(department);

CREATE TABLE accounts_facesample (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    face_sample_1 VARCHAR(100) NULL,
    face_sample_2 VARCHAR(100) NULL,
    face_sample_3 VARCHAR(100) NULL,
    face_sample_4 VARCHAR(100) NULL,
    face_sample_5 VARCHAR(100) NULL,
    sample_count SMALLINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE accounts_faceembedding (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES accounts_user(id) DEFERRABLE INITIALLY DEFERRED,
    encrypted_embedding TEXT NOT NULL,
    sample_count SMALLINT NOT NULL,
    liveness_baseline JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
