-- ===================== CORE USER & ROLE =====================
CREATE DATABASE IF NOT EXISTS medicolegal;
USE medicolegal;

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin','doctor','patient','legal_authority') NOT NULL DEFAULT 'patient',
    auth_provider ENUM('local','google') NOT NULL DEFAULT 'local',
    google_id VARCHAR(255) UNIQUE NULL,
    display_name VARCHAR(255) NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    refresh_token TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_auth_provider (auth_provider)
);

CREATE TABLE IF NOT EXISTS user_profiles (
    user_id INT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Role-specific details
CREATE TABLE IF NOT EXISTS doctors (
    user_id INT PRIMARY KEY,
    specialization VARCHAR(100),
    license_number VARCHAR(50),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS patients (
    user_id INT PRIMARY KEY,
    date_of_birth DATE,
    blood_group VARCHAR(5),
    emergency_contact VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS legal_authorities (
    user_id INT PRIMARY KEY,
    badge_number VARCHAR(50),
    department VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ===================== CASE & INVESTIGATION (Legal Core) =====================
CREATE TABLE IF NOT EXISTS cases (
    id INT PRIMARY KEY AUTO_INCREMENT,
    case_number VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    patient_id INT NOT NULL,
    assigned_doctor_id INT,
    assigned_legal_id INT,
    status ENUM('open','under_investigation','pending_approval','closed') DEFAULT 'open',
    priority ENUM('low','medium','high','critical') DEFAULT 'medium',
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(user_id),
    FOREIGN KEY (assigned_doctor_id) REFERENCES doctors(user_id),
    FOREIGN KEY (assigned_legal_id) REFERENCES legal_authorities(user_id),
    INDEX idx_status (status),
    INDEX idx_patient (patient_id),
    INDEX idx_case_number (case_number)
);

CREATE TABLE IF NOT EXISTS investigations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    case_id INT NOT NULL,
    title VARCHAR(255),
    description TEXT,
    status ENUM('draft','in_progress','awaiting_evidence','completed') DEFAULT 'draft',
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    assigned_to INT, -- legal authority
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES legal_authorities(user_id),
    INDEX idx_case (case_id)
);

CREATE TABLE IF NOT EXISTS evidence (
    id INT PRIMARY KEY AUTO_INCREMENT,
    investigation_id INT NOT NULL,
    title VARCHAR(255),
    description TEXT,
    file_path VARCHAR(500),
    file_type VARCHAR(50),
    extracted_text LONGTEXT, -- from OCR
    status ENUM('pending','approved','rejected') DEFAULT 'pending',
    uploaded_by INT,
    verified_by INT,
    verification_notes TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (investigation_id) REFERENCES investigations(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id),
    FOREIGN KEY (verified_by) REFERENCES legal_authorities(user_id),
    INDEX idx_status (status),
    INDEX idx_investigation (investigation_id)
);

CREATE TABLE IF NOT EXISTS medical_reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    case_id INT NOT NULL,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    report_date DATE,
    diagnosis TEXT,
    prescription TEXT,
    file_path VARCHAR(500),
    verification_status ENUM('unverified','verified_by_doctor','verified_by_legal','rejected') DEFAULT 'unverified',
    legal_verification_notes TEXT,
    FOREIGN KEY (case_id) REFERENCES cases(id),
    FOREIGN KEY (patient_id) REFERENCES patients(user_id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(user_id),
    INDEX idx_case (case_id)
);

CREATE TABLE IF NOT EXISTS case_timeline (
    id INT PRIMARY KEY AUTO_INCREMENT,
    case_id INT NOT NULL,
    action VARCHAR(255),
    description TEXT,
    performed_by INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id),
    INDEX idx_case_time (case_id, timestamp)
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    action VARCHAR(255),
    entity_type VARCHAR(50), -- 'case','evidence','report'
    entity_id INT,
    details JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_user (user_id),
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_created (created_at)
);

CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    activity_type VARCHAR(100),
    metadata JSON,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Additional indexes for performance
CREATE INDEX idx_timeline_case ON case_timeline(case_id);
CREATE INDEX idx_evidence_extracted_text ON evidence(extracted_text(255)); -- prefix for search
